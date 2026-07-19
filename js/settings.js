(function () {
  "use strict";

  var cachedSettings = null;

  var HERO_ATTR_MAP = {
    home: "heroHomeUrl",
    pricing: "heroPricingUrl",
    fleet: "heroFleetUrl",
    contact: "heroContactUrl",
    about: "heroAboutUrl",
    faq: "heroFaqUrl"
  };

  function logSettings(event, detail) {
    if (typeof console !== "undefined" && console.log) {
      console.log("[KDCaptainSettings]", event, detail !== undefined ? detail : "");
    }
  }

  function getDefaults() {
    var cfg = window.KDCaptainConfig || {};
    return {
      companyName: cfg.brand || "KD Captain",
      tagline: cfg.tagline || "Kolkata EV Rentals",
      logoUrl: "assets/logos/kd-captain-emblem.svg",
      logoLightUrl: "assets/logos/kd-captain-emblem-light.svg",
      faviconUrl: "assets/logos/favicon.svg",
      ogImageUrl: "assets/logos/og-image.svg",
      primaryColor: "#0A2A66",
      secondaryColor: "#FF5A0A",
      buttonColor: "#FF5A0A",
      headerColor: "#FFFFFF",
      footerColor: "#0A2A66",
      cardBackground: "#FAFAFB",
      textColor: "#5A6478",
      mutedColor: "#8B95A8",
      borderColor: "#0A2A6620",
      accentTint: "#FF5A0A1A",
      accentDark: "#E04E08",
      footerCopyright: "KD Captain — Kolkata EV Rentals. All rights reserved.",
      footerText: "KD Captain — Kolkata EV Rentals. All rights reserved.",
      phone1: cfg.phone || "+917980108587",
      phone1Display: cfg.phoneDisplay || "+91 79801 08587",
      phone2: "+917980110273",
      phone2Display: "+91 79801 10273",
      phone3: "+9179702413569",
      phone3Display: "+91 97024 13569",
      whatsapp: "917980108587",
      email: cfg.email || "business@omgananayaka.in",
      address: "Kolkata, West Bengal, India",
      facebook: "",
      instagram: "",
      youtube: "",
      socialFacebook: "",
      socialInstagram: "",
      socialYoutube: "",
      socialTwitter: "",
      socialLinkedin: "",
      activeTheme: "theme1",
      siteUrl: cfg.siteUrl || "https://kdcaptain.in"
    };
  }

  function mergeTheme(settings) {
    if (window.KDCaptainThemes && window.KDCaptainThemes.mergeThemeIntoSettings) {
      return window.KDCaptainThemes.mergeThemeIntoSettings(settings);
    }
    return settings;
  }

  function normalizeSettings(settings) {
    var s = mergeTheme(Object.assign({}, getDefaults(), settings || {}));
    s.facebook = s.facebook || s.socialFacebook || "";
    s.instagram = s.instagram || s.socialInstagram || "";
    s.youtube = s.youtube || s.socialYoutube || "";
    s.footerText = s.footerText || s.footerCopyright || "";
    s.socialFacebook = s.facebook;
    s.socialInstagram = s.instagram;
    s.socialYoutube = s.youtube;
    s.footerCopyright = s.footerText;
    return s;
  }

  function fetchSettings() {
    if (cachedSettings) return Promise.resolve(cachedSettings);
    var request = fetch("/api/settings?t=" + Date.now(), { cache: "no-store" })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        var settings = normalizeSettings(data.settings || {});
        cachedSettings = { settings: settings, source: data.source || "default" };
        logSettings("loaded", cachedSettings);
        return cachedSettings;
      })
      .catch(function (err) {
        logSettings("fallback", err.message);
        cachedSettings = { settings: normalizeSettings(getDefaults()), source: "default" };
        return cachedSettings;
      });
    var loader = window.KDCaptainLoader;
    return loader && loader.trackInitial ? loader.trackInitial(request) : request;
  }

  function applyTheme(settings) {
    var root = document.documentElement;
    root.setAttribute("data-theme", settings.activeTheme || "theme1");
    root.style.setProperty("--color-secondary", settings.primaryColor);
    root.style.setProperty("--color-accent", settings.secondaryColor);
    root.style.setProperty("--color-button", settings.buttonColor);
    root.style.setProperty("--color-header", settings.headerColor);
    root.style.setProperty("--color-footer", settings.footerColor);
    root.style.setProperty("--color-primary", settings.cardBackground);
    root.style.setProperty("--color-card-bg", settings.cardBackground);
    root.style.setProperty("--color-text", settings.textColor || "#5A6478");
    root.style.setProperty("--color-muted", settings.mutedColor || "#8B95A8");
    root.style.setProperty("--color-accent-dark", settings.accentDark || settings.secondaryColor);
    root.style.setProperty("--icon-primary", settings.primaryColor);
    root.style.setProperty("--icon-accent", settings.secondaryColor);
    root.style.setProperty("--color-accent-tint", settings.accentTint || hexWithAlpha(settings.secondaryColor, 0.1));
    root.style.setProperty("--color-border", settings.borderColor || hexWithAlpha(settings.primaryColor, 0.12));

    var header = document.querySelector(".site-header");
    if (header) header.style.backgroundColor = settings.headerColor;
    var footer = document.querySelector(".site-footer");
    if (footer) footer.style.backgroundColor = settings.footerColor;

    var themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) themeMeta.setAttribute("content", settings.secondaryColor);
  }

  function applyThemeAssets(settings) {
    document.querySelectorAll("[data-theme-hero]").forEach(function (img) {
      var slot = img.getAttribute("data-theme-hero");
      var key = HERO_ATTR_MAP[slot];
      if (key && settings[key]) {
        img.src = settings[key];
        img.removeAttribute("hidden");
      }
    });
  }

  function applyThemeIcons(settings) {
    var preset = window.KDCaptainThemes ? window.KDCaptainThemes.getThemePreset(settings.activeTheme || "theme1") : null;
    var iconMap = (preset && preset.featureIcons) || {};
    document.querySelectorAll("[data-theme-icon]").forEach(function (img) {
      var iconKey = img.getAttribute("data-theme-icon");
      if (iconKey && iconMap[iconKey]) img.src = iconMap[iconKey];
    });
    document.querySelectorAll('img[src*="assets/icons/"]').forEach(function (img) {
      var file = img.getAttribute("src").split("/").pop();
      if (file && iconMap[file]) img.src = iconMap[file];
    });
  }

  function escapeHtml(text) {
    return String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function socialIconClass(label) {
    var key = String(label || "").toLowerCase();
    if (key === "facebook") return "site-footer__social-icon--facebook";
    if (key === "instagram") return "site-footer__social-icon--instagram";
    if (key === "youtube") return "site-footer__social-icon--youtube";
    return "site-footer__social-icon--link";
  }

  function applyThemeDecorations(settings) {
    document.querySelectorAll(".page-hero__ring circle, .hero__deco circle").forEach(function (node) {
      var stroke = node.getAttribute("stroke");
      if (stroke && (stroke.toUpperCase() === "#FF5A0A" || stroke.toUpperCase() === "#FCC233")) {
        node.setAttribute("stroke", settings.secondaryColor);
      }
      if (stroke && (stroke.toUpperCase() === "#0A2A66" || stroke.toUpperCase() === "#26273C")) {
        node.setAttribute("stroke", settings.primaryColor);
      }
    });
  }

  function hexWithAlpha(hex, alpha) {
    var value = String(hex || "").trim().replace("#", "");
    if (value.length === 3) {
      value = value.split("").map(function (c) { return c + c; }).join("");
    }
    if (value.length !== 6) return "rgba(255, 90, 10, " + alpha + ")";
    var r = parseInt(value.slice(0, 2), 16);
    var g = parseInt(value.slice(2, 4), 16);
    var b = parseInt(value.slice(4, 6), 16);
    return "rgba(" + r + ", " + g + ", " + b + ", " + alpha + ")";
  }

  function applyBranding(settings) {
    document.querySelectorAll(".site-logo__emblem").forEach(function (img) {
      var isFooter = img.closest(".site-logo--footer, .site-footer__logo");
      var isAdminSidebar = img.closest(".admin-sidebar");
      img.src = isFooter || isAdminSidebar
        ? (settings.logoLightUrl || "assets/logos/kd-captain-emblem-light.svg")
        : (settings.logoUrl || "assets/logos/kd-captain-emblem.svg");
      img.alt = settings.companyName + " emblem";
    });

    document.querySelectorAll(".site-logo__tagline").forEach(function (el) {
      if (settings.tagline) el.textContent = settings.tagline;
    });

    document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]').forEach(function (link) {
      link.href = settings.faviconUrl || "assets/logos/favicon.svg";
    });

    var ogImage = document.querySelector('meta[property="og:image"]');
    if (ogImage) ogImage.setAttribute("content", settings.siteUrl + "/" + String(settings.ogImageUrl || "").replace(/^\//, ""));

    document.title = document.title.replace(/KD Captain[^|]*/i, settings.companyName + " ");
    applyThemeAssets(settings);
    applyThemeIcons(settings);
    applyThemeDecorations(settings);
  }

  function applyContact(settings) {
    var phones = [
      { tel: settings.phone1, display: settings.phone1Display },
      { tel: settings.phone2, display: settings.phone2Display },
      { tel: settings.phone3, display: settings.phone3Display }
    ].filter(function (p) { return p.tel && p.display; });

    var supportList = document.querySelector(".site-footer__support-list");
    if (supportList) {
      supportList.innerHTML = phones.map(function (p) {
        return '<li><a href="tel:' + p.tel + '"><span class="theme-icon theme-icon--phone" aria-hidden="true"></span>' + p.display + "</a></li>";
      }).join("") +
        '<li><a href="https://wa.me/' + String(settings.whatsapp).replace(/\D/g, "") + '" target="_blank" rel="noopener"><span class="theme-icon theme-icon--phone" aria-hidden="true"></span>WhatsApp</a></li>' +
        '<li><a href="mailto:' + settings.email + '"><span class="theme-icon theme-icon--email" aria-hidden="true"></span>' + settings.email + "</a></li>";
    }

    var phoneCard = document.querySelector("[data-site-phone-card]");
    if (phoneCard && phones.length) {
      phoneCard.href = "tel:" + phones[0].tel;
      var phoneValue = phoneCard.querySelector(".contact-action-card__value");
      if (phoneValue) {
        phoneValue.innerHTML = phones.map(function (p) { return p.display; }).join("<br>");
      }
    }

    var whatsappCard = document.querySelector("[data-site-whatsapp-card]");
    if (whatsappCard && settings.whatsapp) {
      whatsappCard.href = "https://wa.me/" + String(settings.whatsapp).replace(/\D/g, "");
    }

    var emailCard = document.querySelector("[data-site-email-card]");
    if (emailCard && settings.email) {
      emailCard.href = "mailto:" + settings.email;
      var emailValue = emailCard.querySelector(".contact-action-card__value");
      if (emailValue) emailValue.textContent = settings.email;
    }

    var addressEl = document.querySelector("[data-site-address]");
    if (addressEl && settings.address) {
      addressEl.textContent = settings.address;
    }

    var socialContainer = document.querySelector(".site-footer__social");
    if (socialContainer) {
      var socialLinks = [
        { url: settings.facebook || settings.socialFacebook, label: "Facebook" },
        { url: settings.instagram || settings.socialInstagram, label: "Instagram" },
        { url: settings.youtube || settings.socialYoutube, label: "YouTube" }
      ].filter(function (s) { return s.url; });

      socialContainer.innerHTML = socialLinks.map(function (s) {
        return (
          '<a href="' + escapeHtml(s.url) + '" target="_blank" rel="noopener" aria-label="' + escapeHtml(s.label) + '">' +
            '<span class="site-footer__social-icon ' + socialIconClass(s.label) + '" aria-hidden="true"></span>' +
            '<span class="visually-hidden">' + escapeHtml(s.label) + "</span>" +
          "</a>"
        );
      }).join("");
      socialContainer.hidden = !socialLinks.length;
    }

    var fab = document.querySelector(".fab--whatsapp, a.fab[href*='wa.me']");
    if (!fab) fab = document.querySelector(".fab");
    if (fab && settings.whatsapp) {
      fab.href = "https://wa.me/" + String(settings.whatsapp).replace(/\D/g, "");
      fab.classList.add("fab--whatsapp");
    }

    var copyright = document.querySelector(".js-site-copyright");
    if (copyright) {
      copyright.textContent = settings.footerText || settings.footerCopyright;
    }

    document.querySelectorAll("[data-site-phone]").forEach(function (el, i) {
      if (phones[i]) {
        el.href = "tel:" + phones[i].tel;
        el.textContent = phones[i].display;
      }
    });

    document.querySelectorAll("[data-site-email]").forEach(function (el) {
      el.href = "mailto:" + settings.email;
      el.textContent = settings.email;
    });

    document.querySelectorAll("[data-site-company]").forEach(function (el) {
      el.textContent = settings.companyName;
    });

    document.querySelectorAll('script[type="application/ld+json"]').forEach(function (script) {
      try {
        var json = JSON.parse(script.textContent);
        json.name = settings.companyName;
        json.email = settings.email;
        json.telephone = settings.phone1Display;
        if (json.address) json.address.addressLocality = settings.address.split(",")[0] || "Kolkata";
        script.textContent = JSON.stringify(json);
      } catch (e) { /* ignore */ }
    });
  }

  function applySettings(data) {
    var settings = normalizeSettings(data.settings || data);
    applyTheme(settings);
    applyBranding(settings);
    applyContact(settings);
  }

  function initSettings() {
    fetchSettings().then(function (data) {
      applySettings(data);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initSettings);
  } else {
    initSettings();
  }

  window.KDCaptainSettings = {
    fetchSettings: fetchSettings,
    applySettings: applySettings,
    getDefaults: getDefaults,
    normalizeSettings: normalizeSettings,
    clearCache: function () { cachedSettings = null; }
  };
})();
