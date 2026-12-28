import path from "path";
import fs from "node:fs/promises";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function seoStaticPages() {
  let isSsrBuild = false;
  return {
    configResolved(config: any) { isSsrBuild = Boolean(config.build.ssr); },
    name: "seo-static-pages",
    apply: "build" as const,
    async closeBundle() {
      if (isSsrBuild) return;
      const root = path.resolve(__dirname, "dist");
      const pages = JSON.parse(await fs.readFile(path.resolve(__dirname, "seo-pages.json"), "utf8"));
      const template = await fs.readFile(path.join(root, "index.html"), "utf8");
      const escapeHtml = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
      })[char]!);
      for (const page of pages) {
        const canonical = `https://vozov-musora-spb.ru/${page.slug}`;
        const sections = page.sections.map((section: any) => `
          <article class="landing-section">
            <h2>${escapeHtml(section.title)}</h2>
            <p>${escapeHtml(section.text)}</p>
            ${section.bullets ? `<ul>${section.bullets.map((item: string) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>` : ""}
          </article>`).join("");
        const faq = page.faq.map((item: any) => `
          <article><h3>${escapeHtml(item.q)}</h3><p>${escapeHtml(item.a)}</p></article>`).join("");
        const relatedSlugsByService: Record<string, string[]> = {
          furniture: ["vyvoz-staroy-mebeli-spb", "vyvoz-krupnogabaritnogo-musora-spb", "vyvoz-divana-spb", "vyvoz-shkafa-spb", "vyvoz-krovati-matrasa-spb", "vyvoz-holodilnika-spb", "vyvoz-stiralnoy-mashiny-spb"],
          bags: ["vyvoz-musora-v-meshkah-spb", "vyvoz-kirpicha-betona-spb", "vyvoz-stroitelnogo-musora-spb", "vyvoz-musora-posle-demontazha-spb"],
          demolition: ["demontazh-spb", "vyvoz-musora-posle-demontazha-spb", "vyvoz-stroitelnogo-musora-spb", "gruzchiki-spb"],
          renovation: ["vyvoz-stroitelnogo-musora-spb", "vyvoz-staryh-okon-dverey-spb", "vyvoz-musora-v-meshkah-spb", "vyvoz-kirpicha-betona-spb", "demontazh-spb"],
          container: ["vyvoz-musora-konteynerom-spb", "vyvoz-stroitelnogo-musora-spb", "gruzchiki-spb", "prices"],
          loaders: ["gruzchiki-spb", "vyvoz-staroy-mebeli-spb", "vyvoz-stroitelnogo-musora-spb", "demontazh-spb"],
          apartment: ["vyvoz-bytovogo-musora-spb", "vyvoz-staroy-mebeli-spb", "vyvoz-musora-v-meshkah-spb", "gruzchiki-spb", "vyvoz-musora-iz-ofisa-spb", "vyvoz-musora-s-dachi-spb"]
        };
        const relatedSlugs = relatedSlugsByService[page.serviceId] || [];
        const curatedRelatedPages = relatedSlugs
          .filter((slug: string) => slug !== page.slug)
          .map((slug: string) => pages.find((item: any) => item.slug === slug))
          .filter(Boolean);
        const relatedPages = [
          ...curatedRelatedPages,
          ...pages.filter((item: any) =>
            item.serviceId === page.serviceId &&
            item.slug !== page.slug &&
            !curatedRelatedPages.some((related: any) => related.slug === item.slug)
          )
        ].slice(0, 6);
        const links = relatedPages.map((item: any) =>
          `<a href="/${escapeHtml(item.slug)}">${escapeHtml(item.h1)}</a>`).join("");
        const rootMarkup = `
          <main class="landing-page">
            <header class="landing-header">
              <a href="/" class="landing-brand">ВывозМусора <span>СПб</span></a>
              <a href="tel:+79673448484" class="landing-phone">+7 (967) 344-84-84</a>
            </header>
            <nav class="landing-breadcrumb" aria-label="Хлебные крошки"><a href="/">Главная</a><span>/</span><span>${escapeHtml(page.h1)}</span></nav>
            <section class="landing-hero">
              <p class="landing-eyebrow">САНКТ-ПЕТЕРБУРГ И ЛЕНИНГРАДСКАЯ ОБЛАСТЬ</p>
              <h1>${escapeHtml(page.h1)}</h1>
              <p class="landing-intro">${escapeHtml(page.intro)}</p>
              <div class="landing-price"><strong>${escapeHtml(page.price)}</strong><span>${escapeHtml(page.priceNote)}</span></div>
              <div class="landing-actions"><a class="button button-yellow" href="/#calculator">Оставить заявку</a><a class="button button-outline" href="tel:+79673448484">Позвонить</a></div>
            </section>
            <section class="landing-content">${sections}</section>
            <section class="landing-faq"><h2>Частые вопросы</h2>${faq}</section>
            <section class="landing-related"><h2>Другие услуги</h2><div>${links}</div></section>
            <footer class="landing-footer"><a href="/">На главную</a><span>© 2026 ВывозМусора СПб · Санкт-Петербург и Ленинградская область</span></footer>
          </main>`;
        const schema = {
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "Service",
              name: page.h1,
              serviceType: page.h1,
              description: page.description,
              areaServed: [
                { "@type": "City", name: "Санкт-Петербург" },
                { "@type": "AdministrativeArea", name: "Ленинградская область" }
              ],
              provider: {
                "@type": "Organization",
                name: "ВывозМусора СПб",
                url: "https://vozov-musora-spb.ru/",
                telephone: "+7-967-344-84-84"
              },
              url: canonical
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Главная", item: "https://vozov-musora-spb.ru/" },
                { "@type": "ListItem", position: 2, name: page.h1, item: canonical }
              ]
            },
            {
              "@type": "FAQPage",
              mainEntity: page.faq.map((item: any) => ({
                "@type": "Question",
                name: item.q,
                acceptedAnswer: { "@type": "Answer", text: item.a }
              }))
            }
          ]
        };
        let html = template
          .replace(new RegExp("<title>[\\s\\S]*?</title>", "i"), `<title>${escapeHtml(page.title)}</title>`)
          .replace(new RegExp('<meta\\s+name="description"[\\s\\S]*?/>', "i"), `<meta name="description" content="${escapeHtml(page.description)}" />`)
          .replace(new RegExp('<link\\s+rel="canonical"[^>]*/>', "i"), `<link rel="canonical" href="${canonical}" />`)
          .replace(new RegExp('<meta\\s+property="og:title"[^>]*/>', "i"), `<meta property="og:title" content="${escapeHtml(page.title)}" />`)
          .replace(new RegExp('<meta\\s+property="og:description"[^>]*/>', "i"), `<meta property="og:description" content="${escapeHtml(page.description)}" />`)
          .replace(new RegExp('<meta\\s+property="og:url"[^>]*/>', "i"), `<meta property="og:url" content="${canonical}" />`)
          .replace('<div id="root"></div>', `<div id="root">${rootMarkup}</div>`)
          .replace("</head>", `<script type="application/ld+json">${JSON.stringify(schema)}</script></head>`);
        const destination = path.join(root, page.slug, "index.html");
        await fs.mkdir(path.dirname(destination), { recursive: true });
        await fs.writeFile(destination, html, "utf8");
      }
      const lastmod = new Date().toISOString().slice(0, 10);
      const sitemapPaths = [
        "/",
        "/prices",
        "/karta-sayta",
        ...pages
          .filter((page: any) => page.slug !== "prices")
          .map((page: any) => `/${page.slug}`)
      ];
      const uniqueSitemapPaths = [...new Set(sitemapPaths)];
      const sitemapUrls = uniqueSitemapPaths.map((pathname: string) => {
        const priority = pathname === "/" ? "1.0" : pathname === "/prices" ? "0.8" : "0.7";
        const changefreq = pathname === "/" ? "weekly" : "monthly";
        return `  <url><loc>https://vozov-musora-spb.ru${escapeHtml(pathname)}</loc><lastmod>${lastmod}</lastmod><changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`;
      });
      const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls.join("\n")}\n</urlset>\n`;
      await fs.writeFile(path.join(root, "sitemap.xml"), sitemap, "utf8");
      console.log(`Generated ${pages.length} SEO landing pages and ${sitemapUrls.length} sitemap URLs.`);
    }
  };
}


// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile(), seoStaticPages()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
