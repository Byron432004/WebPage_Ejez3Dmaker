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
  const revealTargets = document.querySelectorAll(".service-item");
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

// Mejora progresiva: en pantallas grandes, las etapas cambian solo al activar los controles.
// En tablet y móvil, el proceso vuelve a ser una lista completa en flujo vertical.
const processStory = document.querySelector("[data-process-story]");
const gsapEngine = window.gsap;

if (processStory) {
  const processSteps = [...processStory.querySelectorAll(".process-story__step")];
  const processCount = processStory.querySelector("[data-story-count]");
  const progressTrack = processStory.querySelector("[data-story-progress-track]");
  const progressFill = processStory.querySelector("[data-story-progress]");

  const processControls = processStory.querySelector("[data-story-controls]");
  const previousButton = processStory.querySelector("[data-story-prev]");
  const nextButton = processStory.querySelector("[data-story-next]");
  const processStatus = processStory.querySelector("[data-story-status]");
  const processHint = processStory.parentElement.querySelector("[data-process-hint]");
  const desktopLayout = window.matchMedia("(min-width: 1200px) and (hover: hover) and (pointer: fine)");
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let currentStep = 0;
  let isManual = false;
  let transitionId = 0;

  const getStepTitle = (step, index) =>
    step.querySelector("h3")?.textContent.trim() || `Etapa ${index + 1}`;

  const updateStepStatus = () => {
    const currentStepLabel = String(currentStep + 1).padStart(2, "0");
    const totalStepsLabel = String(processSteps.length).padStart(2, "0");

    if (processCount) processCount.textContent = `${currentStepLabel} / ${totalStepsLabel}`;
    if (progressFill) {
      progressFill.style.transform = `scaleX(${(currentStep + 1) / processSteps.length})`;
    }
    if (processStatus) {
      processStatus.textContent = `Etapa ${currentStep + 1} de ${processSteps.length}: ${getStepTitle(processSteps[currentStep], currentStep)}`;
    }
    previousButton?.setAttribute("aria-disabled", String(currentStep === 0));
    nextButton?.setAttribute("aria-disabled", String(currentStep === processSteps.length - 1));
  };

  const setStepState = (step, { visible, current, inert = !visible }) => {
    step.hidden = !visible;
    step.inert = inert;
    if (current) {
      step.removeAttribute("aria-hidden");
      step.setAttribute("aria-current", "step");
      step.querySelectorAll("img").forEach((image) => { image.loading = "eager"; });
    } else {
      step.removeAttribute("aria-current");
      if (visible) step.removeAttribute("aria-hidden");
      else step.setAttribute("aria-hidden", "true");
    }
  };

  const showAllSteps = () => {
    transitionId += 1;
    if (gsapEngine) gsapEngine.killTweensOf(processSteps);
    const focusWasInControls = processControls?.contains(document.activeElement);

    isManual = false;
    processStory.classList.remove("is-manual");
    processSteps.forEach((step) => {
      setStepState(step, { visible: true, current: false });
      step.style.removeProperty("opacity");
      step.style.removeProperty("transform");
      step.style.removeProperty("visibility");
      step.style.removeProperty("z-index");
    });
    if (processControls) processControls.hidden = true;
    if (processCount) processCount.hidden = true;
    if (progressTrack) progressTrack.hidden = true;
    if (processHint) processHint.textContent = "Las cuatro etapas del pedido, de la idea a la entrega.";
    updateStepStatus();

    if (focusWasInControls) processStory.focus({ preventScroll: true });
  };

  const showManualStep = () => {
    if (processSteps.length < 2 || !previousButton || !nextButton) {
      showAllSteps();
      return;
    }

    if (!isManual) {
      const focusedStep = processSteps.findIndex((step) => step.contains(document.activeElement));
      if (focusedStep >= 0) currentStep = focusedStep;
    }

    isManual = true;
    processStory.classList.add("is-manual");
    if (processControls) processControls.hidden = false;
    if (processCount) processCount.hidden = false;
    if (progressTrack) progressTrack.hidden = false;
    if (processHint) processHint.textContent = "Usa Anterior y Siguiente para recorrer las etapas a tu ritmo.";
    processSteps.forEach((step, index) => {
      setStepState(step, { visible: index === currentStep, current: index === currentStep });
    });
    updateStepStatus();
  };

  const syncProcessLayout = () => {
    if (desktopLayout.matches) showManualStep();
    else showAllSteps();
  };

  const goToStep = (nextStep, event) => {
    if (!isManual || nextStep < 0 || nextStep >= processSteps.length || nextStep === currentStep) return;

    const previousStepIndex = currentStep;
    const previousStep = processSteps[previousStepIndex];
    const nextStepElement = processSteps[nextStep];
    const direction = nextStep > previousStepIndex ? 1 : -1;
    const shouldAnimate = Boolean(gsapEngine && !prefersReducedMotion.matches && event.detail > 0);

    currentStep = nextStep;
    transitionId += 1;
    const activeTransition = transitionId;

    if (!shouldAnimate) {
      if (gsapEngine) gsapEngine.killTweensOf(processSteps);
      processSteps.forEach((step, index) => {
        setStepState(step, { visible: index === currentStep, current: index === currentStep });
        step.style.removeProperty("opacity");
        step.style.removeProperty("transform");
        step.style.removeProperty("visibility");
        step.style.removeProperty("z-index");
      });
      updateStepStatus();
      return;
    }

    gsapEngine.killTweensOf(processSteps);
    processSteps.forEach((step, index) => {
      if (index !== previousStepIndex && index !== currentStep) {
        setStepState(step, { visible: false, current: false });
        gsapEngine.set(step, { clearProps: "opacity,visibility,transform,zIndex" });
      }
    });
    setStepState(previousStep, { visible: true, current: false, inert: true });
    setStepState(nextStepElement, { visible: true, current: true });
    gsapEngine.set(previousStep, { zIndex: 1, x: 0, autoAlpha: 1 });
    gsapEngine.set(nextStepElement, { zIndex: 2, x: direction * 26, autoAlpha: 0 });
    updateStepStatus();

    gsapEngine.to(previousStep, {
      x: direction * -18,
      autoAlpha: 0,
      duration: 0.16,
      ease: "power2.out",
    });
    gsapEngine.to(nextStepElement, {
      x: 0,
      autoAlpha: 1,
      duration: 0.22,
      ease: "power2.out",
      onComplete: () => {
        if (activeTransition !== transitionId) return;
        setStepState(previousStep, { visible: false, current: false });
        gsapEngine.set([previousStep, nextStepElement], { clearProps: "opacity,visibility,transform,zIndex" });
      },
    });
  };

  previousButton?.addEventListener("click", (event) => {
    if (previousButton.getAttribute("aria-disabled") === "true") return;
    goToStep(currentStep - 1, event);
  });
  nextButton?.addEventListener("click", (event) => {
    if (nextButton.getAttribute("aria-disabled") === "true") return;
    goToStep(currentStep + 1, event);
  });

  if (desktopLayout.addEventListener) desktopLayout.addEventListener("change", syncProcessLayout);
  else desktopLayout.addListener(syncProcessLayout);
  if (prefersReducedMotion.addEventListener) {
    prefersReducedMotion.addEventListener("change", () => {
      if (!prefersReducedMotion.matches || !isManual || !gsapEngine) return;
      transitionId += 1;
      gsapEngine.killTweensOf(processSteps);
      processSteps.forEach((step, index) => {
        setStepState(step, { visible: index === currentStep, current: index === currentStep });
        gsapEngine.set(step, { clearProps: "opacity,visibility,transform,zIndex" });
      });
      updateStepStatus();
    });
  }
  syncProcessLayout();
}
