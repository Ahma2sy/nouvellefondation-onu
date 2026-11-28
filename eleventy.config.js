// Configuration du générateur de site (Eleventy).
// Rôle : lire les fichiers de src/_data (YAML) et src/actualites (Markdown),
// et produire le site final dans le dossier _site.
import yaml from "js-yaml";
import { EleventyHtmlBasePlugin } from "@11ty/eleventy";

export default function (eleventyConfig) {
  eleventyConfig.addDataExtension("yml,yaml", (contents) => yaml.load(contents));
  eleventyConfig.addPlugin(EleventyHtmlBasePlugin);

  // Numéro de version ajouté aux fichiers CSS et JS : les navigateurs rechargent
  // le style à chaque publication au lieu de garder l'ancien en mémoire.
  eleventyConfig.addGlobalData("version", () => Date.now().toString(36));

  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({ "src/medias": "medias" });
  eleventyConfig.addPassthroughCopy({ "src/favicon.ico": "favicon.ico" });

  // {{ texte | t(lang) }} : renvoie la version fr ou en d'un texte bilingue.
  eleventyConfig.addFilter("t", (value, lang) => {
    if (value == null) return "";
    if (typeof value !== "object") return value;
    return value[lang] ?? value.fr ?? "";
  });

  // {{ date | dateLongue(lang) }} : « 31 août 2026 » / « 31 August 2026 »
  eleventyConfig.addFilter("dateLongue", (value, lang) => {
    const d = value instanceof Date ? value : new Date(value);
    const locale = { fr: "fr-FR", en: "en-GB", es: "es-ES" }[lang] || "fr-FR";
    return d.toLocaleDateString(locale, {
      day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris"
    });
  });
  eleventyConfig.addFilter("dateIso", (value) => {
    const d = value instanceof Date ? value : new Date(value);
    return d.toISOString().slice(0, 10);
  });
  // {{ texte | italique | safe }} : les mots entre *astérisques* s'affichent en italique.
  eleventyConfig.addFilter("italique", (value) =>
    String(value ?? "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/\*([^*]+)\*/g, "<em>$1</em>")
  );
  // {{ texte | liens | safe }} : comme « italique », et [mot](https://…) devient un lien.
  eleventyConfig.addFilter("liens", (value) =>
    String(value ?? "")
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/\*([^*]+)\*/g, "<em>$1</em>")
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
  );
  eleventyConfig.addFilter("head", (list, n) => (list || []).slice(0, n));
  eleventyConfig.addFilter("hote", (url) => new URL(url).hostname.replace(/^www\./, ""));
  eleventyConfig.addFilter("trierParDate", (list) =>
    [...(list || [])].sort((a, b) => new Date(b.date) - new Date(a.date))
  );

  // Articles du blog, du plus récent au plus ancien (les brouillons sont exclus).
  eleventyConfig.addCollection("articles", (api) =>
    api.getFilteredByTag("articles").filter((p) => !p.data.brouillon).sort((a, b) => b.date - a.date)
  );

  return {
    dir: { input: "src", includes: "_includes", data: "_data", output: "_site" },
    pathPrefix: process.env.PATH_PREFIX || "/",
    markdownTemplateEngine: false,
    htmlTemplateEngine: "njk"
  };
}
