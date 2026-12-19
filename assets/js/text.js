// The words and numbers the scripts write, in the language of the page.

export const french = document.documentElement.lang === "fr";

/** French puts a no-break space before : ; ? ! % and inside « ». */
const spaced = (text) => text.replace(/ (?=[:;?!%»])/g, "\u00a0").replace(/« /g, "«\u00a0");

/** The English or the French wording. Write both side by side. */
export const t = (inEnglish, inFrench) => (french ? spaced(inFrench) : inEnglish);

/** A number with a fixed count of decimals: 1.5, or 1,5 in French. */
export const fixed = (v, digits = 0) => {
  const text = v.toFixed(digits);
  return french ? text.replace(".", ",") : text;
};

/** A count with its thousands apart: 5,552, or 5 552 in French. */
export const count = (v, digits = 0) =>
  v.toLocaleString(french ? "fr" : "en", { minimumFractionDigits: digits, maximumFractionDigits: digits });

export const percent = (number) => `${number}${french ? "\u00a0" : ""}%`;
export const range = (lo, hi) => `${lo} ${t("to", "à")} ${hi}`;

export const CADENCE_NAMES = { bullet: "Bullet", blitz: "Blitz", rapid: t("Rapid", "Rapide") };

/** A file of data/, from any page of the site. */
export async function loadData(name) {
  const response = await fetch(new URL(`../../data/${name}.json`, import.meta.url));
  return response.json();
}
