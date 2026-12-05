/* Runs before first paint (the site's Content-Security-Policy forbids inline scripts).
   Marks the document as script-enabled so reveal styles can apply, with a safety
   net that shows everything if the main bundle never arrives. */
(function () {
  var root = document.documentElement;
  root.classList.add('js');
  setTimeout(function () {
    if (!root.hasAttribute('data-ready')) root.classList.remove('js');
  }, 4000);
})();
