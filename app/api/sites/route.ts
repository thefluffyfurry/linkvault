import { and, desc, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { sitePages, sites } from "../../../db/schema";
import { getChatGPTUser } from "../../chatgpt-auth";
import { cleanSlug, validHttpUrl, validSlug } from "../../../lib/linkvault";

export const dynamic = "force-dynamic";

async function sitesForOwner(email: string) {
  const db = await getDb();
  const ownedSites = await db.select().from(sites).where(eq(sites.ownerEmail, email)).orderBy(desc(sites.createdAt));
  const output = [];
  for (const site of ownedSites) {
    const pages = await db.select().from(sitePages).where(eq(sitePages.siteId, site.id)).orderBy(sitePages.id);
    output.push({ ...site, pages });
  }
  return output;
}

export async function GET() {
  const user = await getChatGPTUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  return Response.json({ sites: await sitesForOwner(user.email) });
}

export async function POST(request: Request) {
  const user = await getChatGPTUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const payload = await request.json() as Record<string, unknown>;
  const action = String(payload.action ?? "");
  const db = await getDb();

  if (action === "create") {
    const name = String(payload.name ?? "").trim();
    const slug = cleanSlug(payload.slug);
    const theme = ["classic", "blog", "business", "portfolio", "blank"].includes(String(payload.theme)) ? String(payload.theme) : "classic";
    if (!name) return Response.json({ error: "Enter a website name." }, { status: 400 });
    if (!validSlug(slug)) return Response.json({ error: "That website slug is invalid or reserved." }, { status: 400 });
    const exists = await db.select({ id: sites.id }).from(sites).where(eq(sites.slug, slug)).limit(1);
    if (exists.length) return Response.json({ error: `/site/${slug} is already taken.` }, { status: 409 });
    try {
      const [site] = await db.insert(sites).values({ ownerEmail: user.email, name, slug, theme }).returning();
      const [page] = await db.insert(sitePages).values({
        siteId: site.id,
        title: "Home",
        slug: "home",
        heading: theme === "business" ? `Welcome to ${name}` : "Welcome to my website",
        intro: "This website was made with the LinkVault Website Maker.",
        body: "Use the editor to replace this text, add your own information, and publish when you are ready.",
      }).returning();
      return Response.json({ site: { ...site, pages: [page] } }, { status: 201 });
    } catch {
      return Response.json({ error: "The website could not be created. Its slug may already be used." }, { status: 409 });
    }
  }

  const siteId = Number(payload.siteId);
  const [owned] = await db.select().from(sites).where(and(eq(sites.id, siteId), eq(sites.ownerEmail, user.email))).limit(1);
  if (!owned) return Response.json({ error: "Website not found." }, { status: 404 });

  if (action === "status") {
    const status = payload.status === "published" ? "published" : "draft";
    await db.update(sites).set({ status, updatedAt: new Date() }).where(eq(sites.id, siteId));
    return Response.json({ ok: true, status });
  }

  if (action === "savePage") {
    const page = payload.page as Record<string, unknown> | undefined;
    const pageId = Number(page?.id);
    const [ownedPage] = await db.select().from(sitePages).where(and(eq(sitePages.id, pageId), eq(sitePages.siteId, siteId))).limit(1);
    if (!ownedPage) return Response.json({ error: "Page not found." }, { status: 404 });
    const slug = cleanSlug(page?.slug || "home");
    if (slug !== "home" && !validSlug(slug)) return Response.json({ error: "Invalid page slug." }, { status: 400 });
    const buttonUrl = String(page?.buttonUrl ?? "#").trim();
    if (buttonUrl !== "#" && !buttonUrl.startsWith("/") && !validHttpUrl(buttonUrl)) return Response.json({ error: "Invalid button URL." }, { status: 400 });
    const [saved] = await db.update(sitePages).set({
      title: String(page?.title ?? "").trim().slice(0, 100) || "Untitled",
      slug,
      heading: String(page?.heading ?? "").trim().slice(0, 180) || "Untitled page",
      intro: String(page?.intro ?? "").slice(0, 600),
      body: String(page?.body ?? "").slice(0, 4000),
      buttonLabel: String(page?.buttonLabel ?? "").trim().slice(0, 80),
      buttonUrl,
      updatedAt: new Date(),
    }).where(eq(sitePages.id, pageId)).returning();
    await db.update(sites).set({ updatedAt: new Date() }).where(eq(sites.id, siteId));
    return Response.json({ page: saved });
  }

  return Response.json({ error: "Unsupported action." }, { status: 400 });
}
