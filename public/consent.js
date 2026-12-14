/* Cookie consent + Google Tag Manager. One plain script, loaded on every page.
   GTM is NOT requested until the visitor presses Accept; Reject and "no choice
   yet" load nothing. The choice is kept in localStorage ("fm:consent") and can
   be changed from any "Cookie settings" link (data-cookie-settings).
   The banner is styled by the site stylesheet (.fm-consent). */
(function () {
  var GTM_ID = "GTM-NG8SVTD2";
  var KEY = "fm:consent";

  function read() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function write(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* non-fatal */ } }

  var loaded = false;
  function loadGtm() {
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtm.js?id=" + GTM_ID;
    document.head.appendChild(s);
  }

  var box = null;
  var opener = null;
  var watcher = null;

  /* Tells the stylesheet how tall the banner is, so the page can keep focused content clear of it. */
  function measure() {
    if (box) document.documentElement.style.setProperty("--fm-consent-h", box.offsetHeight + "px");
  }

  function close() {
    if (!box) return;
    var hadFocus = box.contains(document.activeElement);
    if (watcher) { watcher.disconnect(); watcher = null; }
    /* The footer keeps room for the question at the end of the page. Answered down there, that room stays
       for this page view (the stylesheet reads data-fm-answered), so nothing on screen drops as the question goes. */
    var root = document.documentElement;
    var atEnd = window.innerHeight + window.scrollY > root.scrollHeight - box.offsetHeight - 40;
    box.remove();
    box = null;
    if (atEnd) root.setAttribute("data-fm-answered", "");
    else if (!root.hasAttribute("data-fm-answered")) root.style.removeProperty("--fm-consent-h");
    /* Hand focus back to whatever opened the banner, or to the top of the page, never to nowhere.
       With the mobile menu open the page behind it is out of reach, so focus goes to the menu's own button. */
    var next = opener || (hadFocus ? document.querySelector(".skip-link") : null);
    if (next && next.closest && next.closest("[inert]")) next = document.querySelector("[data-menu-toggle]");
    if (next && next.focus) {
      /* A link that is already in view (it was pressed a moment ago) takes focus where it stands: the page does not move. */
      var r = next.getBoundingClientRect ? next.getBoundingClientRect() : null;
      var inView = r && r.width > 0 && r.top >= 0 && r.bottom <= window.innerHeight;
      if (inView) next.focus({ preventScroll: true });
      else next.focus();
    }
    opener = null;
  }

  function choose(value) {
    var before = read();
    write(value);
    close();
    try { document.dispatchEvent(new CustomEvent("fm:consent", { detail: value })); } catch (e) { /* non-fatal */ }
    if (value === "granted") loadGtm();
    /* A tag that is already running cannot be unloaded, so a withdrawal reloads. */
    else if (before === "granted") location.reload();
  }

  function open(fromElement) {
    if (box) return;
    opener = fromElement || null;
    box = document.createElement("div");
    box.className = "fm-consent";
    box.setAttribute("role", "region");
    box.setAttribute("aria-label", "Cookie consent");
    box.innerHTML =
      "<h2>Can we measure visits?</h2>" +
      "<p>We would like to use Google Tag Manager to count visits and see which pages help. " +
      "It sets cookies and sends data to Google. Nothing loads unless you accept. " +
      'See our <a href="/privacy/#cookies">privacy and cookies page</a>.</p>' +
      '<div class="fm-consent-row">' +
      '<button type="button" data-fm="denied">Reject</button>' +
      '<button type="button" data-fm="granted">Accept</button></div>';
    box.addEventListener("click", function (e) {
      var v = e.target.getAttribute && e.target.getAttribute("data-fm");
      if (v) choose(v);
    });
    /* Escape puts the question away without answering it; it is asked again on the next page. */
    box.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.stopPropagation(); close(); }
    });
    /* Straight after the skip link, so keyboard and screen-reader users meet it before the content, not after all of it. */
    var skip = document.querySelector("body > .skip-link");
    document.body.insertBefore(box, skip ? skip.nextSibling : document.body.firstChild);
    measure();
    if (window.ResizeObserver) { watcher = new ResizeObserver(measure); watcher.observe(box); }
    if (fromElement) {
      var first = box.querySelector("button");
      if (first) first.focus();
    }
  }

  document.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-cookie-settings]");
    if (t) { e.preventDefault(); open(t); }
  });

  var saved = read();
  if (saved === "granted") loadGtm();
  else if (saved !== "denied") {
    if (document.readyState === "complete") open();
    /* The question may have been asked for and answered while the page was still loading: it is not asked twice. */
    else window.addEventListener("load", function () { var now = read(); if (now !== "granted" && now !== "denied") open(); });
  }

  /* A page brought back by the Back button exactly as it was left (the browser's back/forward cache) catches up
     with an answer given on a later page: the question goes, the tag loads once accepted, and a page still
     carrying the tag after consent was withdrawn elsewhere reloads without it. */
  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    var now = read();
    if (now === "granted") { close(); loadGtm(); }
    else if (now === "denied") { if (loaded) location.reload(); else close(); }
    else if (!box) open();
  });
})();
