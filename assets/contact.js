// Public configuration: replace the empty string with the published Tally link (https://tally.so/r/FORM_ID).
// No secrets or private contact details belong here.
const TALLY_FORM_URL = "";
(() => {
  const es = document.documentElement.lang === "es";
  const names = Object.freeze(es ? {
    "cloud-platform": "Revisión de arquitectura cloud y de plataforma",
    "delivery-governance": "Evaluación de modernización CI/CD",
    "ai-security": "Revisión de preparación para producción de IA y agentes"
  } : {
    "cloud-platform": "Cloud & Platform Architecture Review",
    "delivery-governance": "CI/CD Modernization Assessment",
    "ai-security": "AI & Agentic Production Readiness Review"
  });
  const selected = new URLSearchParams(location.search).get("service");
  if (Object.hasOwn(names, selected)) {
    const target = document.getElementById("selected-service");
    const p = document.createElement("p");
    p.textContent = (es ? "Servicio seleccionado: " : "Selected engagement: ") + names[selected];
    target.appendChild(p);
    target.hidden = false;
  }
  if (!TALLY_FORM_URL) return;
  try {
    const url = new URL(TALLY_FORM_URL);
    if (url.origin !== "https://tally.so" || !/^\/r\/[A-Za-z0-9]+\/?$/.test(url.pathname) || url.username || url.password) return;
    url.search = ""; url.hash = "";
    document.getElementById("tally-link").href = url.href;
    document.getElementById("tally-contact").hidden = false;
    document.querySelector("#linkedin-contact .btn").classList.remove("primary");
    // LinkedIn remains as an alternative contact channel.
  } catch (_) { /* Keep the real LinkedIn fallback if configuration is invalid. */ }
})();
