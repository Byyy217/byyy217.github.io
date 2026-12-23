/* --------------------------------------------------------------------------
   MAK Ngo Nam (Samuel) — personal academic website
   Small, dependency-free interactions: navigation, scroll state, reveals,
   copy-email, and the current year.
   -------------------------------------------------------------------------- */
(() => {
  "use strict";

  const header = document.querySelector("[data-header]");
  const nav = document.getElementById("primary-navigation");
  const navToggle = document.querySelector(".nav-toggle");
  const navLinks = Array.from(document.querySelectorAll(".site-nav__link"));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ----------------------------- Mobile navigation ----------------------------- */
  const navIsOpen = () => Boolean(nav && nav.classList.contains("is-open"));

  const setNav = (open, restoreFocus = false) => {
    if (!nav || !navToggle) return;
    nav.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    header?.classList.toggle("is-menu-open", open);

    if (!open && restoreFocus) {
      navToggle.focus({ preventScroll: true });
    }
  };

  if (nav && navToggle) {
    navToggle.addEventListener("click", () => {
      setNav(navToggle.getAttribute("aria-expanded") !== "true");
    });

    navLinks.forEach((link) => {
      link.addEventListener("click", () => {
        if (navIsOpen()) {
          setNav(false);
          link.blur();
        }
      });
    });

    document.addEventListener("click", (event) => {
      if (!navIsOpen()) return;
      const target = event.target;
      if (target instanceof Element && !nav.contains(target) && !navToggle.contains(target)) {
        setNav(false);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && navIsOpen()) {
        setNav(false, true);
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 980 && navIsOpen()) {
        setNav(false);
      }
    });
  }

  /* ----------------------------- Scroll state & nav highlight ----------------------------- */
  const sections = ["top", "about", "academics", "research", "honours", "experience", "contact"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  const setCurrentLink = (id) => {
    navLinks.forEach((link) => {
      if (link.getAttribute("href") === `#${id}`) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  };

  let scrollQueued = false;

  const updateScrollState = () => {
    const y = window.scrollY || window.pageYOffset || 0;

    header?.classList.toggle("is-scrolled", y > 12);

    if (!sections.length) return;

    const readingLine = y + window.innerHeight * 0.32;
    let current = sections[0].id;

    for (const section of sections) {
      const top = section.getBoundingClientRect().top + y;
      if (top <= readingLine) current = section.id;
    }

    if (window.innerHeight + y >= document.documentElement.scrollHeight - 4) {
      current = sections[sections.length - 1].id;
    }

    setCurrentLink(current);
  };

  const queueScrollState = () => {
    if (scrollQueued) return;
    scrollQueued = true;
    window.requestAnimationFrame(() => {
      scrollQueued = false;
      updateScrollState();
    });
  };

  window.addEventListener("scroll", queueScrollState, { passive: true });
  window.addEventListener("resize", queueScrollState);
  updateScrollState();

  /* ----------------------------- Reveal on scroll -----------------------------
     Only applied when JavaScript is running; content stays visible without it. */
  const revealEls = Array.from(document.querySelectorAll(".reveal"));

  if (revealEls.length) {
    if ("IntersectionObserver" in window && !reduceMotion.matches) {
      revealEls.forEach((el) => el.classList.add("is-pending"));

      const revealObserver = new IntersectionObserver(
        (entries, observer) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.remove("is-pending");
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          });
        },
        { threshold: 0.08, rootMargin: "0px 0px -5% 0px" }
      );

      revealEls.forEach((el) => revealObserver.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add("is-visible"));
    }
  }

  /* ----------------------------- Copy email address ----------------------------- */
  const fallbackCopy = (text) => {
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.style.position = "fixed";
    field.style.top = "-1000px";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();
    const copied = document.execCommand("copy");
    field.remove();
    if (!copied) throw new Error("Copy command failed");
  };

  const copyButton = document.querySelector("[data-copy-email]");

  if (copyButton) {
    const label = copyButton.querySelector("[data-copy-label]");
    let resetTimer;

    const finishCopy = (success) => {
      copyButton.classList.toggle("is-copied", success);
      copyButton.setAttribute("aria-label", success ? "Email address copied" : "Could not copy email address");
      if (label) label.textContent = success ? "Copied" : "Copy failed";

      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        copyButton.classList.remove("is-copied");
        copyButton.setAttribute("aria-label", "Copy email address");
        if (label) label.textContent = "Copy email";
      }, 2600);
    };

    copyButton.addEventListener("click", async () => {
      const value = copyButton.getAttribute("data-copy-email") || "";

      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(value);
        } else {
          fallbackCopy(value);
        }
        finishCopy(true);
      } catch (error) {
        try {
          fallbackCopy(value);
          finishCopy(true);
        } catch (fallbackError) {
          finishCopy(false);
        }
      }
    });
  }

  /* ----------------------------- A+ highlights ticker ----------------------------- */
  const aplusBand = document.querySelector("[data-aplus-band]");
  const aplusToggle = aplusBand?.querySelector("[data-aplus-toggle]");

  if (aplusBand && aplusToggle) {
    const aplusToggleLabel = aplusToggle.querySelector("[data-aplus-toggle-label]");

    aplusToggle.addEventListener("click", () => {
      const willPause = aplusToggle.getAttribute("aria-pressed") !== "true";
      aplusToggle.setAttribute("aria-pressed", String(willPause));
      aplusBand.classList.toggle("is-paused", willPause);
      if (aplusToggleLabel) aplusToggleLabel.textContent = willPause ? "Play" : "Pause";
    });
  }

  /* ----------------------------- Footer year ----------------------------- */
  document.querySelectorAll("[data-year]").forEach((el) => {
    el.textContent = String(new Date().getFullYear());
  });
})();
