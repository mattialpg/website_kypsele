const header = document.getElementById("header");
const headerChapters = document.getElementById("header-chapters");
const navMenuToggle = header?.querySelector(".nav-menu-toggle");
const heroTitle = document.querySelector(".hero-title");
const heroSubheading = document.querySelector(".hero-subheading");
const heroVisual = document.querySelector(".hero-visual");
const heroImageContainer = heroVisual?.querySelector(".hero-image-container");
const heroImage = heroImageContainer?.querySelector(".hero-fg");
const footer = document.getElementById("about");
const footerPlaceholder = document.querySelector(".footer-placeholder");

const syncHeroSubheadingWidth = () => {
  if (!heroTitle || !heroSubheading) return;
  const titleRect = heroTitle.getBoundingClientRect();
  if (titleRect.width > 0) {
    heroSubheading.style.setProperty("--hero-title-width", `${titleRect.width * 1.2}px`);
  }

  const visualRect = heroVisual?.getBoundingClientRect();
  const imageWidth = heroImage?.naturalWidth;
  const imageHeight = heroImage?.naturalHeight;
  if (!visualRect || !imageWidth || !imageHeight || !titleRect.height) return;

  const imageRatio = imageWidth / imageHeight;
  const fittedHeight = Math.min(
    titleRect.height * 2,
    imageHeight,
    visualRect.height,
    visualRect.width / imageRatio
  );
  if (fittedHeight > 0) {
    heroImageContainer.style.setProperty("--hero-image-height", `${fittedHeight}px`);
    heroImageContainer.style.setProperty("--hero-image-width", `${fittedHeight * imageRatio}px`);
  }
};

if (heroTitle && heroSubheading) {
  if ("ResizeObserver" in window) {
    const heroResizeObserver = new ResizeObserver(syncHeroSubheadingWidth);
    heroResizeObserver.observe(heroTitle);
    if (heroVisual) heroResizeObserver.observe(heroVisual);
  } else {
    window.addEventListener("resize", syncHeroSubheadingWidth, { passive: true });
  }
  heroImage?.addEventListener("load", syncHeroSubheadingWidth);
  syncHeroSubheadingWidth();
  document.fonts?.ready.then(syncHeroSubheadingWidth);
}

const contactOverlay = document.querySelector("[data-contact-overlay]");
const contactPanel = contactOverlay?.querySelector(".contact-panel");
const contactCloseButton = contactOverlay?.querySelector(".contact-close");
const contactForm = contactOverlay?.querySelector("[data-contact-form]");
const contactMessage = contactForm?.querySelector('textarea[name="message"]');
const pageRoots = [
  document.querySelector(".site-layout"),
  document.querySelector(".footer")
].filter(Boolean);
let contactRestoreFocus = null;
let contactCloseTimer = null;

const resizeContactMessage = () => {
  if (!contactMessage || !contactOverlay || contactOverlay.hidden) return;
  contactMessage.style.height = "auto";
  contactMessage.style.height = `${contactMessage.scrollHeight + 2}px`;
};

contactMessage?.addEventListener("input", resizeContactMessage);
window.addEventListener("resize", resizeContactMessage, { passive: true });

const setPageInert = (inert) => {
  pageRoots.forEach((root) => {
    root.inert = inert;
  });
};

const setBackgroundScrollLocked = (locked) => {
  if (locked) lenis?.stop();
  else lenis?.start();
};

const getContactFocusableElements = () => [...contactPanel?.querySelectorAll(
  "button:not([disabled]), a[href], input:not([disabled]), textarea:not([disabled]), select:not([disabled])"
) || []].filter((element) => {
  const style = getComputedStyle(element);
  return style.display !== "none" && style.visibility !== "hidden";
});

const closeContactOverlay = () => {
  if (!contactOverlay || contactOverlay.hidden) return;

  contactOverlay.classList.remove("is-open");
  document.documentElement.classList.remove("is-contact-open");
  document.body.classList.remove("is-contact-open");
  window.clearTimeout(contactCloseTimer);
  contactCloseTimer = window.setTimeout(() => {
    contactOverlay.hidden = true;
    setPageInert(false);
    setBackgroundScrollLocked(false);
    const restoreTarget = contactRestoreFocus;
    contactRestoreFocus = null;
    restoreTarget?.focus();
  }, 220);
};

const openContactOverlay = (event) => {
  if (!contactOverlay) return;

  event.preventDefault();
  cancelNavigationScroll();
  window.clearTimeout(contactCloseTimer);
  contactRestoreFocus = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
  contactOverlay.hidden = false;
  document.documentElement.classList.add("is-contact-open");
  document.body.classList.add("is-contact-open");
  setPageInert(true);
  setBackgroundScrollLocked(true);
  requestAnimationFrame(() => {
    contactOverlay.classList.add("is-open");
    resizeContactMessage();
    window.setTimeout(() => contactCloseButton?.focus(), 50);
  });
};

document.querySelectorAll("[data-contact-open]").forEach((trigger) => {
  trigger.addEventListener("click", openContactOverlay);
});

contactOverlay?.addEventListener("click", (event) => {
  if (event.target.closest("[data-contact-close]")) closeContactOverlay();
});

document.addEventListener("keydown", (event) => {
  if (!contactOverlay || contactOverlay.hidden) return;

  if (event.key === "Escape") {
    event.preventDefault();
    closeContactOverlay();
    return;
  }

  if (event.key !== "Tab") return;

  const focusable = getContactFocusableElements();
  if (!focusable.length) return;

  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const activeIndex = focusable.indexOf(document.activeElement);

  if (event.shiftKey) {
    if (activeIndex <= 0) {
      event.preventDefault();
      last.focus();
    }
  } else if (activeIndex === -1 || activeIndex === focusable.length - 1) {
    event.preventDefault();
    first.focus();
  }
});

const MAILTO_URL_LIMIT = 1800;

const buildContactMailto = (mailto, name, email, message) => {
  const subject = encodeURIComponent("Website enquiry");
  const shortenedNote = "\n\n[Message shortened to fit an email link. The rest is still in the form.]";
  const hrefFor = (text) => {
    const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\n${text}`);
    return `${mailto}?subject=${subject}&body=${body}`;
  };

  if (hrefFor(message).length <= MAILTO_URL_LIMIT) {
    return { href: hrefFor(message), shortened: false };
  }

  let low = 0;
  let high = message.length;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (hrefFor(`${message.slice(0, mid)}${shortenedNote}`).length <= MAILTO_URL_LIMIT) low = mid;
    else high = mid - 1;
  }

  return {
    href: hrefFor(`${message.slice(0, low)}${shortenedNote}`),
    shortened: true
  };
};

const submitContactForm = (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;

  const formData = new FormData(form);
  const { href, shortened } = buildContactMailto(
    form.action,
    String(formData.get("name") || "").trim(),
    String(formData.get("email") || "").trim(),
    String(formData.get("message") || "").trim()
  );

  const contactStatus = form.querySelector("[data-contact-status]");
  if (contactStatus) {
    contactStatus.textContent = shortened
      ? "Your email app should open with a shortened draft. The full message is still here."
      : "Your email app should open with a draft ready to send.";
  }
  window.location.href = href;
};

document.querySelectorAll("[data-contact-form]").forEach((form) => {
  form.addEventListener("submit", submitContactForm);
});

const footerTime = document.querySelector("[data-footer-time]");
if (footerTime) {
  const barcelonaTime = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Madrid",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23"
  });
  const updateFooterTime = () => {
    const now = new Date();
    footerTime.dateTime = now.toISOString();
    footerTime.textContent = barcelonaTime.format(now);
    window.setTimeout(updateFooterTime, 60000 - now.getTime() % 60000);
  };
  updateFooterTime();
}

const chapterNavItems = [...document.querySelectorAll("[data-chapter]")];
const sectionRevealConfig = {
  home: {
    contentSelector: ".hero-content"
  },
  expertise: {
    contentSelector: ".section-body",
    itemSelector: ".expertise-item"
  },
  projects: {
    contentSelector: ".section-body",
    itemSelector: ".projects-carousel"
  },
  approach: {
    contentSelector: ".impact-list",
    itemSelector: ".impact-row"
  },
  innovation: {
    contentSelector: ".partner-grid",
    itemSelector: ".innovation-row"
  }
};

const sectionRevealDefaults = {
  titleStart: 0.25,
  titleEnd: 1
};

const sectionRevealRecords = new Map();

Object.entries(sectionRevealConfig).forEach(([sectionId, config]) => {
  const section = document.getElementById(sectionId);
  const content = config.contentSelector
    ? section?.querySelector(config.contentSelector)
    : null;
  if (!content) return;

  content.classList.add("section-reveal-content");

  if (config.itemSelector) {
    content.querySelectorAll(config.itemSelector).forEach((item) => {
      item.classList.add("section-reveal-item");
    });
  }

  sectionRevealRecords.set(section, {
    section,
    content
  });
});

const chapterSections = ["home", "expertise", "projects", "approach", "innovation"]
  .map((id) => document.getElementById(id))
  .filter(Boolean);
const dampedScrollMedia = window.matchMedia("(prefers-reduced-motion: reduce)");
const mobileLayoutMedia = window.matchMedia("(max-width: 979px), (max-height: 599px)");
const smallMobileNavigationMedia = window.matchMedia("(max-width: 480px)");
const isPinchZoomed = () => Boolean(
  window.visualViewport && Math.abs(window.visualViewport.scale - 1) > 0.01
);
const topNavigationMedia = window.matchMedia("(max-width: 1320px), (max-height: 599px)");
const lateralNavigationMedia = window.matchMedia("(min-width: 1321px) and (min-height: 600px)");
const desktopLayoutMedia = window.matchMedia("(min-width: 980px) and (min-height: 600px)");
const getFooterTarget = () => mobileLayoutMedia.matches ? footer : footerPlaceholder;
const initialLocationHash = window.location.hash || "#home";

const syncHeaderHeight = () => {
  if (!header) return;
  if (!topNavigationMedia.matches) {
    document.documentElement.style.removeProperty("--header-height");
    document.documentElement.style.removeProperty("--header-actual-height");
    return;
  }

  const headerRect = header.getBoundingClientRect();
  const navContentBottom = [...header.querySelectorAll(".logo-link, .header-chapters, .nav-actions")]
    .reduce((bottom, element) => Math.max(bottom, element.getBoundingClientRect().bottom), headerRect.bottom);
  const actualHeaderHeight = headerRect.height;
  const reservedHeaderHeight = Math.ceil(Math.max(
    header.scrollHeight,
    headerRect.height,
    navContentBottom - headerRect.top
  ) + 8);
  document.documentElement.style.setProperty("--header-actual-height", `${actualHeaderHeight}px`);
  document.documentElement.style.setProperty("--header-height", `${reservedHeaderHeight}px`);
};

if (header) {
  if ("ResizeObserver" in window) new ResizeObserver(syncHeaderHeight).observe(header);
  syncHeaderHeight();
}
let viewportAnchor = null;
let layoutWidth = window.innerWidth;
let layoutHeight = window.innerHeight;
let usesTopNavigation = topNavigationMedia.matches;
let viewportResize = null;
let landingScrollPending = true;
let landingScrollScheduled = false;

const scrollPositionStorageKey = "kypseleLabsScrollY";
const navigationType = performance.getEntriesByType("navigation")[0]?.type;
let reloadScrollPosition = null;
try {
  if (navigationType === "reload" && !lateralNavigationMedia.matches) {
    const storedScrollPosition = sessionStorage.getItem(scrollPositionStorageKey);
    if (storedScrollPosition !== null) {
      const parsedScrollPosition = Number(storedScrollPosition);
      if (Number.isFinite(parsedScrollPosition)) {
        reloadScrollPosition = Math.max(0, parsedScrollPosition);
      }
      sessionStorage.removeItem(scrollPositionStorageKey);
    }
  }
} catch {
  // Keep hash navigation available when session storage is unavailable.
}

window.addEventListener("pagehide", () => {
  try {
    sessionStorage.setItem(scrollPositionStorageKey, String(window.scrollY));
  } catch {
    // Scroll restoration falls back to the URL hash when storage is unavailable.
  }
});

let lenis = null;
let nativeScrollEnabled = false;
let scrollFrame = null;
let navigationRequestToken = 0;
let navigationTargetSection = null;
let navigationDestination = null;
let navigationCompletionTimer = null;

const clearNavigationIntermediateSections = () => {
  document.querySelectorAll(".is-navigation-intermediate").forEach((section) => {
    section.classList.remove("is-navigation-intermediate");
  });
};

const markNavigationIntermediateSections = (targetSection) => {
  clearNavigationIntermediateSections();
  if (!targetSection) return;

  const sourceIndex = chapterSections.findIndex((section) => {
    const rect = section.getBoundingClientRect();
    const center = window.innerHeight / 2;
    return rect.top <= center && rect.bottom >= center;
  });
  const targetIndex = chapterSections.indexOf(targetSection);
  if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return;

  const firstIntermediate = Math.min(sourceIndex, targetIndex) + 1;
  const lastIntermediate = Math.max(sourceIndex, targetIndex);
  chapterSections.slice(firstIntermediate, lastIntermediate).forEach((section) => {
    section.classList.add("is-navigation-intermediate");
  });
};

const setActiveChapter = (activeId) => {
  document.documentElement.classList.toggle("is-hero-active", activeId === "home");
  chapterNavItems.forEach((item) => {
    const isActive = item.dataset.chapter === activeId;
    item.classList.toggle("active", isActive);
    if (isActive) item.setAttribute("aria-current", "true");
    else item.removeAttribute("aria-current");
  });
};

const updateActiveChapter = () => {
  if (
    landingScrollPending || viewportResize ||
    layoutWidth !== window.innerWidth || layoutHeight !== window.innerHeight
  ) return;

  const viewportCenter = window.innerHeight / 2;
  const footerTarget = getFooterTarget();
  const targets = [...chapterSections, footerTarget].filter(Boolean);
  const activeTarget = targets.find((target) => {
    const rect = target.getBoundingClientRect();
    return rect.top <= viewportCenter && rect.bottom >= viewportCenter;
  });

  if (!activeTarget) return;

  const activeId = activeTarget === footerTarget ? "about" : activeTarget.id;
  const rect = activeTarget.getBoundingClientRect();
  if (rect.height > 0) {
    viewportAnchor = {
      id: activeId,
      inset: Math.max(0, rect.top),
      progress: Math.max(0, -rect.top) / rect.height
    };
  }

  setActiveChapter(activeId);

  if (
    !document.documentElement.classList.contains("is-navigation-scrolling") &&
    window.location.hash !== `#${activeId}`
  ) {
    history.replaceState(null, "", `#${activeId}`);
  }
};

const scrollToElement = (
  target,
  offset = 0,
  immediate = false,
  duration = null,
  onComplete = null
) => {
  if (!target) return;

  if (lenis) lenis.resize?.();
  const targetTop = Math.max(
    0,
    target.getBoundingClientRect().top + window.scrollY + offset
  );

  if (lenis) {
    const distance = Math.abs(targetTop - window.scrollY);
    const navigationDuration = duration ?? Math.min(
      0.7,
      Math.max(0.25, distance / 1800)
    );
    lenis.scrollTo(targetTop, {
      immediate,
      ...(immediate ? {} : { duration: navigationDuration }),
      ...(onComplete ? { onComplete } : {})
    });
    return;
  }

  if (onComplete) {
    let completed = false;
    const complete = () => {
      if (completed) return;
      completed = true;
      window.removeEventListener("scrollend", complete);
      onComplete();
    };
    window.addEventListener("scrollend", complete, { once: true });
    window.setTimeout(complete, 1000);
  }

  window.scrollTo({
    top: targetTop,
    behavior: immediate || dampedScrollMedia.matches ? "auto" : "smooth"
  });
};

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (!entry.isIntersecting) return;
    entry.target.classList.add("visible");
    revealObserver.unobserve(entry.target);
  });
}, {
  threshold: 0.14,
  rootMargin: "0px 0px -40px 0px"
});

document.querySelectorAll(".reveal").forEach((element) => {
  if (!element.closest(".expertise, .projects-section, .approach-section")) {
    revealObserver.observe(element);
  }
});

const carouselItems = [
  {
    url: "graph-abstr/ga-01.png",
    title: "MD Simulations of Human Sigma-1 Receptor Trimer Uncover Cholesterol-Dependent Stabilization and Ligand-Specific Dynamics",
    doi: "https://doi.org/10.1021/acs.jcim.6c01322"
  },
  {
    url: "graph-abstr/ga-02.png",
    title: "A Reinforcement Learning-Guided Genetic Algorithm Integrating Medicinal Chemistry-Inspired Molecular Transformations",
    doi: "https://doi.org/10.1021/acs.jcim.6c00397"
  },
  {
    title: "AMALPHI: A Machine Learning Platform for Predicting Drug-Induced Phospholipidosis",
    doi: "https://doi.org/10.1021/acs.molpharmaceut.3c00964"
  },
  {
    url: "graph-abstr/ga-04.png",
    title: "Development of Second-Generation Phenoxyethylpiperidines as Potent Sigma-1 Receptor Agonists with Neuroprotective Potential for Alzheimer’s Disease",
    doi: "https://doi.org/10.1021/acs.jmedchem.5c03240"
  },
  {
    url: "graph-abstr/ga-05.png",
    title: "GENERA: A Combined Genetic/Deep-Learning Algorithm for Multiobjective Target-Oriented De Novo Design",
    doi: "https://doi.org/10.1021/acs.jcim.3c00963"
  },
  {
    title: "CATMoS: Collaborative Acute Toxicity Modeling Suite",
    doi: "https://doi.org/10.1289/EHP8495"
  },
  {
    title: "Structure-Based Prediction of hERG-Related Cardiotoxicity: A Benchmark Study",
    doi: "https://doi.org/10.1021/acs.jcim.1c00744"
  }
];

const FULL_WIDTH_PX = 120;
const COLLAPSED_WIDTH_PX = 35;
const GAP_PX = 4;
const MARGIN_PX = 2;
const SWIPE_THRESHOLD = 0.3;
const VELOCITY_THRESHOLD = 500;

const projectsRail = document.querySelector("[data-projects-rail]");
const projectsThumbnails = document.querySelector("[data-projects-thumbnails]");
const projectsPrev = document.querySelector("[data-projects-prev]");
const projectsNext = document.querySelector("[data-projects-next]");

let activeProjectsIndex = 0;
let pointerStartX = null;
let pointerStartTime = 0;
let springFrame = null;
let projectsDragging = false;
let dragOriginX = 0;
let ignoreProjectsScrollSync = false;
let ignoreProjectsScrollTimer = null;

const readTrackTranslateX = (track) => {
  const transform = getComputedStyle(track).transform;
  if (!transform || transform === "none") return 0;
  const matrix3dValues = transform.match(/matrix3d\(([^)]+)\)/);
  if (matrix3dValues) return Number(matrix3dValues[1].split(",")[12]);
  const matrixValues = transform.match(/matrix\(([^)]+)\)/);
  if (matrixValues) return Number(matrixValues[1].split(",")[4]);
  return 0;
};

const stopProjectsSpring = () => {
  if (springFrame === null) return;
  cancelAnimationFrame(springFrame);
  springFrame = null;
};

const fitProjectsThumbnails = () => {
  if (!projectsThumbnails) return;

  const track = projectsThumbnails.querySelector(".projects-thumbnail-track");
  const thumbnails = track?.querySelectorAll("[data-projects-thumbnail]");
  if (!track || !thumbnails?.length) return;

  const availableWidth = projectsThumbnails.clientWidth;
  const collapsedWidth = COLLAPSED_WIDTH_PX;
  const gap = Number.parseFloat(getComputedStyle(track).columnGap) || GAP_PX;
  const gapWidth = gap * (thumbnails.length - 1);
  const activeWidth = Math.min(FULL_WIDTH_PX, Math.max(96, availableWidth));

  track.style.setProperty("--projects-active-thumbnail-width", `${activeWidth}px`);
  track.style.width = `${collapsedWidth * (thumbnails.length - 1) + activeWidth + gapWidth}px`;
};

const createProjectImage = (item, index) => {
  if (!item.url) return null;

  const image = document.createElement("img");
  image.src = item.url;
  image.alt = "";
  image.loading = index === 0 ? "eager" : "lazy";
  image.decoding = "async";
  return image;
};

const createProjectsSlide = (item, index) => {
  const slide = document.createElement("article");
  slide.className = "projects-slide";
  slide.id = `projects-slide-${index}`;
  slide.dataset.projectsIndex = index;
  slide.setAttribute("role", "group");
  slide.setAttribute("aria-roledescription", "slide");
  slide.setAttribute("aria-label", `Slide ${index + 1} of ${carouselItems.length}: ${item.title}`);

  const cardLink = document.createElement("a");
  cardLink.className = "projects-slide-link";
  cardLink.href = item.doi;
  cardLink.target = "_blank";
  cardLink.rel = "noopener noreferrer";
  cardLink.setAttribute("aria-label", `Open publication: ${item.title}`);

  const bar = document.createElement("div");
  bar.className = "projects-slide-bar";
  bar.setAttribute("aria-hidden", "true");

  const title = document.createElement("a");
  title.className = "card-title projects-slide-title";
  title.href = item.doi;
  title.target = "_blank";
  title.rel = "noopener noreferrer";
  title.textContent = item.title;

  const imageFrame = document.createElement("div");
  imageFrame.className = "projects-slide-image";
  const image = createProjectImage(item, index);
  if (image) {
    image.className = "p-img";
    image.dataset.innerParallax = "true";
    image.alt = item.title;
    image.draggable = false;
    imageFrame.append(image);
  }

  slide.append(cardLink);
  slide.append(imageFrame);
  slide.append(bar);
  slide.append(title);

  return slide;
};

const updateProjectsState = (index = activeProjectsIndex, behavior = "smooth") => {
  if (!projectsRail || !carouselItems.length) return;

  activeProjectsIndex = Math.max(0, Math.min(index, carouselItems.length - 1));

  const track = projectsRail.querySelector(".projects-track");
  if (!track) return;

  if (springFrame !== null) {
    cancelAnimationFrame(springFrame);
    springFrame = null;
  }

  const resolvedBehavior = dampedScrollMedia.matches ? "none" : behavior;

  if (mobileLayoutMedia.matches) {
    track.style.transform = "none";
    track.querySelectorAll(".projects-slide").forEach((slide) => {
      slide.setAttribute("aria-hidden", "false");
    });
    const slide = track.querySelectorAll(".projects-slide")[activeProjectsIndex];
    if (slide) {
      const left = slide.offsetLeft - (projectsRail.clientWidth - slide.clientWidth) / 2;
      ignoreProjectsScrollSync = true;
      window.clearTimeout(ignoreProjectsScrollTimer);
      projectsRail.scrollTo({
        left: Math.max(0, left),
        behavior: resolvedBehavior === "none" ? "auto" : "smooth"
      });
      ignoreProjectsScrollTimer = window.setTimeout(() => {
        ignoreProjectsScrollSync = false;
      }, resolvedBehavior === "none" ? 60 : 450);
    }
  } else {
    clearProjectsImageTransforms();

    const slideWidth = track.querySelector(".projects-slide")?.getBoundingClientRect().width || projectsRail.clientWidth;
    const target = -activeProjectsIndex * slideWidth;

    if (resolvedBehavior === "none") {
      track.style.transform = `translate3d(${target}px, 0, 0)`;
    } else {
      const transform = getComputedStyle(track).transform;
      const matrix3dValues = transform !== "none" ? transform.match(/matrix3d\(([^)]+)\)/) : null;
      const matrixValues = transform !== "none" ? transform.match(/matrix\([^,]+,\s*[^,]+,\s*[^,]+,\s*[^,]+,\s*([^,]+),/) : null;
      let position = target;

      if (matrix3dValues) position = Number(matrix3dValues[1].split(",")[12]);
      else if (matrixValues) position = Number(matrixValues[1]);

      let velocity = 0;
      let previousTime = performance.now();

      const animateSpring = (time) => {
        if (projectsDragging) {
          springFrame = null;
          return;
        }

        const deltaTime = Math.min(0.032, (time - previousTime) / 1000);
        previousTime = time;
        velocity += ((target - position) * 300 - velocity * 30) * deltaTime;
        position += velocity * deltaTime;
        track.style.transform = `translate3d(${position}px, 0, 0)`;

        if (Math.abs(target - position) < 0.5 && Math.abs(velocity) < 0.5) {
          track.style.transform = `translate3d(${target}px, 0, 0)`;
          springFrame = null;
          return;
        }

        springFrame = requestAnimationFrame(animateSpring);
      };

      springFrame = requestAnimationFrame(animateSpring);
    }

    track.querySelectorAll(".projects-slide").forEach((slide, slideIndex) => {
      slide.setAttribute("aria-hidden", String(slideIndex !== activeProjectsIndex));
    });
  }

  if (projectsPrev) projectsPrev.disabled = activeProjectsIndex === 0;
  if (projectsNext) projectsNext.disabled = activeProjectsIndex === carouselItems.length - 1;

  projectsThumbnails?.querySelectorAll("[data-projects-thumbnail]").forEach((thumbnail, thumbnailIndex) => {
    const isActive = thumbnailIndex === activeProjectsIndex;
    thumbnail.classList.toggle("is-active", isActive);
    thumbnail.setAttribute("aria-selected", String(isActive));
    thumbnail.tabIndex = isActive ? 0 : -1;
  });

  fitProjectsThumbnails();

  if (projectsThumbnails) {
    let scrollPosition = 0;

    for (let i = 0; i < activeProjectsIndex; i += 1) {
      scrollPosition += COLLAPSED_WIDTH_PX + GAP_PX;
    }

    scrollPosition += MARGIN_PX;

    const activeThumbnailWidth = Number.parseFloat(
      projectsThumbnails.querySelector(".projects-thumbnail-track")?.style.getPropertyValue("--projects-active-thumbnail-width")
    ) || FULL_WIDTH_PX;
    const centerOffset = projectsThumbnails.offsetWidth / 2 - activeThumbnailWidth / 2;

    projectsThumbnails.scrollTo({
      left: scrollPosition - centerOffset,
      behavior: resolvedBehavior === "none" ? "auto" : "smooth"
    });
  }
};

const renderProjects = () => {
  if (!projectsRail) return;

  const track = document.createElement("div");
  track.className = "projects-track";

  carouselItems.forEach((item, index) => {
    track.append(createProjectsSlide(item, index));
  });

  projectsRail.replaceChildren(track);

  if (projectsThumbnails) {
    projectsThumbnails.replaceChildren();

    const thumbnailTrack = document.createElement("div");
    thumbnailTrack.className = "projects-thumbnail-track";

    carouselItems.forEach((item, index) => {
      const thumbnail = document.createElement("button");
      thumbnail.type = "button";
      thumbnail.className = "projects-thumbnail";
      thumbnail.dataset.projectsThumbnail = index;
      thumbnail.setAttribute("aria-label", `Show slide ${index + 1}: ${item.title}`);
      thumbnail.setAttribute("aria-controls", `projects-slide-${index}`);
      thumbnail.setAttribute("aria-selected", "false");
      thumbnail.setAttribute("role", "tab");
      thumbnail.tabIndex = index === 0 ? 0 : -1;

      thumbnail.addEventListener("click", () => updateProjectsState(index));

      thumbnail.addEventListener("keydown", (event) => {
        let nextIndex = null;

        if (event.key === "ArrowLeft") nextIndex = Math.max(0, index - 1);
        if (event.key === "ArrowRight") nextIndex = Math.min(carouselItems.length - 1, index + 1);
        if (event.key === "Home") nextIndex = 0;
        if (event.key === "End") nextIndex = carouselItems.length - 1;

        if (nextIndex === null) return;

        event.preventDefault();
        updateProjectsState(nextIndex);
        projectsThumbnails.querySelector(`[data-projects-thumbnail="${nextIndex}"]`)?.focus();
      });

      const image = createProjectImage(item, index);
      if (image) {
        image.addEventListener("load", () => image.classList.add("is-loaded"));
        thumbnail.append(image);
      }
      thumbnailTrack.append(thumbnail);
    });

    projectsThumbnails.append(thumbnailTrack);
  }

  updateProjectsState(0, "none");
};

const moveProjects = (direction) => updateProjectsState(activeProjectsIndex + direction);

const clearProjectsImageTransforms = () => {
  projectsRail?.querySelectorAll(".p-img").forEach((image) => {
    image.style.removeProperty("transform");
  });
};

const syncProjectsIndexFromScroll = () => {
  if (!projectsRail || !mobileLayoutMedia.matches || ignoreProjectsScrollSync || projectsDragging) return;

  const slides = [...projectsRail.querySelectorAll(".projects-slide")];
  if (!slides.length) return;

  const railBounds = projectsRail.getBoundingClientRect();
  const railCenter = railBounds.left + railBounds.width / 2;
  let closest = 0;
  let best = Infinity;

  slides.forEach((slide, index) => {
    const rect = slide.getBoundingClientRect();
    const distance = Math.abs(rect.left + rect.width / 2 - railCenter);
    if (distance < best) {
      best = distance;
      closest = index;
    }
  });

  if (closest === activeProjectsIndex) return;
  activeProjectsIndex = closest;
  if (projectsPrev) projectsPrev.disabled = activeProjectsIndex === 0;
  if (projectsNext) projectsNext.disabled = activeProjectsIndex === carouselItems.length - 1;
  projectsThumbnails?.querySelectorAll("[data-projects-thumbnail]").forEach((thumbnail, thumbnailIndex) => {
    const isActive = thumbnailIndex === activeProjectsIndex;
    thumbnail.classList.toggle("is-active", isActive);
    thumbnail.setAttribute("aria-selected", String(isActive));
    thumbnail.tabIndex = isActive ? 0 : -1;
  });
};

projectsPrev?.addEventListener("click", () => moveProjects(-1));
projectsNext?.addEventListener("click", () => moveProjects(1));

projectsRail?.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    moveProjects(-1);
  }

  if (event.key === "ArrowRight") {
    event.preventDefault();
    moveProjects(1);
  }
});

projectsRail?.addEventListener("pointerdown", (event) => {
  if (mobileLayoutMedia.matches || event.target.closest(".projects-slide-title")) return;

  const track = projectsRail.querySelector(".projects-track");
  if (!track) return;

  projectsDragging = true;
  stopProjectsSpring();
  pointerStartX = event.clientX;
  pointerStartTime = performance.now();
  dragOriginX = readTrackTranslateX(track);
  try { projectsRail.setPointerCapture(event.pointerId); } catch { /* pointer already released */ }
  track.style.transition = "none";
});

projectsRail?.addEventListener("pointermove", (event) => {
  if (mobileLayoutMedia.matches) return;

  if (!projectsDragging || pointerStartX === null) return;

  const track = projectsRail.querySelector(".projects-track");
  if (!track) return;

  const distance = event.clientX - pointerStartX;
  track.style.transform = `translate3d(${dragOriginX + distance}px, 0, 0)`;
});

projectsRail?.addEventListener("pointerup", (event) => {
  if (mobileLayoutMedia.matches) return;

  if (!projectsDragging || pointerStartX === null) return;

  projectsDragging = false;
  const distance = event.clientX - pointerStartX;
  const elapsed = Math.max(1, performance.now() - pointerStartTime);
  pointerStartX = null;

  if (
    Math.abs(distance / elapsed) * 1000 > VELOCITY_THRESHOLD ||
    Math.abs(distance) > projectsRail.clientWidth * SWIPE_THRESHOLD
  ) {
    moveProjects(distance < 0 ? 1 : -1);
  } else {
    updateProjectsState(activeProjectsIndex);
  }

  try { projectsRail.releasePointerCapture(event.pointerId); } catch { /* capture already released */ }
});

projectsRail?.addEventListener("pointercancel", () => {
  if (mobileLayoutMedia.matches) return;

  projectsDragging = false;
  pointerStartX = null;
  updateProjectsState(activeProjectsIndex);
});

projectsRail?.addEventListener("scroll", () => {
  syncProjectsIndexFromScroll();
}, { passive: true });

const clearSectionTitleReveal = (element) => {
  element.style.removeProperty("opacity");
  element.style.removeProperty("transform");
  element.style.removeProperty("color");
};

const clampProgress = (value) => Math.max(0, Math.min(1, value));

const remapProgress = (value, start, end) => clampProgress((value - start) / (end - start));

const getSectionProgress = (
  section,
  start = sectionRevealDefaults.titleStart,
  end = sectionRevealDefaults.titleEnd
) => {
  const rect = section.getBoundingClientRect();
  const headerHeight = header?.offsetHeight || 0;
  const revealTravel = Math.max(1, window.innerHeight - headerHeight);
  const entryProgress = (window.innerHeight - rect.top) / revealTravel;
  const exitProgress = (rect.bottom - headerHeight) / revealTravel;
  const rawProgress = clampProgress(Math.min(entryProgress, exitProgress));

  return remapProgress(rawProgress, start, end);
};

const getRevealOpacity = (progress) => {
  const revealProgress = clampProgress(progress);
  return revealProgress ** 2.6;
};

const applySectionTitleReveal = (element, progress) => {
  if (!element) return getRevealOpacity(progress);

  const revealOpacity = getRevealOpacity(progress);
  element.style.opacity = String(revealOpacity);
  element.style.transform = "none";
  element.style.color = "var(--fgColor-default)";
  return revealOpacity;
};

let expertiseHoverScrollTimer = null;

window.addEventListener("scroll", () => {
  document.documentElement.classList.add("is-page-scrolling");
  window.clearTimeout(expertiseHoverScrollTimer);
  expertiseHoverScrollTimer = window.setTimeout(() => {
    document.documentElement.classList.remove("is-page-scrolling");
  }, 150);
}, { passive: true });

const updateScrollLinkedReveals = () => {
  if (dampedScrollMedia.matches || mobileLayoutMedia.matches) {
    document.querySelectorAll(".section-intro").forEach(clearSectionTitleReveal);
    sectionRevealRecords.forEach((record) => {
      record.content.style.opacity = "1";
      record.content.style.transform = "none";
      record.content.querySelectorAll(".section-reveal-item").forEach((item) => {
        item.style.opacity = "1";
        item.style.transform = "none";
      });
    });
    return;
  }

  const renderTimeline = (section, title) => {
    if (!section) return;

    const progress = getSectionProgress(section);
    const opacity = getRevealOpacity(progress);
    applySectionTitleReveal(title, progress);
    const record = sectionRevealRecords.get(section);
    if (!record) return;
    record.content.style.opacity = String(opacity);
    record.content.style.transform = "none";
    record.content.querySelectorAll(".section-reveal-item").forEach((item) => {
      item.style.opacity = "1";
      item.style.transform = "none";
    });
  };

  const sections = new Set([
    ...[...document.querySelectorAll(".section-intro")].map((title) => title.closest(".section")),
    ...sectionRevealRecords.keys()
  ]);
  sections.forEach((section) => {
    renderTimeline(section, section.querySelector(".section-intro"));
  });

};

let mobileHeaderScrollAnchor = 0;

const updateMobileHeader = () => {
  if (!header) return;
  if (isPinchZoomed()) return;

  const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  const scrollY = Math.max(0, Math.min(window.scrollY, maxScroll));

  if (header.classList.contains("is-menu-open")) {
    mobileHeaderScrollAnchor = scrollY;
    header.classList.remove("is-scroll-hidden");
    return;
  }

  const footerIsActive = document.querySelector('[data-chapter="about"].active');
  if (!topNavigationMedia.matches || scrollY <= 0 || footerIsActive) {
    mobileHeaderScrollAnchor = scrollY;
    header.classList.remove("is-scroll-hidden");
    return;
  }

  const change = scrollY - mobileHeaderScrollAnchor;
  if (Math.abs(change) < 12) return;

  header.classList.toggle("is-scroll-hidden", change > 0);
  mobileHeaderScrollAnchor = scrollY;
};

const renderScrollEffects = () => {
  scrollFrame = null;

  const placeholderTop = footerPlaceholder?.getBoundingClientRect().top ?? window.innerHeight;
  const revealTop = Math.max(0, Math.min(window.innerHeight, placeholderTop));

  footer?.style.setProperty(
    "--footer-revealTop",
    `${revealTop}px`
  );

  updateMobileHeader();
  updateScrollLinkedReveals();
  updateActiveChapter();
};

function scheduleScrollEffects() {
  if (scrollFrame !== null) return;

  scrollFrame = requestAnimationFrame(renderScrollEffects);
}

if (document.fonts) {
  Promise.all([
    document.fonts.ready,
    document.fonts.load('600 100px "Manrope"'),
    document.fonts.load('400 100px "Inter"'),
    document.fonts.load('800 1rem "Outfit"', "KYPSELE LABS PREDICT DISCOVER DESIGN")
  ]).then(showPage, showPage);
} else {
  showPage();
}

function showPage() {
  document.documentElement.classList.remove("fonts-pending");
}

const enableNativeScroll = () => {
  if (nativeScrollEnabled) return;

  window.addEventListener("scroll", scheduleScrollEffects, { passive: true });
  nativeScrollEnabled = true;
};

const disableNativeScroll = () => {
  if (!nativeScrollEnabled) return;

  window.removeEventListener("scroll", scheduleScrollEffects);
  nativeScrollEnabled = false;
};

const setupDampedScroll = () => {
  if (dampedScrollMedia.matches || mobileLayoutMedia.matches || typeof Lenis !== "function") {
    if (lenis) {
      lenis.destroy();
      lenis = null;
    }

    enableNativeScroll();
    scheduleScrollEffects();
    return;
  }

  if (!lenis) {
    disableNativeScroll();

    lenis = new Lenis({
      autoRaf: true,
      lerp: 0.075,
      smoothWheel: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1,
      syncTouch: false
    });

    if (document.documentElement.classList.contains("is-contact-open")) lenis.stop();
    lenis.on("scroll", scheduleScrollEffects);
  } else {
    disableNativeScroll();
  }

  scheduleScrollEffects();
};

const resolveHashTarget = (href) => {
  if (href === "#about") return getFooterTarget();
  try { return document.getElementById(decodeURIComponent(href.slice(1))); }
  catch { return null; }
};

const cancelScrollRestoration = () => {
  landingScrollPending = false;
  if (!viewportResize) return;
  viewportResize.anchor = null;
  viewportResize.destination = null;
};

const navigateToHash = (href, immediate = false, updateHistory = false) => {
  if (!href || href === "#") return;
  immediate ||= dampedScrollMedia.matches;

  const target = resolveHashTarget(href);
  if (!target) return;
  cancelScrollRestoration();

  const activeId = href === "#about"
    ? "about"
    : href.slice(1);

  const targetSection = target.closest(".section");
  setActiveChapter(activeId);

  if (navigationCompletionTimer !== null) {
    window.clearTimeout(navigationCompletionTimer);
    navigationCompletionTimer = null;
  }
  const navigationToken = ++navigationRequestToken;
  const navigationComplete = () => {
    if (navigationToken !== navigationRequestToken) return;
    if (navigationCompletionTimer !== null) {
      window.clearTimeout(navigationCompletionTimer);
      navigationCompletionTimer = null;
    }
    document.documentElement.classList.remove("is-navigation-scrolling");
    clearNavigationIntermediateSections();
    navigationTargetSection = null;
    navigationDestination = null;
    scheduleScrollEffects();
  };

  navigationTargetSection = targetSection && sectionRevealRecords.has(targetSection)
    ? targetSection
    : null;
  navigationDestination = immediate ? null : href;
  if (viewportResize) viewportResize.destination = href;
  markNavigationIntermediateSections(targetSection);

  if (!immediate) {
    document.documentElement.classList.add("is-navigation-scrolling");
    navigationCompletionTimer = window.setTimeout(navigationComplete, 2200);
  } else {
    document.documentElement.classList.remove("is-navigation-scrolling");
    clearNavigationIntermediateSections();
    navigationTargetSection = null;
  }

  scrollToElement(
    target,
    0,
    immediate,
    null,
    immediate ? null : navigationComplete
  );

  scheduleScrollEffects();

  if (updateHistory && window.location.hash !== href) {
    history.pushState(null, "", href);
  }
};

const setMobileChapterMenuOpen = (open) => {
  if (!header || !navMenuToggle) return;

  header.classList.toggle("is-menu-open", open);
  navMenuToggle.setAttribute("aria-expanded", String(open));
  if (open) header.classList.remove("is-scroll-hidden");
};

navMenuToggle?.addEventListener("click", () => {
  setMobileChapterMenuOpen(navMenuToggle.getAttribute("aria-expanded") !== "true");
});

headerChapters?.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", () => setMobileChapterMenuOpen(false));
});

document.addEventListener("pointerdown", (event) => {
  if (
    smallMobileNavigationMedia.matches &&
    header?.classList.contains("is-menu-open") &&
    !header.contains(event.target)
  ) {
    setMobileChapterMenuOpen(false);
  }
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && header?.classList.contains("is-menu-open")) {
    setMobileChapterMenuOpen(false);
    navMenuToggle?.focus();
  }
});

smallMobileNavigationMedia.addEventListener?.("change", (event) => {
  if (!event.matches) setMobileChapterMenuOpen(false);
});

document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    const href = link.getAttribute("href");

    if (
      !href ||
      href === "#" ||
      !resolveHashTarget(href)
    ) return;

    event.preventDefault();
    navigateToHash(href, false, true);
  });
});

window.addEventListener("popstate", () => {
  requestAnimationFrame(() => {
    navigateToHash(
      window.location.hash || "#home",
      true,
      false
    );
  });
});

const scrollImmediately = (top) => {
  if (lenis) lenis.scrollTo(top, { immediate: true });
  else window.scrollTo({ top, behavior: "instant" });
};

const restoreLandingScroll = () => {
  if (!landingScrollPending || landingScrollScheduled) return;
  landingScrollScheduled = true;

  const restore = () => {
    if (!landingScrollPending) return;
    landingScrollPending = false;
    if (reloadScrollPosition !== null) {
      lenis?.resize();
      scrollImmediately(reloadScrollPosition);
      scheduleScrollEffects();
      return;
    }
    if (initialLocationHash !== "#home" || window.scrollY <= 1) {
      navigateToHash(initialLocationHash, true);
    }
    scheduleScrollEffects();
  };

  if (lateralNavigationMedia.matches) {
    const afterLayout = () => requestAnimationFrame(() => requestAnimationFrame(restore));
    if (document.fonts?.ready) document.fonts.ready.then(afterLayout, afterLayout);
    else afterLayout();
  } else {
    restore();
  }
};

const handleMotionPreferenceChange = () => {
  setupDampedScroll();
  updateProjectsState(activeProjectsIndex, "none");
};

dampedScrollMedia.addEventListener?.(
  "change",
  handleMotionPreferenceChange
);

const updateViewportLayout = () => {
  setupDampedScroll();
  syncHeaderHeight();
  lenis?.resize();

  if (usesTopNavigation !== topNavigationMedia.matches) {
    usesTopNavigation = topNavigationMedia.matches;
    header?.classList.remove("is-scroll-hidden");
  }
};

const keepViewportPosition = ({ destination, anchor }) => {
  const href = destination || (anchor && `#${anchor.id}`);
  const target = href && resolveHashTarget(href);
  if (!target) return;

  const rect = target.getBoundingClientRect();
  const viewportCenter = window.innerHeight / 2;
  const depth = destination ? 0 : Math.min(anchor.progress * rect.height, Math.max(0, rect.height - viewportCenter));
  const inset = destination ? 0 : Math.min(anchor.inset, Math.max(0, viewportCenter - 1));
  scrollImmediately(Math.max(0, window.scrollY + rect.top + depth - inset));
};

const finishViewportResize = (resize) => {
  if (viewportResize !== resize) return;
  viewportResize = null;
  layoutWidth = window.innerWidth;
  layoutHeight = window.innerHeight;
  updateProjectsState(activeProjectsIndex, "none");

  if (resize.destination) navigateToHash(resize.destination, true);
  else keepViewportPosition(resize);

  mobileHeaderScrollAnchor = window.scrollY;
  scheduleScrollEffects();
};

window.addEventListener("resize", () => {
  if (isPinchZoomed()) {
    window.clearTimeout(viewportResize?.timer);
    viewportResize = null;
    return;
  }

  if (mobileLayoutMedia.matches && window.innerWidth === layoutWidth) {
    window.clearTimeout(viewportResize?.timer);
    viewportResize = null;
    updateViewportLayout();
    layoutWidth = window.innerWidth;
    layoutHeight = window.innerHeight;
    mobileHeaderScrollAnchor = window.scrollY;
    scheduleScrollEffects();
    return;
  }

  // Keep the position from before the resize until the layout settles.
  const previous = viewportResize;
  const editingFooter = document.activeElement?.matches(".footer-contact-form input, .footer-contact-form textarea");
  const position = editingFooter ? null : previous || { anchor: viewportAnchor, destination: navigationDestination };
  window.clearTimeout(previous?.timer);
  const resize = {
    anchor: position?.anchor,
    destination: position?.destination,
    timer: window.setTimeout(() => finishViewportResize(resize), 120)
  };
  viewportResize = resize;
  updateViewportLayout();
  keepViewportPosition(resize);
  mobileHeaderScrollAnchor = window.scrollY;
  scheduleScrollEffects();
}, { passive: true });

window.visualViewport?.addEventListener("resize", () => {
  if (isPinchZoomed()) return;

  layoutWidth = window.innerWidth;
  layoutHeight = window.innerHeight;
  updateViewportLayout();
  mobileHeaderScrollAnchor = window.scrollY;
  scheduleScrollEffects();
}, { passive: true });

window.addEventListener("pageshow", (event) => {
  if (!event.persisted) restoreLandingScroll();
  lenis?.resize();
  scheduleScrollEffects();
});

const cancelNavigationScroll = () => {
  if (!document.documentElement.classList.contains("is-navigation-scrolling")) return;
  ++navigationRequestToken;
  window.clearTimeout(navigationCompletionTimer);
  navigationCompletionTimer = null;
  navigationTargetSection = null;
  navigationDestination = null;
  clearNavigationIntermediateSections();
  document.documentElement.classList.remove("is-navigation-scrolling");
  lenis?.scrollTo(window.scrollY, { immediate: true });
  scheduleScrollEffects();
};

window.addEventListener("wheel", (event) => {
  if (contactOverlay && !contactOverlay.hidden) {
    const insidePanel = event.target instanceof Element && event.target.closest(".contact-panel");
    if (!insidePanel) event.preventDefault();
    return;
  }
  cancelScrollRestoration();
  cancelNavigationScroll();
}, { passive: false, capture: true });
window.addEventListener("touchstart", () => {
  cancelScrollRestoration();
  cancelNavigationScroll();
}, { passive: true });
window.addEventListener("keydown", (event) => {
  const contactOpen = contactOverlay && !contactOverlay.hidden;
  const navigationKeys = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];
  if (contactOpen) {
    const inField = event.target instanceof Element &&
      event.target.closest("input, textarea, select, [contenteditable=\"true\"]");
    const inControl = event.target instanceof Element &&
      event.target.closest("button, a, summary");
    if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"].includes(event.key)) {
      event.preventDefault();
    } else if (event.key === " " && !inField && !inControl) {
      event.preventDefault();
    }
    return;
  }

  if (!navigationKeys.includes(event.key)) return;

  cancelScrollRestoration();
  cancelNavigationScroll();

  if (
    !desktopLayoutMedia.matches ||
    !["ArrowUp", "ArrowDown"].includes(event.key) ||
    event.target instanceof Element &&
    event.target.closest("input, textarea, select, [contenteditable=\"true\"]")
  ) return;

  const targets = [...chapterSections, footerPlaceholder].filter(Boolean);
  const viewportCenter = window.innerHeight / 2;
  const currentIndex = targets.findIndex((target) => {
    const rect = target.getBoundingClientRect();
    return rect.top <= viewportCenter && rect.bottom >= viewportCenter;
  });
  if (currentIndex < 0) return;

  const direction = event.key === "ArrowDown" ? 1 : -1;
  const target = targets[currentIndex + direction];
  if (!target) return;

  event.preventDefault();
  navigateToHash(target === footerPlaceholder ? "#about" : `#${target.id}`, true);
});

renderProjects();
setupDampedScroll();
restoreLandingScroll();
scheduleScrollEffects();

/* Prefer the dedicated Approach artwork when it has been added to pictures/. */
document.querySelectorAll("[data-impact-src]").forEach((img) => {
  const artwork = new Image();
  artwork.addEventListener("load", () => { img.src = artwork.src; }, { once: true });
  artwork.src = img.dataset.impactSrc;
});
