(function (global) {
  "use strict";

  var THEME_PRESETS = {
    theme1: {
      id: "theme1",
      label: "Blue / Orange (KD Captain)",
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
      logoUrl: "assets/logos/kd-captain-emblem.svg",
      logoLightUrl: "assets/logos/kd-captain-emblem-light.svg",
      faviconUrl: "assets/logos/favicon.svg",
      ogImageUrl: "assets/logos/og-image.svg",
      heroHomeUrl: "assets/logos/og-image.svg",
      heroPricingUrl: "assets/images/heroes/hero-pricing-ev.svg",
      heroFleetUrl: "assets/images/heroes/hero-fleet.svg",
      heroContactUrl: "assets/images/heroes/hero-contact.svg",
      heroAboutUrl: "assets/images/heroes/hero-about.svg",
      heroFaqUrl: "assets/images/heroes/hero-faq.svg"
    },
    theme2: {
      id: "theme2",
      label: "Yellow / Charcoal",
      primaryColor: "#26273C",
      secondaryColor: "#FCC233",
      buttonColor: "#FCC233",
      headerColor: "#FFFFFF",
      footerColor: "#1D1E2E",
      cardBackground: "#FAFAFB",
      textColor: "#7B7E99",
      mutedColor: "#A0A2B2",
      borderColor: "#7B7E9929",
      accentTint: "#FCC2331C",
      accentDark: "#F0B931",
      logoUrl: "assets/logos/kd-captain-emblem-theme2.svg",
      logoLightUrl: "assets/logos/kd-captain-emblem-light-theme2.svg",
      faviconUrl: "assets/logos/favicon-theme2.svg",
      ogImageUrl: "assets/logos/og-image-theme2.svg",
      heroHomeUrl: "assets/images/heroes/hero-home-theme2.svg",
      heroPricingUrl: "assets/images/heroes/hero-pricing-ev-theme2.svg",
      heroFleetUrl: "assets/images/heroes/hero-fleet-theme2.svg",
      heroContactUrl: "assets/images/heroes/hero-contact-theme2.svg",
      heroAboutUrl: "assets/images/heroes/hero-about-theme2.svg",
      heroFaqUrl: "assets/images/heroes/hero-faq-theme2.svg"
    }
  };

  function getThemePreset(themeId) {
    return THEME_PRESETS[themeId] || THEME_PRESETS.theme1;
  }

  function mergeThemeIntoSettings(settings) {
    var themeId = settings.activeTheme || "theme1";
    var preset = getThemePreset(themeId);
    return Object.assign({}, settings, preset, { activeTheme: themeId });
  }

  global.KDCaptainThemes = {
    PRESETS: THEME_PRESETS,
    getThemePreset: getThemePreset,
    mergeThemeIntoSettings: mergeThemeIntoSettings
  };
})(window);
