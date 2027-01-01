/* MedRank AI — grounded AI search & recommendations (vanilla JS, works offline).
   Answers are retrieved from assets/js/search-index.js (generated from the website HTML)
   and synthesised from matching sentences; optional window.MEDRANK_CONFIG.aiSearchEndpoint
   can replace the summary with an AI-generated answer using the retrieved context. */
(function () {
  "use strict";

  var CFG = window.MEDRANK_CONFIG || {};
  var INDEX = window.MEDRANK_SEARCH_INDEX;
  var form = document.getElementById("askForm");
  var input = document.getElementById("askInput");
  var results = document.getElementById("askResults");
  var askSection = document.getElementById("ask");
  if (!form || !input || !results || !INDEX || !INDEX.chunks || !INDEX.chunks.length) return;

  var chunks = INDEX.chunks;
  var docCount = chunks.length;
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var STOP = {};
  ("a an the and or but if then than this that these those of in on at to for from by with as is are was were be been being " +
   "do does did doing have has had having can could should would will shall may might must about into over under again " +
   "further once here there when where why how all any both each few more most other some such no nor not only own same " +
   "so too very s t just don now what which who whom whose your yours our ours it its i me my we us they them their he she him her")
    .split(" ").forEach(function (w) { if (w) STOP[w] = true; });

  var SYN_GROUPS = [
    ["pricing", "price", "cost", "fee", "fees", "plan", "plans", "pilot", "subscription", "commission", "budget", "quote", "monthly", "yearly", "billing", "payment", "charge"],
    ["voice", "interview", "interviews", "speak", "spoken", "speech", "microphone", "audio", "listen", "recording", "transcript", "adaptive", "followup", "follow", "crossquestion", "question", "questions"],
    ["gulf", "uae", "dubai", "saudi", "ksa", "arabic", "rtl", "dha", "doh", "mohap", "scfhs", "qchp", "nhra", "dataflow", "emiratisation", "nitaqat", "bayt", "expat", "residency", "visa"],
    ["security", "pqc", "quantum", "encryption", "mlkem", "mldsa", "dilithium", "kyber", "anticlone", "clone", "watermark", "glimmer", "selfhosted", "onprem", "hacking", "licence", "license", "fingerprint"],
    ["roi", "savings", "saving", "calculator", "return", "math", "492k", "16x", "throughput", "multiplier", "payback"],
    ["ats", "cv", "cvs", "parse", "parsing", "screening", "screen", "shortlist", "rank", "ranking", "score", "scoring", "final", "candidate", "candidates", "applicant"],
    ["privacy", "data", "gdpr", "retention", "training", "train", "consent", "pii", "anonymity", "gdpr", "transparency"],
    ["crm", "portal", "client", "clientportal", "candidateportal", "kanban", "placements", "recruiter", "dashboard", "pipeline", "psl"],
    ["demo", "contact", "email", "book", "call", "walkthrough", "talk", "sales"],
    ["compliance", "cpd", "revalidation", "nmc", "gmc", "hcpc", "registration", "clinical", "sbar", "sbarr", "nurse", "nursing", "doctor", "midwife", "ahp", "healthcare"],
    ["deployment", "deploy", "install", "installation", "server", "gpu", "llm", "ollama", "openai", "anthropic", "whisper", "stt", "external", "model", "endpoint"],
    ["film", "video", "watch", "recording", "demo", "clip", "chapter", "product"]
  ];
  var SYN = {};
  SYN_GROUPS.forEach(function (group) {
    var stems = [];
    group.forEach(function (w) {
      var s = stem(w);
      if (stems.indexOf(s) === -1) stems.push(s);
    });
    group.forEach(function (w) {
      var s = stem(w);
      if (!SYN[s]) SYN[s] = [];
      stems.forEach(function (x) { if (SYN[s].indexOf(x) === -1) SYN[s].push(x); });
    });
  });

  var AR_SYN = {
    "السعر": "pricing", "سعر": "pricing", "أسعار": "pricing", "الأسعار": "pricing", "اسعار": "pricing",
    "التكلفة": "pricing", "تكلفة": "pricing", "الباقة": "pricing", "باقة": "pricing", "الباقات": "pricing",
    "الاشتراك": "pricing", "اشتراك": "pricing", "الخطة": "pricing", "خطة": "pricing", "الخطط": "pricing",
    "كم": "pricing", "بكم": "pricing", "السعر؟": "pricing", "الرسوم": "pricing", "رسوم": "pricing",
    "مقابلة": "voice", "المقابلة": "voice", "صوت": "voice", "صوتي": "voice", "الصوت": "voice",
    "امان": "security", "أمان": "security", "الأمن": "security", "الامن": "security", "تشفير": "security",
    "خليج": "gulf", "الخليج": "gulf", "الامارات": "gulf", "الإمارات": "gulf", "السعودية": "gulf", "سعودية": "gulf",
    "عربية": "arabic", "العربية": "arabic", "عربي": "arabic",
    "خصوصية": "privacy", "بيانات": "privacy", "توظيف": "recruitment",
    "توثيق": "ats", "فرز": "ats", "ترتيب": "ats", "مرشح": "candidate", "مرشحين": "candidates"
  };

  function norm(s) {
    return String(s || "").toLowerCase()
      .replace(/[\u2018\u2019']/g, "'")
      .replace(/(\d),(?=\d)/g, "")
      .replace(/[^a-z0-9\u0600-\u06FF\s£$%.-]+/g, " ")
      .replace(/[.\-]+/g, " ")
      .replace(/\s+/g, " ").trim();
  }

  function stem(t) {
    if (!t) return "";
    if (t.length > 4 && /ies$/.test(t)) return t.slice(0, -3) + "y";
    if (t.length > 4 && /(s|es)$/.test(t) && !/(ss|us|is)$/.test(t)) {
      return /es$/.test(t) ? t.slice(0, -2) : t.slice(0, -1);
    }
    return t;
  }

  function tokens(s) {
    var parts = norm(s).split(" ").filter(Boolean);
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var t = stem(parts[i]);
      if (t.length > 1 && !STOP[t]) out.push(t);
    }
    return out;
  }

  var docs = [];
  var df = {};
  chunks.forEach(function (c, i) {
    var titleNorm = norm(c.title || "");
    var sectionNorm = norm(c.section || "");
    var textNorm = norm(c.text || "");
    var all = titleNorm + " " + sectionNorm + " " + textNorm;
    var toks = tokens(all);
    var tf = {};
    for (var j = 0; j < toks.length; j++) tf[toks[j]] = (tf[toks[j]] || 0) + 1;
    Object.keys(tf).forEach(function (t) { df[t] = (df[t] || 0) + 1; });
    docs.push({ i: i, chunk: c, title: titleNorm, section: sectionNorm, text: textNorm, all: all, tf: tf, tokens: toks, len: Math.max(1, toks.length) });
  });

  function expandQuery(q) {
    var rawParts = norm(q).split(" ").filter(Boolean);
    var rawTokens = [];
    var weighted = {};
    var i, j;

    function addWeight(term, weight) {
      var t = stem(term);
      if (!t || t.length < 2 || STOP[t]) return;
      weighted[t] = Math.max(weighted[t] || 0, weight);
    }
    function addSynGroup(term, weight) {
      var t = stem(term);
      var group = SYN[t];
      if (!group) return;
      for (var k = 0; k < group.length; k++) addWeight(group[k], weight);
    }

    for (i = 0; i < rawParts.length; i++) {
      var rp = rawParts[i];
      if (AR_SYN[rp]) {
        var en = AR_SYN[rp];
        rawTokens.push(stem(en));
        addWeight(en, 0.95);
        addSynGroup(en, 0.55);
        continue;
      }
      var st = stem(rp);
      if (st.length < 2 || STOP[st]) continue;
      rawTokens.push(st);
      addWeight(st, 1);
      addSynGroup(st, 0.58);
    }
    var priceIntent = /\b(cost|costs|price|prices|pricing|fee|fees|how much|pilot|plan|plans|subscription|budget|charge|quote|payment)\b/.test(norm(q));
    if (!priceIntent) {
      for (var pi = 0; pi < rawParts.length; pi++) {
        if (AR_SYN[rawParts[pi]] === "pricing") { priceIntent = true; break; }
      }
    }
    return { tokens: rawTokens, weighted: weighted, phrase: norm(q), priceIntent: priceIntent };
  }

  function scoreDoc(d, parsed) {
    var terms = Object.keys(parsed.weighted);
    var score = 0;
    for (var i = 0; i < terms.length; i++) {
      var term = terms[i];
      var w = parsed.weighted[term];
      var tf = d.tf[term] || 0;
      var hit = 0;
      if (tf) {
        var idf = Math.log(1 + (docCount + 1) / (1 + (df[term] || 0)));
        var bm = (tf * 2.2) / (tf + 1.2);
        score += w * idf * bm;
        hit = 1;
      } else if (term.length >= 4) {
        var pref = 0;
        for (var j = 0; j < d.tokens.length; j++) {
          var tk = d.tokens[j];
          if (tk.length >= 4 && (tk.indexOf(term) === 0 || (term.indexOf(tk) === 0 && tk.length >= 4))) pref++;
        }
        if (pref) {
          score += w * 0.65 * (1 + Math.log(pref + 1));
          hit = 0.6;
        }
      }
      if (hit) {
        if (d.title.indexOf(term) !== -1) score += w * 1.8;
        if (d.section.indexOf(term) !== -1) score += w * 0.7;
      }
    }
    if (parsed.phrase.length >= 6 && d.all.indexOf(parsed.phrase) !== -1) score += 3.5;
    if (parsed.priceIntent && /(?:£|\$|€|\b\d[\d,]{2,}\b)/.test(d.chunk.text || "")) score += 2.4;
    if (parsed.tokens.length) {
      var allPresent = true;
      for (var k = 0; k < parsed.tokens.length; k++) {
        if (!d.tf[parsed.tokens[k]] && d.all.indexOf(parsed.tokens[k]) === -1) { allPresent = false; break; }
      }
      if (allPresent) score *= 1.18;
    }
    return score;
  }

  function search(q) {
    var parsed = expandQuery(q);
    if (!parsed.tokens.length && !parsed.phrase) return { parsed: parsed, scored: [], max: 0 };
    var scored = docs.map(function (d) {
      var raw = scoreDoc(d, parsed);
      var kind = d.chunk.kind || "";
      var granular = kind !== "section" && kind !== "hero" && kind !== "summary";
      var weight = kind.indexOf("guide") === 0 ? 0.82 : (granular ? 1.12 : 1);
      return { d: d, score: raw * weight };
    }).filter(function (x) { return x.score > 0; });
    scored.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return a.d.chunk.title.length - b.d.chunk.title.length;
    });
    return { parsed: parsed, scored: scored, max: scored.length ? scored[0].score : 0 };
  }

  function splitSentences(text) {
    var out = [];
    var re = /[^.!?]+[.!?]+/g;
    var m;
    while ((m = re.exec(text))) {
      var s = m[0].trim();
      if (s.length >= 24) out.push(s);
    }
    if (!out.length && text) out.push(String(text).trim());
    return out;
  }

  function truncate(text, max) {
    text = String(text || "").replace(/\s+/g, " ").trim();
    if (text.length <= max) return text;
    var cut = text.slice(0, max - 1);
    var sp = cut.lastIndexOf(" ");
    if (sp > max * 0.55) cut = cut.slice(0, sp);
    return cut.replace(/[,;:.\-]+$/, "") + "…";
  }

  function bestSnippet(chunk, parsed, maxLen) {
    var sentences = splitSentences(chunk.text || "");
    if (!sentences.length) return truncate(chunk.text || chunk.title || "", maxLen || 230);
    var terms = Object.keys(parsed.weighted);
    var scored = [];
    for (var i = 0; i < sentences.length; i++) {
      var s = sentences[i];
      var st = {};
      var stoks = tokens(s);
      for (var a = 0; a < stoks.length; a++) st[stoks[a]] = 1;
      var sc = 0;
      for (var j = 0; j < terms.length; j++) {
        var term = terms[j];
        var hit = !!st[term];
        if (!hit && term.length >= 4) {
          for (var b = 0; b < stoks.length; b++) {
            var tk = stoks[b];
            if (tk.length >= 4 && (tk.indexOf(term) === 0 || term.indexOf(tk) === 0)) { hit = true; break; }
          }
        }
        if (hit) sc += parsed.weighted[term];
      }
      if (i === 0) sc += 1.3;
      if (parsed.priceIntent && /(?:£|\$|€|\b\d[\d,]{2,}\b)/.test(s)) sc += 1.8;
      if (s.length > (maxLen || 230)) sc -= 0.35;
      scored.push({ s: s, score: sc, i: i });
    }
    scored.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return a.i - b.i;
    });
    var picks = [scored[0]];
    if (scored.length > 1 && scored[1].score >= scored[0].score * 0.35) picks.push(scored[1]);
    picks.sort(function (a, b) { return a.i - b.i; });
    var out = picks.map(function (x) { return x.s; }).join(" ");
    return truncate(out, maxLen || 230);
  }

  function relevance(score, max) {
    if (!max || score <= 0) return 0;
    return Math.min(99, Math.max(62, Math.round(62 + 37 * Math.min(1, score / max))));
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = text;
    return n;
  }

  function safeHref(url) {
    var u = String(url || "");
    if (/^#[A-Za-z0-9_-]+$/.test(u)) return u;
    if (/^(?:(?:privacy|ownership)\.html|guides\/[a-z0-9-]+\.html)(#[A-Za-z0-9_-]+)?$/.test(u)) return u;
    return "#top";
  }

  function makeRecCard(chunk, badge, parsed) {
    var a = el("a", "ask-rec");
    a.href = safeHref(chunk.url);
    a.setAttribute("data-ask-rec", chunk.sectionId || "");
    var top = el("span", "ask-rec-top");
    top.appendChild(el("b", "", chunk.title));
    top.appendChild(el("span", "ask-score", badge));
    a.appendChild(top);
    var snippet = parsed ? bestSnippet(chunk, parsed, 170) : truncate(chunk.text || "", 170);
    a.appendChild(el("p", "", snippet));
    a.appendChild(el("span", "ask-go", "Read " + (chunk.section || "section") + " →"));
    return a;
  }

  function fillResults(nodes) {
    while (results.firstChild) results.removeChild(results.firstChild);
    for (var i = 0; i < nodes.length; i++) results.appendChild(nodes[i]);
  }

  function renderFeatured() {
    var byId = {};
    chunks.forEach(function (c) { byId[c.id] = c; });
    var picks = (INDEX.featured || []).map(function (id) { return byId[id]; }).filter(Boolean);
    if (picks.length < 3) {
      var seen = {};
      picks.forEach(function (c) { seen[c.sectionId] = 1; });
      chunks.forEach(function (c) {
        if (picks.length >= 3) return;
        if (!seen[c.sectionId] && c.kind === "section") { picks.push(c); seen[c.sectionId] = 1; }
      });
    }
    var wrap = el("div", "ask-recs");
    wrap.appendChild(el("h3", "", "Popular starting points"));
    var grid = el("div", "ask-recs-grid");
    picks.slice(0, 3).forEach(function (c) { grid.appendChild(makeRecCard(c, "Featured", null)); });
    wrap.appendChild(grid);
    fillResults([wrap]);
  }

  function renderNoResults(query) {
    var wrap = el("div", "ask-empty");
    wrap.textContent = "No direct match for “" + truncate(query, 80) + "”. Try “pilot pricing”, “voice-only interview”, “Gulf Arabic”, “post-quantum security”, “ROI” or “CRM”.";
    fillResults([wrap]);
  }

  function renderSearch(query) {
    var res = search(query);
    if (!res.scored.length) {
      renderNoResults(query);
      return null;
    }
    var top = res.scored.slice(0, 3).map(function (x) { return { chunk: x.d.chunk, score: x.score }; });
    var topChunk = top[0].chunk;
    var summaryText = bestSnippet(topChunk, res.parsed, 300);

    var nodes = [];
    var answer = el("div", "ask-answer");
    var head = el("div", "ask-answer-head");
    var pill = el("span", "pill");
    pill.appendChild(el("span", "dot"));
    pill.appendChild(document.createTextNode("Grounded answer"));
    head.appendChild(pill);
    head.appendChild(el("span", "ask-meta", "from " + top.length + " matching website passages"));
    answer.appendChild(head);
    var summary = el("p", "ask-summary", summaryText);
    answer.appendChild(summary);

    // Supporting points from distinct passages/sections.
    var points = el("ul", "ask-points");
    var seenSnippets = {};
    seenSnippets[norm(summaryText).slice(0, 70)] = 1;
    for (var i = 0; i < res.scored.length && points.children.length < 3; i++) {
      var c = res.scored[i].d.chunk;
      if (c.id === topChunk.id) continue;
      var snip = bestSnippet(c, res.parsed, 170);
      var key = norm(snip).slice(0, 70);
      if (seenSnippets[key]) continue;
      seenSnippets[key] = 1;
      var li = el("li");
      var a = el("a", "", c.title);
      a.href = safeHref(c.url);
      li.appendChild(a);
      li.appendChild(el("span", "", snip));
      points.appendChild(li);
    }
    if (points.children.length) answer.appendChild(points);
    nodes.push(answer);

    // Section-diverse recommendations: the best-answer section first, then other sections.
    // In-page product sections are preferred; the privacy page is kept for privacy/data queries.
    var privacyIntent = /\b(privacy|data|gdpr|train|training|consent|retention|pii|store|stored|storage|delete|deletion|transcript|recorded|recording|anonym\w*)\b/.test(res.parsed.phrase) ||
      res.parsed.tokens.indexOf("privacy") !== -1;
    var recPool = res.scored.slice();
    if (!privacyIntent) {
      var productRecs = recPool.filter(function (x) { return x.d.chunk.sectionId !== "privacy"; });
      var privacyRecs = recPool.filter(function (x) { return x.d.chunk.sectionId === "privacy"; });
      recPool = productRecs.concat(privacyRecs);
    }
    var recs = [{ chunk: topChunk, score: res.max }];
    var seenSections = {};
    seenSections[topChunk.sectionId] = 1;
    for (var r = 0; r < recPool.length && recs.length < 3; r++) {
      var rc = recPool[r].d.chunk;
      if (seenSections[rc.sectionId]) continue;
      seenSections[rc.sectionId] = 1;
      recs.push({ chunk: rc, score: recPool[r].score });
    }
    // Fill from any other useful chunk if the index is small.
    for (var f = 0; f < recPool.length && recs.length < 3; f++) {
      var fc = recPool[f].d.chunk;
      if (recs.some(function (x) { return x.chunk.id === fc.id; })) continue;
      recs.push({ chunk: fc, score: recPool[f].score });
    }
    var recWrap = el("div", "ask-recs");
    recWrap.appendChild(el("h3", "", "Recommended sections for you"));
    var grid = el("div", "ask-recs-grid");
    recs.slice(0, 3).forEach(function (item) {
      grid.appendChild(makeRecCard(item.chunk, relevance(item.score, res.max) + "% match", res.parsed));
    });
    recWrap.appendChild(grid);
    nodes.push(recWrap);
    fillResults(nodes);

    maybeExternalAnswer(query, top, summary, answer, res.parsed);
    return res;
  }

  function maybeExternalAnswer(query, top, summaryNode, answerBox, parsed) {
    var endpoint = String(CFG.aiSearchEndpoint || "").trim();
    if (!endpoint) return;
    var ctx = top.map(function (t) {
      return { title: t.chunk.title, url: t.chunk.url, text: String(t.chunk.text || "").slice(0, 1200) };
    });
    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { try { controller.abort(); } catch (e) {} }, 9000) : null;
    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify({ query: query, context: ctx }),
      signal: controller ? controller.signal : undefined
    }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (data) {
      if (timer) clearTimeout(timer);
      if (data && typeof data.answer === "string" && data.answer.trim()) {
        summaryNode.textContent = data.answer.trim();
        var pill = answerBox.querySelector(".ask-answer-head .pill");
        if (pill) {
          pill.textContent = "";
          var dot = el("span", "dot");
          pill.appendChild(dot);
          pill.appendChild(document.createTextNode("AI answer · site context"));
        }
      }
    }).catch(function () {
      if (timer) clearTimeout(timer);
    });
  }

  function updateUrl(q) {
    if (!window.history || !history.replaceState) return;
    try {
      var url = new URL(window.location.href);
      if (q) url.searchParams.set("q", q); else url.searchParams.delete("q");
      url.hash = "#ask";
      history.replaceState(null, "", url.toString());
    } catch (e) {}
  }

  function runSearch(q) {
    q = String(q || "").trim();
    if (!q) {
      renderFeatured();
      updateUrl("");
      return;
    }
    renderSearch(q);
    updateUrl(q);
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var q = input.value.trim();
    if (!q) { input.focus(); renderFeatured(); return; }
    runSearch(q);
  });

  Array.prototype.forEach.call(document.querySelectorAll("[data-ask-query]"), function (btn) {
    btn.addEventListener("click", function () {
      input.value = btn.getAttribute("data-ask-query") || "";
      runSearch(input.value);
    });
  });

  // Expose a read-only search API for tests / automation / AI agents.
  window.MedRankSearch = {
    search: function (q) {
      var res = search(q);
      return {
        query: String(q || ""),
        results: res.scored.slice(0, 8).map(function (x) {
          return {
            id: x.d.chunk.id,
            title: x.d.chunk.title,
            section: x.d.chunk.sectionId,
            kind: x.d.chunk.kind,
            url: x.d.chunk.url,
            score: Math.round(x.score * 100) / 100
          };
        })
      };
    }
  };

  // Initial state: support shareable ?q=... links (SearchAction target).
  var initial = "";
  try { initial = (new URLSearchParams(window.location.search).get("q") || "").trim(); } catch (e) {}
  if (initial) {
    input.value = initial;
    runSearch(initial);
    if (askSection && askSection.scrollIntoView) {
      setTimeout(function () {
        askSection.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      }, 380);
    }
  } else {
    renderFeatured();
  }
})();
