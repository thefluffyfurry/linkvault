import { and, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "../../../../db";
import { sitePages, sites } from "../../../../db/schema";

export const dynamic = "force-dynamic";

export default async function PublishedSitePage({ params }: { params: Promise<{ slug: string; path?: string[] }> }) {
  const { slug, path } = await params;
  const db = await getDb();
  const [site] = await db.select().from(sites).where(and(eq(sites.slug, slug), eq(sites.status, "published"))).limit(1);
  if (!site) notFound();

  const pageSlug = path?.[0] || "home";
  const [page] = await db.select().from(sitePages).where(and(eq(sitePages.siteId, site.id), eq(sitePages.slug, pageSlug))).limit(1);
  if (!page) notFound();
  const pages = await db.select({ title: sitePages.title, slug: sitePages.slug }).from(sitePages).where(eq(sitePages.siteId, site.id)).orderBy(sitePages.id);

  return (
    <main className={`published-site theme-${site.theme}`} style={{ "--published-accent": site.accent } as React.CSSProperties}>
      <header className="published-nav">
        <Link className="published-brand" href={`/site/${site.slug}`}>{site.name}</Link>
        <nav>{pages.map((item) => <Link key={item.slug} href={item.slug === "home" ? `/site/${site.slug}` : `/site/${site.slug}/${item.slug}`}>{item.title}</Link>)}</nav>
      </header>
      <section className="published-hero">
        <p className="published-kicker">{site.theme === "business" ? "WELCOME" : site.name.toUpperCase()}</p>
        <h1>{page.heading}</h1>
        <p className="published-intro">{page.intro}</p>
        <p className="published-body">{page.body}</p>
        {page.buttonLabel && <a className="published-button" href={page.buttonUrl}>{page.buttonLabel}</a>}
      </section>
      <footer className="published-footer">
        <span>© 2026 {site.name}</span>
        <Link href="/">Made with LinkVault</Link>
      </footer>
    </main>
  );
}
