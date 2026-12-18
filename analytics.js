(() => {
  if (window.trackSiteEvent) return;
  const pageType = document.body?.dataset.pageType || "other";
  // Relaciona o clique ao resultado visível nesta página, sem guardar dados do endereço.
  let currentCoverage = "not_consulted";
  let school = "";
  const sendEvent = (name, params = {}) => {
    if (name === "school_confirmed" || name === "school_future" || name === "school_outside" || name === "school_reset") {
      school = name;
      currentCoverage = "not_consulted";
    }
    if (name === "school_reset" || typeof window.gtag !== "function") return;
    // Only categorical metadata: never forward a CEP, address or WhatsApp URL.
    const safe = { page_path: window.location.pathname, page_type: pageType };
    for (const key of ["coverage_status", "click_source", "error_type"]) {
      if (typeof params[key] === "string") safe[key] = params[key];
    }
    if (name === "cep_result") currentCoverage = safe.coverage_status;
    window.gtag("event", name, safe);
  };

  window.trackSiteEvent = sendEvent;

  // Evita sobrepor o formulário ou duplicar o atalho enquanto há contato visível.
  const floating = document.querySelector("a.floating");
  if (floating && "IntersectionObserver" in window) {
    const visible = new Set();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      floating.style.display = visible.size ? "none" : "";
    });
    document.querySelectorAll(".actions, .cep-card, .contact-box, footer")
      .forEach(section => observer.observe(section));
  }

  const whatsappSource = link => {
    if (link.id === "without-cep") return "without_cep";
    if (link.id === "result-whatsapp") return "cep_result";
    if (link.id === "cep-fallback-whatsapp") return "cep_fallback";
    if (link.classList.contains("floating")) return "floating_button";
    if (link.closest(".topbar")) return "header";
    if (link.closest(".contact-cta")) return "contact_section";
    if (link.closest("footer")) return "footer";
    if (link.closest(".hero") || link.closest(".route-hero")) return "hero";
    return "other";
  };

  document.addEventListener("input", event => {
    if (event.target.id === "cep-input") currentCoverage = "not_consulted";
  });
  document.addEventListener("submit", event => {
    if (event.target.id === "cep-form") currentCoverage = "not_consulted";
  });

  document.addEventListener("click", event => {
    const link = event.target.closest?.('a[href*="wa.me/"]');
    if (!link) {
      const campaign = event.target.closest('a[href="/matriculas-2027-transporte-escolar-unidade-penha/"]');
      if (campaign) {
        const source = campaign.classList.contains("enrollment-link") ? "hero" :
          campaign.closest(".route-card") ? "route_card" : "banner";
        sendEvent("enrollment_click", { click_source: source });
      }
      return;
    }

    const details = {
      click_source: whatsappSource(link),
      coverage_status: link.dataset.coverageStatus || currentCoverage
    };
    sendEvent("whatsapp_click", details);
    if (school === "school_confirmed" || school === "school_future") {
      sendEvent("whatsapp_qualified", details);
    }
  });
})();
