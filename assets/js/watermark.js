/* MedRank Glimmer watermark + anti-clone canary (marketing site) */
(function () {
  "use strict";
  window.MedRankWatermark = {
    owner: "MedRank-Glimmer-1.5-2026",
    canary: "GLIM-52-6656-2026",
    pqc: "ML-KEM Kyber-1024 + ML-DSA Dilithium3 (hybrid Ed25519/AES-256 fallback)",
    antiClone: "hardware-fingerprint licence + ML-DSA signature",
    notice: "Glimmer watermark canary GLIM-52-6656-2026. Unauthorised cloning or framing is traceable."
  };
  try {
    if (!document.querySelector('meta[name="medrank-watermark"]')) {
      var m = document.createElement("meta");
      m.name = "medrank-watermark";
      m.content = "GLIM-52-6656-2026";
      document.head.appendChild(m);
    }
  } catch (e) {}
  try {
    var official = /(^|\.)github\.io$/.test(location.hostname) || /(^|\.)medrank\.ai$/.test(location.hostname) || location.hostname === "127.0.0.1" || location.hostname === "localhost";
    if (window.top !== window.self && official) {
      window.top.location = window.self.location.href;
    }
  } catch (e) {}
})();
