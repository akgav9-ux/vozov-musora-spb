import { useEffect } from "react";
import additionalLandings from "../../seo-pages.json";
import { ArrowLeft, ArrowRight, Check, Phone } from "lucide-react";

export type Landing = {
  slug: string;
  title: string;
  description: string;
  h1: string;
  intro: string;
  price: string;
  priceNote: string;
  sections: { title: string; text: string; bullets?: string[] }[];
  faq: { q: string; a: string }[];
  serviceId: string;
};

const landings: Landing[] = additionalLandings as Landing[];



export default function ServiceLandingPage({ pathname }: { pathname: string }) {
  const page = landings.find((item) => pathname.replace(/\/$/, "").endsWith(item.slug));
  useEffect(() => {
    if (!page) return;
    document.title = page.title;
    const setMeta = (selector: string, attribute: string, value: string) => {
      let element = document.head.querySelector(selector) as HTMLMetaElement | HTMLLinkElement | null;
      if (!element) {
        element = document.createElement(selector.startsWith("link") ? "link" : "meta") as HTMLMetaElement | HTMLLinkElement;
        if (selector.startsWith("meta[name=")) (element as HTMLMetaElement).name = "description";
        if (selector.startsWith("link[rel=")) (element as HTMLLinkElement).rel = "canonical";
        document.head.appendChild(element);
      }
      element.setAttribute(attribute, value);
    };
    setMeta('meta[name="description"]', "content", page.description);
    setMeta('link[rel="canonical"]', "href", `https://vozov-musora-spb.ru/${page.slug}`);
  }, [page]);

  if (!page) return null;

  const relatedSlugsByService: Record<string, string[]> = {
    furniture: ["vyvoz-staroy-mebeli-spb", "vyvoz-krupnogabaritnogo-musora-spb", "vyvoz-divana-spb", "vyvoz-shkafa-spb", "vyvoz-krovati-matrasa-spb", "vyvoz-holodilnika-spb", "vyvoz-stiralnoy-mashiny-spb"],
    bags: ["vyvoz-musora-v-meshkah-spb", "vyvoz-kirpicha-betona-spb", "vyvoz-stroitelnogo-musora-spb", "vyvoz-musora-posle-demontazha-spb"],
    demolition: ["demontazh-spb", "vyvoz-musora-posle-demontazha-spb", "vyvoz-stroitelnogo-musora-spb", "gruzchiki-spb"],
    renovation: ["vyvoz-stroitelnogo-musora-spb", "vyvoz-staryh-okon-dverey-spb", "vyvoz-musora-v-meshkah-spb", "vyvoz-kirpicha-betona-spb", "demontazh-spb"],
    container: ["vyvoz-musora-konteynerom-spb", "vyvoz-stroitelnogo-musora-spb", "gruzchiki-spb", "prices"],
    loaders: ["gruzchiki-spb", "vyvoz-staroy-mebeli-spb", "vyvoz-stroitelnogo-musora-spb", "demontazh-spb"],
    apartment: ["vyvoz-bytovogo-musora-spb", "vyvoz-staroy-mebeli-spb", "vyvoz-musora-v-meshkah-spb", "gruzchiki-spb", "vyvoz-musora-iz-ofisa-spb", "vyvoz-musora-s-dachi-spb"],
  };
  const curatedRelatedPages = (relatedSlugsByService[page.serviceId] || [])
    .filter((slug) => slug !== page.slug)
    .map((slug) => landings.find((item) => item.slug === slug))
    .filter((item): item is Landing => Boolean(item));
  const relatedPages = [
    ...curatedRelatedPages,
    ...landings.filter((item) =>
      item.serviceId === page.serviceId &&
      item.slug !== page.slug &&
      !curatedRelatedPages.some((related) => related.slug === item.slug)
    )
  ].slice(0, 6);

  return (
    <main className="landing-page">
      <header className="landing-header">
        <a href="/" className="landing-brand">ВывозМусора <span>СПб</span></a>
        <a href="tel:+79673448484" className="landing-phone"><Phone size={17} /> +7 (967) 344-84-84</a>
      </header>
      <nav className="landing-breadcrumb" aria-label="Хлебные крошки">
        <a href="/">Главная</a><span>/</span><span>{page.h1}</span>
      </nav>
      <section className="landing-hero">
        <p className="landing-eyebrow">САНКТ-ПЕТЕРБУРГ И ЛЕНИНГРАДСКАЯ ОБЛАСТЬ</p>
        <h1>{page.h1}</h1>
        <p className="landing-intro">{page.intro}</p>
        <div className="landing-price"><strong>{page.price}</strong><span>{page.priceNote}</span></div>
        <div className="landing-actions">
          <a className="button button-yellow" href="/#calculator">Оставить заявку <ArrowRight /></a>
          <a className="button button-outline" href="tel:+79673448484"><Phone /> Позвонить</a>
        </div>
      </section>
      <section className="landing-content">
        {page.sections.map((section) => (
          <article className="landing-section" key={section.title}>
            <h2>{section.title}</h2><p>{section.text}</p>
            {section.bullets && <ul>{section.bullets.map((bullet) => <li key={bullet}><Check size={17} />{bullet}</li>)}</ul>}
          </article>
        ))}
      </section>
      <section className="landing-faq">
        <h2>Частые вопросы</h2>
        {page.faq.map((item) => <article key={item.q}><h3>{item.q}</h3><p>{item.a}</p></article>)}
      </section>
      <section className="landing-related">
        <h2>Другие услуги</h2>
        <div>{relatedPages.map((item) => <a key={item.slug} href={`/${item.slug}`}>{item.h1}<ArrowRight size={16} /></a>)}</div>
      </section>
      <footer className="landing-footer">
        <a href="/"><ArrowLeft size={17} /> На главную</a>
        <span>© 2026 ВывозМусора СПб · Санкт-Петербург и Ленинградская область</span>
      </footer>
    </main>
  );
}
