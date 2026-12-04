const galleryControls = document.querySelector("[data-gallery-controls]");
const galleryGrid = document.querySelector("#work-grid");
const galleryStatus = document.querySelector("#gallery-status");
const galleryMore = document.querySelector("[data-gallery-more]");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

if (galleryControls && galleryGrid && galleryStatus && galleryMore) {
  const filterButtons = [...galleryControls.querySelectorAll("[data-filter]")];
  const projectCards = [...galleryGrid.querySelectorAll("[data-category]")];
  const validCategories = new Set(filterButtons.map((button) => button.dataset.filter));
  const categoryNames = {
    featured: "colección de estudio",
    figuras: "figuras",
    accesorios: "accesorios",
    negocios: "proyectos para negocios",
    qr: "señalética QR y NFC",
  };
  const pageSize = 6;
  let currentCategory = "featured";
  let expanded = false;

  filterButtons.forEach((button) => {
    const count = projectCards.filter((card) => card.dataset.category === button.dataset.filter).length;
    const label = button.querySelector("[data-count]");
    if (label) label.textContent = String(count);
  });

  const animateVisibleCards = (cards) => {
    if (reducedMotion.matches || !Element.prototype.animate) return;
    cards.forEach((card, index) => {
      card.animate(
        [{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "translateY(0)" }],
        { duration: 220, delay: Math.min(index * 25, 100), easing: "cubic-bezier(.23, 1, .32, 1)" }
      );
    });
  };

  const renderGallery = (animate = false) => {
    const matching = projectCards.filter((card) => currentCategory === "featured"
      ? card.hasAttribute("data-featured")
      : card.dataset.category === currentCategory);
    const visible = expanded ? matching : matching.slice(0, pageSize);

    projectCards.forEach((card) => { card.hidden = !visible.includes(card); });
    filterButtons.forEach((button) => {
      const selected = button.dataset.filter === currentCategory;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });

    galleryMore.hidden = matching.length <= pageSize;
    galleryMore.setAttribute("aria-expanded", String(expanded));
    galleryMore.querySelector("[data-more-label]").textContent = expanded ? "Mostrar menos trabajos" : "Mostrar más trabajos";
    galleryMore.querySelector("[data-more-icon]").textContent = expanded ? "↑" : "↓";
    galleryStatus.textContent = `Se muestran ${visible.length} de ${matching.length} trabajos de ${categoryNames[currentCategory]}.`;
    if (animate) animateVisibleCards(visible);
  };

  const updateCategoryUrl = () => {
    const url = new URL(window.location.href);
    if (currentCategory === "featured") url.searchParams.delete("categoria");
    else url.searchParams.set("categoria", currentCategory);
    try {
      window.history.replaceState(null, "", `${url.pathname}${url.search}${url.hash}`);
    } catch {
      // La galería sigue funcionando cuando el archivo local impide cambiar la URL.
    }
  };

  galleryControls.hidden = false;
  filterButtons.forEach((button) => {
    button.addEventListener("click", (event) => {
      currentCategory = currentCategory === button.dataset.filter ? "featured" : button.dataset.filter;
      expanded = false;
      renderGallery(event.detail !== 0);
      updateCategoryUrl();
    });
  });

  galleryMore.addEventListener("click", (event) => {
    const previouslyVisible = projectCards.filter((card) => !card.hidden);
    expanded = !expanded;
    renderGallery();
    if (event.detail !== 0) {
      animateVisibleCards(projectCards.filter((card) => !card.hidden && !previouslyVisible.includes(card)));
    }
  });

  const requestedCategory = new URL(window.location.href).searchParams.get("categoria");
  currentCategory = validCategories.has(requestedCategory) ? requestedCategory : "featured";
  renderGallery();
}

// La entrada sutil acompaña la lectura. El contenido nunca queda oculto sin JS.
if ("IntersectionObserver" in window && !reducedMotion.matches) {
  const revealTargets = document.querySelectorAll(".service-item, .process-list li");
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12 });

  revealTargets.forEach((target) => {
    target.classList.add("reveal-on-scroll");
    revealObserver.observe(target);
  });
}

const mobileMenu = document.querySelector(".mobile-menu");
if (mobileMenu) {
  mobileMenu.querySelectorAll("a[href^='#']").forEach((link) => {
    link.addEventListener("click", () => { mobileMenu.open = false; });
  });
  mobileMenu.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && mobileMenu.open) {
      mobileMenu.open = false;
      mobileMenu.querySelector("summary").focus();
    }
  });
}
