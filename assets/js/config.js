/* MedRank AI — website configuration. Edit these values before launch. */
window.MEDRANK_CONFIG = {
  email: "rudradevthacker@gmail.com",
  // Optional: paste a Cal.com / Tally link to show a direct booking button.
  bookingUrl: "",
  tallyUrl: "",
  // Optional zero-backend form endpoint (FormSubmit.co, n8n webhook, Basin, etc.).
  // Example: "https://formsubmit.co/ajax/rudradevthacker@gmail.com"
  // Leave empty and the demo form falls back to a pre-filled mailto:email.
  formEndpoint: "",
  // Optional AI endpoint for grounded answers (POST JSON {query, context:[{title,url,text}]} -> {answer}).
  // Leave empty to use the built-in on-device grounded retrieval + answer synthesis.
  aiSearchEndpoint: "",
  whatsapp: "",
  linkedin: "",
  filmUrl: "assets/video/film.mp4",
  posterUrl: "assets/img/poster.jpg",
  privacyUrl: "privacy.html",
};
