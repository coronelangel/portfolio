// The form posts to Web3Forms. Its access key is public by design and lives in the HTML.
// Without JavaScript the form still submits through its action attribute.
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
  const types = Object.freeze({ "cloud-platform": "Cloud", "delivery-governance": "CI/CD", "ai-security": "AI" });
  const text = es ? {
    sending: "Enviando…",
    sent: "¡Gracias! Recibí tu consulta y te respondo por email.",
    failed: "No se pudo enviar. Probá de nuevo o escribime por LinkedIn."
  } : {
    sending: "Sending…",
    sent: "Thank you. Your inquiry was sent and I will reply by email.",
    failed: "The message could not be sent. Please try again or contact me on LinkedIn."
  };
  const form = document.getElementById("contact-form");
  const status = document.getElementById("form-status");

  const selected = new URLSearchParams(location.search).get("service");
  if (Object.hasOwn(names, selected)) {
    const target = document.getElementById("selected-service");
    const p = document.createElement("p");
    p.textContent = (es ? "Servicio seleccionado: " : "Selected engagement: ") + names[selected];
    target.appendChild(p);
    target.hidden = false;
    form.elements.inquiry_type.value = types[selected];
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector("button[type=submit]");
    const data = new FormData(form);
    if (Object.hasOwn(names, selected)) data.set("service", names[selected]);
    button.disabled = true;
    status.className = "form-status";
    status.textContent = text.sending;
    try {
      const response = await fetch(form.action, { method: "POST", headers: { Accept: "application/json" }, body: data });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error("rejected");
      form.reset();
      status.classList.add("ok");
      status.textContent = text.sent;
    } catch (_) {
      // The typed message stays in the form so it can be sent again.
      status.classList.add("error");
      status.textContent = text.failed;
    } finally {
      button.disabled = false;
    }
  });
})();
