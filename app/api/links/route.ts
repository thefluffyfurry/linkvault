import { and, desc, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { links } from "../../../db/schema";
import { getChatGPTUser } from "../../chatgpt-auth";
import { cleanSlug, optionalDate, optionalPositiveInt, sha256, validHttpUrl, validSlug } from "../../../lib/linkvault";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getChatGPTUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });

  const db = await getDb();
  const rows = await db
    .select()
    .from(links)
    .where(eq(links.ownerEmail, user.email))
    .orderBy(desc(links.createdAt));
  return Response.json({ links: rows });
}

export async function POST(request: Request) {
  const user = await getChatGPTUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });

  const payload = await request.json() as Record<string, unknown>;
  const title = String(payload.title ?? "").trim();
  const slug = cleanSlug(payload.slug);
  const destination = String(payload.destination ?? "").trim();
  if (!title) return Response.json({ error: "Enter a link name." }, { status: 400 });
  if (!validSlug(slug)) return Response.json({ error: "That slug is invalid or reserved." }, { status: 400 });
  if (!validHttpUrl(destination)) return Response.json({ error: "Enter a valid http:// or https:// destination." }, { status: 400 });

  const db = await getDb();
  const existing = await db.select({ id: links.id }).from(links).where(eq(links.slug, slug)).limit(1);
  if (existing.length) return Response.json({ error: `/${slug} is already taken.` }, { status: 409 });

  const password = String(payload.password ?? "");
  const startsAt = optionalDate(payload.startsAt);
  const expiresAt = optionalDate(payload.expiresAt);
  if (startsAt && expiresAt && startsAt >= expiresAt) {
    return Response.json({ error: "The expiration must be after the start date." }, { status: 400 });
  }

  try {
    const [link] = await db.insert(links).values({
      ownerEmail: user.email,
      title,
      slug,
      destination,
      passwordHash: password ? await sha256(password) : null,
      totalLimit: optionalPositiveInt(payload.totalLimit),
      perIpLimit: optionalPositiveInt(payload.perIpLimit),
      cooldownMinutes: optionalPositiveInt(payload.cooldownMinutes),
      startsAt,
      expiresAt,
      redirectType: Number(payload.redirectType) === 301 ? 301 : 302,
      showWarning: Boolean(payload.showWarning),
      note: String(payload.note ?? "").trim().slice(0, 500),
    }).returning();
    return Response.json({ link }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.includes("UNIQUE")) return Response.json({ error: `/${slug} is already taken.` }, { status: 409 });
    return Response.json({ error: "The redirect could not be created." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const user = await getChatGPTUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const payload = await request.json() as { id?: number; action?: string };
  const db = await getDb();
  const [owned] = await db.select().from(links).where(and(eq(links.id, Number(payload.id)), eq(links.ownerEmail, user.email))).limit(1);
  if (!owned) return Response.json({ error: "Redirect not found." }, { status: 404 });
  if (payload.action !== "toggle") return Response.json({ error: "Unsupported action." }, { status: 400 });
  const [link] = await db.update(links).set({ status: owned.status === "active" ? "paused" : "active", updatedAt: new Date() }).where(eq(links.id, owned.id)).returning();
  return Response.json({ link });
}

export async function DELETE(request: Request) {
  const user = await getChatGPTUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const payload = await request.json() as { id?: number };
  const db = await getDb();
  const removed = await db.delete(links).where(and(eq(links.id, Number(payload.id)), eq(links.ownerEmail, user.email))).returning({ id: links.id });
  if (!removed.length) return Response.json({ error: "Redirect not found." }, { status: 404 });
  return Response.json({ ok: true });
}
