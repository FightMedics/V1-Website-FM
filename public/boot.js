/* Runs before first paint (the site's Content-Security-Policy forbids inline scripts).
   Marks the document as script-enabled so reveal styles can apply, with a safety
   net that shows everything if the main bundle never arrives. */
(function () {
  var root = document.documentElement;
  root.classList.add('js');
  var giveUp = function () {
    if (root.hasAttribute('data-ready')) return;
    // On the home page this makes the 3D card several screens shorter (unless its own script already
    // runs it), so a reader who has scrolled keeps their place: past the card they stay where they
    // were, inside it they are taken back to its start.
    var stage = document.querySelector('[data-stage]');
    var before = stage && stage.getBoundingClientRect();
    root.style.setProperty('overflow-anchor', 'none');
    root.classList.remove('js');
    requestAnimationFrame(function () {
      root.style.removeProperty('overflow-anchor');
    });
    if (!before || before.top >= 0) return;
    var after = stage.getBoundingClientRect();
    if (Math.abs(after.height - before.height) < 2) return;
    var by = before.bottom <= 0 ? after.bottom - before.bottom : after.top;
    try {
      window.scrollBy({ top: by, behavior: 'instant' });
    } catch (e) {
      window.scrollBy(0, by);
    }
  };
  // A bundle that is merely slow gets four seconds.
  var timer = setTimeout(giveUp, 4000);
  // A script file that fails outright (missing after a deploy, blocked) is noted here, and the page's own
  // scripts read the note (site.ts). If the main bundle was the one that failed, there is nothing to wait for.
  window.addEventListener(
    'error',
    function (event) {
      var el = event.target;
      if (el && el.tagName === 'SCRIPT') root.setAttribute('data-script-error', '');
    },
    true
  );
  document.addEventListener('DOMContentLoaded', function () {
    if (!root.hasAttribute('data-script-error') || root.hasAttribute('data-ready')) return;
    clearTimeout(timer);
    giveUp();
  });
})();
