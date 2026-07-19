(function (global) {
  "use strict";

  var isAdminPage = document.body.classList.contains("admin-page");
  var loaderEl = null;
  var pageReady = false;
  var pendingInitial = 0;

  function getLoader() {
    if (!loaderEl) loaderEl = document.getElementById("site-loader");
    return loaderEl;
  }

  function showPageLoader(message) {
    if (isAdminPage) return;
    var el = getLoader();
    if (!el) return;
    var text = el.querySelector(".site-loader__text");
    if (text && message) text.textContent = message;
    el.classList.add("is-visible");
    el.classList.remove("is-hidden");
    el.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-loading");
  }

  function hidePageLoader() {
    var el = getLoader();
    if (!el) return;
    el.classList.remove("is-visible");
    el.classList.add("is-hidden");
    el.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-loading");
    document.body.classList.add("is-loaded");
  }

  function maybeHidePageLoader() {
    if (isAdminPage) {
      hidePageLoader();
      return;
    }
    if (pageReady && pendingInitial <= 0) {
      window.setTimeout(hidePageLoader, 120);
    }
  }

  function trackInitial(promise) {
    if (isAdminPage) return Promise.resolve(promise);
    pendingInitial += 1;
    showPageLoader("Loading…");
    return Promise.resolve(promise).finally(function () {
      pendingInitial -= 1;
      maybeHidePageLoader();
    });
  }

  function trackSection(container, promise) {
    if (!container) return Promise.resolve(promise);
    container.classList.add("is-section-loading");
    container.setAttribute("aria-busy", "true");
    return Promise.resolve(promise).finally(function () {
      container.classList.remove("is-section-loading");
      container.removeAttribute("aria-busy");
    });
  }

  function trackButton(button, promise, loadingText) {
    if (!button) return Promise.resolve(promise);
    var original = button.textContent;
    button.disabled = true;
    button.classList.add("btn--loading");
    if (loadingText) button.textContent = loadingText;
    return Promise.resolve(promise).finally(function () {
      button.disabled = false;
      button.classList.remove("btn--loading");
      button.textContent = original;
    });
  }

  function track(promise, message, options) {
    options = options || {};
    if (options.section) return trackSection(options.section, promise);
    if (options.button) return trackButton(options.button, promise, message);
    if (options.fullPage) return trackInitial(promise);
    if (isAdminPage) return Promise.resolve(promise);
    return trackInitial(promise);
  }

  function markPageReady() {
    pageReady = true;
    if (isAdminPage) hidePageLoader();
    else maybeHidePageLoader();
  }

  if (!isAdminPage) {
    showPageLoader("Loading…");
  } else {
    hidePageLoader();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", markPageReady);
  } else {
    markPageReady();
  }

  global.KDCaptainLoader = {
    show: showPageLoader,
    hide: hidePageLoader,
    track: track,
    trackInitial: trackInitial,
    trackSection: trackSection,
    trackButton: trackButton,
    markPageReady: markPageReady
  };
})(window);
