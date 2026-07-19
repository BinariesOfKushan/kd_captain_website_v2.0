(function (global) {
  "use strict";

  var loaderEl = null;
  var pending = 0;
  var pageReady = false;

  function getLoader() {
    if (!loaderEl) loaderEl = document.getElementById("site-loader");
    return loaderEl;
  }

  function show(message) {
    var el = getLoader();
    if (!el) return;
    var text = el.querySelector(".site-loader__text");
    if (text && message) text.textContent = message;
    el.classList.add("is-visible");
    el.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-loading");
  }

  function hide() {
    var el = getLoader();
    if (!el) return;
    el.classList.remove("is-visible");
    el.classList.add("is-hidden");
    el.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-loading");
    document.body.classList.add("is-loaded");
  }

  function maybeHide() {
    if (pageReady && pending <= 0) {
      window.setTimeout(hide, 120);
    }
  }

  function track(promise, message) {
    pending += 1;
    if (message) show(message);
    return Promise.resolve(promise)
      .finally(function () {
        pending -= 1;
        maybeHide();
      });
  }

  function markPageReady() {
    pageReady = true;
    maybeHide();
  }

  show("Loading…");

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", markPageReady);
  } else {
    markPageReady();
  }

  global.KDCaptainLoader = {
    show: show,
    hide: hide,
    track: track,
    markPageReady: markPageReady
  };
})(window);
