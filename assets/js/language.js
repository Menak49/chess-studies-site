// Picks the language. On an English page, a reader whose browser is in French is
// sent to the French page, unless they chose English with the header link. That
// choice stays in this browser. A French page never sends anyone away.
// Loaded in the head, before the page is drawn. tools/nav.py writes the tag.
(() => {
  const KEY = "chess-studies-language";
  const frenchPage = document.currentScript.dataset.french;

  document.addEventListener("click", (event) => {
    const link = event.target.closest("[data-language]");
    if (!link) return;
    try {
      localStorage.setItem(KEY, link.dataset.language);
    } catch {
      // No storage: the link still works, and nobody is redirected below.
    }
  });

  if (!frenchPage) return;
  let chosen;
  try {
    chosen = localStorage.getItem(KEY);
  } catch {
    return;
  }
  const language = chosen || navigator.language || "en";
  if (language.toLowerCase().startsWith("fr")) {
    location.replace(frenchPage + location.search + location.hash);
  }
})();
