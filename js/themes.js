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
      heroFaqUrl: "assets/images/heroes/hero-faq.svg",
      featureIcons: {
        "feature-zero-fee.svg": "assets/icons/feature-zero-fee.svg",
        "feature-booking.svg": "assets/icons/feature-booking.svg",
        "feature-locations.svg": "assets/icons/feature-locations.svg",
        "feature-fleet.svg": "assets/icons/feature-fleet.svg",
        "icon-arrow-right.svg": "assets/icons/icon-arrow-right.svg",
        "icon-stars.svg": "assets/icons/icon-stars.svg"
      }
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
      heroFaqUrl: "assets/images/heroes/hero-faq-theme2.svg",
      featureIcons: {
        "feature-zero-fee.svg": "assets/icons/feature-zero-fee-theme2.svg",
        "feature-booking.svg": "assets/icons/feature-booking-theme2.svg",
        "feature-locations.svg": "assets/icons/feature-locations-theme2.svg",
        "feature-fleet.svg": "assets/icons/feature-fleet-theme2.svg",
        "icon-arrow-right.svg": "assets/icons/icon-arrow-right-theme2.svg",
        "icon-stars.svg": "assets/icons/icon-stars-theme2.svg"
      }
    }
  };

  var CONTENT_KEYS = [
    "companyName", "tagline", "footerText", "footerCopyright",
    "phone1", "phone1Display", "phone2", "phone2Display", "phone3", "phone3Display",
    "whatsapp", "email", "address", "facebook", "instagram", "youtube",
    "socialFacebook", "socialInstagram", "socialYoutube", "socialTwitter", "socialLinkedin",
    "siteUrl", "activeTheme"
  ];

  function getThemePreset(themeId) {
    return THEME_PRESETS[themeId] || THEME_PRESETS.theme1;
  }

  function mergeThemeIntoSettings(settings) {
    var base = settings || {};
    var themeId = base.activeTheme === "theme2" ? "theme2" : "theme1";
    var preset = getThemePreset(themeId);
    var merged = Object.assign({}, preset, { activeTheme: themeId });
    CONTENT_KEYS.forEach(function (key) {
      if (base[key] !== undefined && base[key] !== null && String(base[key]).trim() !== "") {
        merged[key] = base[key];
      }
    });
    return merged;
  }

  global.KDCaptainThemes = {
    PRESETS: THEME_PRESETS,
    CONTENT_KEYS: CONTENT_KEYS,
    getThemePreset: getThemePreset,
    mergeThemeIntoSettings: mergeThemeIntoSettings
  };
})(window);
