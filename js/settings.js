(function () {
  "use strict";

  var cachedSettings = null;
  var STORAGE_KEY = "kdcaptain-settings-v1";
  var lastAppliedSettings = null;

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
    var raw = settings || {};
    var merged = Object.assign({}, getDefaults(), raw);
    if (raw.activeTheme === undefined || raw.activeTheme === null || String(raw.activeTheme).trim() === "") {
      delete merged.activeTheme;
    }
    var s = mergeTheme(merged);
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

  function readStoredSettings() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.settings) return null;
      return {
        settings: normalizeSettings(parsed.settings),
        source: parsed.source || "cache",
        at: parsed.at || 0
      };
    } catch (e) {
      return null;
    }
  }

  function persistSettings(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        at: Date.now(),
        settings: data.settings,
        source: data.source || "live"
      }));
    } catch (e) { /* ignore quota */ }
  }

  function fetchSettingsFromNetwork() {
    return fetch("/api/settings?t=" + Date.now(), { cache: "no-store" })
      .then(function (res) { return res.json(); })
      .then(function (data) {
        var settings = normalizeSettings(data.settings || {});
        cachedSettings = { settings: settings, source: data.source || "default" };
        persistSettings(cachedSettings);
        logSettings("loaded", cachedSettings);
        return cachedSettings;
      })
      .catch(function (err) {
        logSettings("fallback", err.message);
        cachedSettings = { settings: normalizeSettings(getDefaults()), source: "default" };
        return cachedSettings;
      });
  }

  function fetchSettings() {
    if (cachedSettings) return Promise.resolve(cachedSettings);

    var stored = readStoredSettings();
    if (stored && stored.settings) {
      cachedSettings = { settings: stored.settings, source: stored.source || "cache" };
      fetchSettingsFromNetwork().then(function (fresh) {
        if (!fresh || !fresh.settings) return;
        cachedSettings = fresh;
        applySettings(fresh);
      });
      return Promise.resolve(cachedSettings);
    }

    var loader = window.KDCaptainLoader;
    var request = fetchSettingsFromNetwork();
    return loader && loader.trackInitial ? loader.trackInitial(request) : request;
  }

  function resolveAssetUrl(url, settings) {
    settings = settings || lastAppliedSettings;
    if (!url) return url;
    if (window.KDCaptainThemes && window.KDCaptainThemes.resolveThemedAssetUrl) {
      return window.KDCaptainThemes.resolveThemedAssetUrl(url, settings ? settings.activeTheme : "theme1");
    }
    return url;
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

    document.querySelectorAll("[data-theme-illustration]").forEach(function (img) {
      var kind = img.getAttribute("data-theme-illustration");
      if (kind === "og" && settings.ogImageUrl) img.src = settings.ogImageUrl;
      else if (kind === "home" && settings.heroHomeUrl) img.src = settings.heroHomeUrl;
    });

    document.querySelectorAll('img[src*="assets/logos/og-image"]').forEach(function (img) {
      if (img.hasAttribute("data-theme-hero") || img.hasAttribute("data-theme-illustration")) return;
      img.src = settings.ogImageUrl || settings.heroHomeUrl || img.src;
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

  function applyFleetImages(settings) {
    settings = settings || lastAppliedSettings;
    if (!settings) return;

    document.querySelectorAll(".fleet-card__image img").forEach(function (img) {
      img.src = resolveAssetUrl(img.getAttribute("src"), settings);
    });

    document.querySelectorAll("[data-theme-scooter]").forEach(function (el) {
      var img = el.tagName === "IMG" ? el : el.querySelector("img");
      if (!img) return;
      var base = el.getAttribute("data-theme-scooter");
      var preset = window.KDCaptainThemes ? window.KDCaptainThemes.getThemePreset(settings.activeTheme || "theme1") : null;
      var map = (preset && preset.scooterImages) || {};
      var file = base.indexOf(".svg") !== -1 ? base : "scooter-" + base + ".svg";
      if (map[file]) img.src = map[file];
    });

    document.querySelectorAll('img[src*="assets/images/scooter-"]').forEach(function (img) {
      if (img.closest("[data-theme-scooter]")) return;
      img.src = resolveAssetUrl(img.getAttribute("src"), settings);
    });
  }

  function escapeHtml(text) {
    return String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function socialIconSrc(label) {
    var key = String(label || "").toLowerCase();
    if (key === "facebook") return "assets/icons/social-facebook.svg";
    if (key === "instagram") return "assets/icons/social-instagram.svg";
    if (key === "youtube") return "assets/icons/social-youtube.svg";
    if (key === "whatsapp") return "assets/icons/social-whatsapp.svg";
    return "assets/icons/icon-arrow-right.svg";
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
    var twitterImage = document.querySelector('meta[name="twitter:image"]');
    if (twitterImage) twitterImage.setAttribute("content", settings.siteUrl + "/" + String(settings.ogImageUrl || "").replace(/^\//, ""));

    document.title = document.title.replace(/KD Captain[^|]*/i, settings.companyName + " ");
    applyThemeAssets(settings);
    applyThemeIcons(settings);
    applyThemeDecorations(settings);
    applyFleetImages(settings);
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
        '<li><a href="https://wa.me/' + String(settings.whatsapp).replace(/\D/g, "") + '" target="_blank" rel="noopener"><span class="theme-icon theme-icon--whatsapp" aria-hidden="true"></span>WhatsApp</a></li>' +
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
        { url: settings.youtube || settings.socialYoutube, label: "YouTube" },
        { url: settings.whatsapp ? "https://wa.me/" + String(settings.whatsapp).replace(/\D/g, "") : "", label: "WhatsApp" }
      ].filter(function (s) { return s.url; });

      socialContainer.innerHTML = socialLinks.map(function (s) {
        return (
          '<a href="' + escapeHtml(s.url) + '" target="_blank" rel="noopener" aria-label="' + escapeHtml(s.label) + '">' +
            '<img src="' + socialIconSrc(s.label) + '" alt="" width="18" height="18" class="site-footer__social-icon-img" aria-hidden="true">' +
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

  function applyAdminTheme(settings) {
    if (!document.body.classList.contains("admin-page")) return;
    var root = document.documentElement;
    root.style.setProperty("--admin-sidebar-bg", settings.footerColor || settings.primaryColor);
    root.style.setProperty("--admin-sidebar-accent", settings.secondaryColor || settings.buttonColor);
  }

  function applySettings(data) {
    var settings = normalizeSettings(data.settings || data);
    lastAppliedSettings = settings;
    applyTheme(settings);
    applyAdminTheme(settings);
    applyBranding(settings);
    applyContact(settings);
    try {
      window.dispatchEvent(new CustomEvent("kdcaptain:settings", { detail: { settings: settings } }));
    } catch (e) { /* ignore */ }
  }

  function initSettings() {
    var stored = readStoredSettings();
    if (stored && stored.settings) {
      applySettings(stored);
    }

    fetchSettings().then(function (data) {
      applySettings(data);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initSettings);
  } else {
    initSettings();
  }

  function persistSettingsPublic(data) {
    persistSettings(data);
    cachedSettings = { settings: data.settings, source: data.source || "live" };
  }

  window.KDCaptainSettings = {
    fetchSettings: fetchSettings,
    applySettings: applySettings,
    applyFleetImages: applyFleetImages,
    resolveAssetUrl: resolveAssetUrl,
    getDefaults: getDefaults,
    normalizeSettings: normalizeSettings,
    persistSettings: persistSettingsPublic,
    getLastSettings: function () { return lastAppliedSettings; },
    clearCache: function () {
      cachedSettings = null;
      try { localStorage.removeItem(STORAGE_KEY); } catch (e) { /* ignore */ }
    }
  };
})();
