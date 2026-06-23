(function () {
  "use strict";

  var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ── Mobile navigation ── */
  var navToggle = document.querySelector(".nav-toggle");
  var siteNav = document.querySelector(".site-nav");
  var navOverlay = document.querySelector(".nav-overlay");
  var navLinks = document.querySelectorAll(".site-nav__link");

  function closeNav() {
    if (navToggle) navToggle.classList.remove("is-open");
    if (siteNav) siteNav.classList.remove("is-open");
    if (navOverlay) navOverlay.classList.remove("is-visible");
    document.body.style.overflow = "";
    if (navToggle) navToggle.setAttribute("aria-expanded", "false");
  }

  if (navToggle) {
    navToggle.addEventListener("click", function () {
      var isOpen = navToggle.classList.toggle("is-open");
      if (siteNav) siteNav.classList.toggle("is-open", isOpen);
      if (navOverlay) navOverlay.classList.toggle("is-visible", isOpen);
      document.body.style.overflow = isOpen ? "hidden" : "";
      navToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });
  }

  if (navOverlay) navOverlay.addEventListener("click", closeNav);
  navLinks.forEach(function (link) {
    link.addEventListener("click", closeNav);
  });

  /* ── Active nav link (multi-page) ── */
  var currentPage = window.location.pathname.split("/").pop() || "index.html";
  if (currentPage === "") currentPage = "index.html";

  navLinks.forEach(function (link) {
    var href = link.getAttribute("href") || "";
    var linkPage = href.split("#")[0].split("/").pop();
    if (!linkPage || linkPage === "") linkPage = "index.html";
    link.classList.toggle("is-active", linkPage === currentPage);
  });

  /* ── BikeKit motion system ── */
  function triggerMotion(el) {
    if (el.classList.contains("is-animated")) return;
    var animation = el.getAttribute("data-animation") || "fadeInUp";
    el.classList.add("is-animated", animation);
    el.addEventListener(
      "animationend",
      function () {
        el.style.willChange = "auto";
      },
      { once: true }
    );
  }

  function initMotion() {
    var motionItems = document.querySelectorAll(".motion-item");

    if (prefersReducedMotion) {
      motionItems.forEach(function (el) {
        el.classList.add("is-animated");
        el.style.opacity = "1";
      });
      return;
    }

    var loadItems = document.querySelectorAll(".motion-item[data-animate-on-load]");
    loadItems.forEach(function (el) {
      triggerMotion(el);
    });

    var scrollItems = document.querySelectorAll(".motion-item:not([data-animate-on-load])");
    if (!scrollItems.length) return;

    var motionObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            triggerMotion(entry.target);
            motionObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -60px 0px" }
    );

    scrollItems.forEach(function (el) {
      motionObserver.observe(el);
    });
  }

  /* ── Counter animation (Elementor 2000ms pattern) ── */
  function animateCounter(el) {
    var to = parseInt(el.getAttribute("data-to"), 10);
    var duration = parseInt(el.getAttribute("data-duration") || "2000", 10);
    var start = performance.now();

    function tick(now) {
      var progress = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.floor(to * eased).toLocaleString("en-IN");
      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        el.textContent = to.toLocaleString("en-IN");
      }
    }

    requestAnimationFrame(tick);
  }

  function initCounters() {
    var counters = document.querySelectorAll("[data-counter]");
    if (!counters.length) return;

    if (prefersReducedMotion) {
      counters.forEach(function (el) {
        el.textContent = parseInt(el.getAttribute("data-to"), 10).toLocaleString("en-IN");
      });
      return;
    }

    var counterObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            counterObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.4 }
    );

    counters.forEach(function (el) {
      counterObserver.observe(el);
    });
  }

  /* ── FAQ accordion ── */
  document.querySelectorAll(".faq-item__question").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var item = btn.closest(".faq-item");
      var isOpen = item.classList.contains("is-open");

      document.querySelectorAll(".faq-item.is-open").forEach(function (open) {
        open.classList.remove("is-open");
        open.querySelector(".faq-item__question").setAttribute("aria-expanded", "false");
      });

      if (!isOpen) {
        item.classList.add("is-open");
        btn.setAttribute("aria-expanded", "true");
      }
    });
  });

  /* ── Sticky header shadow ── */
  var header = document.querySelector(".site-header");
  window.addEventListener(
    "scroll",
    function () {
      if (header) header.classList.toggle("is-scrolled", window.scrollY > 20);
    },
    { passive: true }
  );

  /* ── Forms ── */
  function setFormStatus(form, message) {
    var status = form.querySelector(".form-status");
    if (!status) return;
    status.textContent = message;
  }

  var bookingForm = document.querySelector(".booking-bar__form");
  if (bookingForm) {
    bookingForm.addEventListener("submit", function (e) {
      e.preventDefault();
      setFormStatus(bookingForm, "Booking request received. Our hub team will confirm your scooty shortly.");
    });
  }

  var contactForm = document.querySelector(".contact-form");
  if (contactForm) {
    contactForm.addEventListener("submit", function (e) {
      e.preventDefault();
      setFormStatus(contactForm, "Thank you. VoltRide will get back to you within 24 hours.");
      contactForm.reset();
    });
  }

  var newsletterForm = document.querySelector(".site-footer__newsletter");
  if (newsletterForm) {
    newsletterForm.addEventListener("submit", function (e) {
      e.preventDefault();
      setFormStatus(newsletterForm, "Subscribed. Ride updates are coming your way.");
      newsletterForm.reset();
    });
  }

  var today = new Date().toISOString().split("T")[0];
  document.querySelectorAll('input[type="date"]').forEach(function (input) {
    input.setAttribute("min", today);
  });

  /* ── Floating CTA entrance ── */
  function initFab() {
    var fab = document.querySelector(".fab");
    if (!fab) return;
    document.body.classList.add("has-fab");
    if (prefersReducedMotion) {
      fab.classList.add("is-visible");
      fab.style.opacity = "1";
      return;
    }
    window.setTimeout(function () {
      fab.classList.add("is-visible");
    }, 800);
  }

  /* ── Lazy-load below-fold images ── */
  document.querySelectorAll('img[loading="lazy"]').forEach(function (img) {
    img.setAttribute("decoding", "async");
  });

  /* ── Dynamic copyright year ── */
  var year = new Date().getFullYear();
  document.querySelectorAll(".js-current-year").forEach(function (el) {
    el.textContent = year;
  });

  initMotion();
  initCounters();
  initFab();
})();
