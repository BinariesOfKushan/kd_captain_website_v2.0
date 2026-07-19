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
  function setFormStatus(form, message, isError) {
    var status = form.querySelector(".form-status");
    if (!status) {
      status = document.createElement("p");
      status.className = "form-status" + (isError ? " form-status--error" : " form-status--success");
      status.setAttribute("role", "status");
      status.setAttribute("aria-live", "polite");
      form.appendChild(status);
    }
    status.className = "form-status" + (isError ? " form-status--error" : " form-status--success");
    status.textContent = message;
  }

  function getContactApiUrl() {
    var cfg = window.KDCaptainConfig || {};
    return cfg.contactApi || "/api/contact";
  }

  var bookingForm = document.querySelector(".booking-bar__form");
  if (bookingForm) {
    bookingForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var submitBtn = bookingForm.querySelector('button[type="submit"]');
      var cfg = window.KDCaptainConfig || {};
      var payload = {
        area: (bookingForm.querySelector('[name="area"]') || {}).value || "",
        pickupDate: (bookingForm.querySelector('[name="pickupDate"], [name="pickup"]') || {}).value || "",
        returnDate: (bookingForm.querySelector('[name="returnDate"], [name="return"]') || {}).value || "",
        name: (bookingForm.querySelector('[name="name"]') || {}).value || "",
        phone: (bookingForm.querySelector('[name="phone"]') || {}).value || ""
      };

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.dataset.originalText = submitBtn.textContent;
        submitBtn.textContent = "Submitting…";
      }
      setFormStatus(bookingForm, "Submitting your booking request…", false);

      var loader = window.KDCaptainLoader;
      var request = fetch(cfg.bookingApi || "/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          return res.text().then(function (text) {
            var data;
            try { data = JSON.parse(text); } catch (err) {
              throw new Error(res.status === 404 ? "Booking API not found. Run npm start for local testing." : "Invalid server response");
            }
            if (!res.ok || !data.success) throw new Error(data.error || "Could not submit booking");
            return data;
          });
        })
        .then(function (data) {
          setFormStatus(bookingForm, data.message || "Booking request received. KD Captain will confirm your scooty shortly.");
          bookingForm.reset();
          var today = new Date().toISOString().split("T")[0];
          bookingForm.querySelectorAll('input[type="date"]').forEach(function (input) {
            input.setAttribute("min", today);
          });
        })
        .catch(function (err) {
          setFormStatus(bookingForm, err.message || "Could not submit booking. Please call or WhatsApp us.", true);
        })
        .finally(function () {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = submitBtn.dataset.originalText || "Book Now";
          }
        });

      if (loader && loader.track) loader.track(request, "Submitting booking…");
    });
  }

  var contactForm = document.querySelector(".contact-form");
  if (contactForm) {
    var formStartedAt = Date.now();
    var clientId = localStorage.getItem("kdcaptain_client_id");
    if (!clientId) {
      clientId = "kc_" + Date.now() + "_" + Math.random().toString(36).slice(2, 10);
      localStorage.setItem("kdcaptain_client_id", clientId);
    }

    contactForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var submitBtn = contactForm.querySelector('button[type="submit"]');
      var honeypotEl = contactForm.querySelector('[name="_hp"], [name="_honeypot"]');
      var honeypot = honeypotEl ? honeypotEl.value : "";

      if (honeypot) {
        console.error("[KDCaptainContact] Error", { reason: "honeypot" });
        setFormStatus(contactForm, "Unable to submit enquiry.", true);
        return;
      }

      if (Date.now() - formStartedAt < 3000) {
        setFormStatus(contactForm, "Please wait a moment before submitting.", true);
        return;
      }

      var payload = {
        name: (contactForm.querySelector('[name="name"]') || {}).value || "",
        phone: (contactForm.querySelector('[name="phone"]') || {}).value || "",
        email: (contactForm.querySelector('[name="email"]') || {}).value || "",
        subject: (contactForm.querySelector('[name="subject"]') || {}).value || "General Enquiry",
        message: (contactForm.querySelector('[name="message"]') || {}).value || "",
        _honeypot: "",
        formStartedAt: formStartedAt,
        clientId: clientId
      };

      var payloadKey = payload.email + "|" + payload.phone + "|" + payload.message;
      var lastSubmit = sessionStorage.getItem("kdcaptain_last_submit");
      var lastSubmitAt = Number(sessionStorage.getItem("kdcaptain_last_submit_at") || 0);
      if (lastSubmit === payloadKey && Date.now() - lastSubmitAt < 60000) {
        setFormStatus(contactForm, "You already submitted this enquiry. Please wait before trying again.", true);
        return;
      }

      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.dataset.originalText = submitBtn.textContent;
        submitBtn.textContent = "Sending…";
      }
      setFormStatus(contactForm, "Sending your enquiry…", false);

      console.log("[KDCaptainContact] Request", { name: payload.name, email: payload.email, phone: payload.phone });

      fetch(getContactApiUrl(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          return res.text().then(function (text) {
            var data;
            try { data = JSON.parse(text); } catch (err) {
              throw new Error(res.status === 404 ? "Contact API not found. Run npm start for local testing." : "Invalid server response");
            }
            if (!res.ok || !data.success) throw new Error(data.error || "Could not send enquiry");
            return data;
          });
        })
        .then(function (data) {
          console.log("[KDCaptainContact] Success", { id: data.id });
          sessionStorage.setItem("kdcaptain_last_submit", payloadKey);
          sessionStorage.setItem("kdcaptain_last_submit_at", String(Date.now()));
          formStartedAt = Date.now();
          setFormStatus(contactForm, data.message || "Thank you! KD Captain will get back to you within 24 hours.");
          contactForm.reset();
        })
        .catch(function (err) {
          console.error("[KDCaptainContact] Error", err);
          setFormStatus(contactForm, err.message || "Could not send enquiry. Please call or WhatsApp us.", true);
        })
        .finally(function () {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = submitBtn.dataset.originalText || "Send Message";
          }
        });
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

  window.KDCaptainMotion = {
    refresh: function (root) {
      if (prefersReducedMotion || !root) return;
      root.querySelectorAll(".motion-item:not(.is-animated)").forEach(function (el) {
        triggerMotion(el);
      });
    }
  };
})();
