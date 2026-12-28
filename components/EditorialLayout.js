import SiteNav from "./SiteNav";
import SiteFooter from "./SiteFooter";

export default function EditorialLayout({ lang, eyebrow, title, description, sections, children }) {
  return (
    <>
      <SiteNav />
      <main className="container editorial-layout">
        <header className="editorial-header">
          <div className="eyebrow">{eyebrow}</div>
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </header>
        <article className="editorial-article">
          {children}
        </article>
        <aside className="editorial-aside">
          <nav className="editorial-outline" aria-label={lang === "en" ? "On this page" : title}>
            <div className="eyebrow">{lang === "en" ? "Contents" : title}</div>
            <ol>
              {sections.map((section, i) => (
                <li key={section.id}>
                  <a href={`#${section.id}`}>
                    {section.fullLabel ? (
                      <span>{section.fullLabel}</span>
                    ) : (
                      <>
                        <span className="outline-number">{String(i + 1).padStart(2, "0")}</span>
                        <span>{section.label}</span>
                      </>
                    )}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
