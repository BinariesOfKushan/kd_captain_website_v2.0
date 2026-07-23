(function () {
  "use strict";

  var STORAGE_KEY = "kdcaptain-settings-v1";

  var PRESETS = {
    theme1: {
      activeTheme: "theme1",
      primaryColor: "#0A2A66",
      secondaryColor: "#FF5A0A",
      buttonColor: "#FF5A0A",
      headerColor: "#FFFFFF",
      footerColor: "#0A2A66",
      cardBackground: "#FAFAFB",
      textColor: "#5A6478",
      mutedColor: "#8B95A8",
      accentDark: "#E04E08",
      accentTint: "#FF5A0A1A",
      borderColor: "#0A2A6620",
      logoUrl: "assets/logos/kd-captain-emblem.svg",
      logoLightUrl: "assets/logos/kd-captain-emblem-light.svg",
      faviconUrl: "assets/logos/favicon.svg",
      heroHomeUrl: "assets/images/heroes/hero-home.svg",
      heroPricingUrl: "assets/images/heroes/hero-pricing-ev.svg",
      heroFleetUrl: "assets/images/heroes/hero-fleet.svg",
      heroContactUrl: "assets/images/heroes/hero-contact.svg",
      heroAboutUrl: "assets/images/heroes/hero-about.svg",
      heroFaqUrl: "assets/images/heroes/hero-faq.svg"
    },
    theme2: {
      activeTheme: "theme2",
      primaryColor: "#26273C",
      secondaryColor: "#FCC233",
      buttonColor: "#FCC233",
      headerColor: "#FFFFFF",
      footerColor: "#1D1E2E",
      cardBackground: "#FAFAFB",
      textColor: "#7B7E99",
      mutedColor: "#A0A2B2",
      accentDark: "#F0B931",
      accentTint: "#FCC2331C",
      borderColor: "#7B7E9929",
      logoUrl: "assets/logos/kd-captain-emblem-theme2.svg",
      logoLightUrl: "assets/logos/kd-captain-emblem-light-theme2.svg",
      faviconUrl: "assets/logos/favicon-theme2.svg",
      heroHomeUrl: "assets/images/heroes/hero-home-theme2.svg",
      heroPricingUrl: "assets/images/heroes/hero-pricing-ev-theme2.svg",
      heroFleetUrl: "assets/images/heroes/hero-fleet-theme2.svg",
      heroContactUrl: "assets/images/heroes/hero-contact-theme2.svg",
      heroAboutUrl: "assets/images/heroes/hero-about-theme2.svg",
      heroFaqUrl: "assets/images/heroes/hero-faq-theme2.svg"
    }
  };

  var HERO_ATTR_MAP = {
    home: "heroHomeUrl",
    pricing: "heroPricingUrl",
    fleet: "heroFleetUrl",
    contact: "heroContactUrl",
    about: "heroAboutUrl",
    faq: "heroFaqUrl"
  };

  function normalizeHex(value) {
    return String(value || "").trim().toUpperCase();
  }

  function detectThemeId(raw) {
    raw = raw || {};
    if (raw.activeTheme === "theme2") return "theme2";
    if (raw.activeTheme === "theme1") return "theme1";
    var t2 = PRESETS.theme2;
    if (normalizeHex(raw.primaryColor) === normalizeHex(t2.primaryColor)) return "theme2";
    if (normalizeHex(raw.secondaryColor) === normalizeHex(t2.secondaryColor)) return "theme2";
    if (normalizeHex(raw.footerColor) === normalizeHex(t2.footerColor)) return "theme2";
    if (String(raw.logoUrl || "").indexOf("theme2") !== -1) return "theme2";
    if (String(raw.faviconUrl || "").indexOf("theme2") !== -1) return "theme2";
    return "theme1";
  }

  function resolveSettings(raw) {
    var themeId = detectThemeId(raw);
    return Object.assign({}, PRESETS[themeId], raw || {}, { activeTheme: themeId });
  }

  function applyBoot(settings) {
    var root = document.documentElement;
    root.setAttribute("data-theme", settings.activeTheme || "theme1");
    root.style.setProperty("--color-secondary", settings.primaryColor);
    root.style.setProperty("--color-accent", settings.secondaryColor);
    root.style.setProperty("--color-button", settings.buttonColor || settings.secondaryColor);
    root.style.setProperty("--color-header", settings.headerColor || "#FFFFFF");
    root.style.setProperty("--color-footer", settings.footerColor || settings.primaryColor);
    root.style.setProperty("--color-primary", settings.cardBackground || "#FAFAFB");
    root.style.setProperty("--color-card-bg", settings.cardBackground || "#FAFAFB");
    root.style.setProperty("--color-text", settings.textColor || "#5A6478");
    root.style.setProperty("--color-muted", settings.mutedColor || "#8B95A8");
    root.style.setProperty("--color-accent-dark", settings.accentDark || settings.secondaryColor);
    root.style.setProperty("--icon-primary", settings.primaryColor);
    root.style.setProperty("--icon-accent", settings.secondaryColor);
    root.style.setProperty("--color-accent-tint", settings.accentTint || settings.secondaryColor + "1A");
    root.style.setProperty("--color-border", settings.borderColor || settings.primaryColor + "20");

    var themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) themeMeta.setAttribute("content", settings.secondaryColor);

    var favicon = document.querySelector('link[rel="icon"]');
    if (favicon && settings.faviconUrl) favicon.href = settings.faviconUrl;

    document.querySelectorAll("[data-theme-logo]").forEach(function (img) {
      if (settings.logoUrl) img.src = settings.logoUrl;
    });

    document.querySelectorAll("[data-theme-hero]").forEach(function (img) {
      var slot = img.getAttribute("data-theme-hero");
      var key = HERO_ATTR_MAP[slot];
      if (key && settings[key]) img.src = settings[key];
    });
  }

  var bootSettings = null;

  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      var stored = parsed && parsed.settings ? parsed.settings : null;
      if (stored) bootSettings = resolveSettings(stored);
    }
  } catch (e) { /* ignore */ }

  if (bootSettings) {
    applyBoot(bootSettings);
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", function () {
        applyBoot(bootSettings);
      });
    }
  }
})();
