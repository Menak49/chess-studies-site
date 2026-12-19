// The studies menu: the pairings sheet in a dialog, filtered as you type.
// Without this file the header still links to the puzzle, and the home page
// lists every study.
const dialog = document.querySelector("dialog.boards");
const button = document.querySelector("[data-menu-button]");

if (dialog && button) {
  const search = dialog.querySelector('input[type="search"]');
  const bodies = [...dialog.querySelectorAll("tbody")];
  const empty = dialog.querySelector(".empty");

  button.addEventListener("click", () => {
    dialog.showModal();
    search.focus();
  });
  dialog.querySelector(".close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  // In a search field the first Escape only clears the text: close at once instead.
  search.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      dialog.close();
    }
  });
  // Accents do not count: "ecart" finds "écart".
  const plain = (text) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
  search.addEventListener("input", () => {
    const words = plain(search.value).split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const body of bodies) {
      let inSection = 0;
      for (const row of body.querySelectorAll("tr[data-search]")) {
        row.hidden = !words.every((word) => plain(row.dataset.search).includes(word));
        if (!row.hidden) inSection += 1;
      }
      body.hidden = inSection === 0;
      shown += inSection;
    }
    empty.hidden = shown > 0;
  });
}
