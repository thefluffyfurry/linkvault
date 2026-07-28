import { and, count, desc, eq, isNull, sql } from "drizzle-orm";
import { getDb } from "../../db";
import { linkHits, links } from "../../db/schema";
import { sha256 } from "../../lib/linkvault";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ slug: string }> };

export async function GET(request: Request, context: Context) {
  return resolveLink(request, context, null);
}

export async function POST(request: Request, context: Context) {
  const data = await request.formData();
  return resolveLink(request, context, String(data.get("password") ?? ""));
}

async function resolveLink(request: Request, context: Context, password: string | null) {
  const { slug } = await context.params;
  const db = await getDb();
  const [link] = await db.select().from(links).where(eq(links.slug, slug.toLowerCase())).limit(1);
  if (!link) return htmlPage("Link not found", "This redirect does not exist.", 404);
  if (link.status !== "active") return htmlPage("Link paused", "This redirect is currently paused by its owner.", 410);

  const now = new Date();
  if (link.startsAt && link.startsAt > now) return blocked(link.id, request, "not-started", "Not available yet", "This redirect is scheduled to start later.");
  if (link.expiresAt && link.expiresAt <= now) return blocked(link.id, request, "expired", "Link expired", "This redirect has expired.");
  if (link.totalLimit && link.clicks >= link.totalLimit) return blocked(link.id, request, "total-limit", "Use limit reached", "This redirect has reached its total-use limit.");

  if (link.passwordHash) {
    if (password === null) return passwordPage(link.title);
    if ((await sha256(password)) !== link.passwordHash) {
      await recordBlocked(link.id, request, "password");
      return passwordPage(link.title, "That password was not correct.", 401);
    }
  }

  const ipHash = await requestIpHash(request);
  if (link.perIpLimit) {
    const [result] = await db.select({ value: count() }).from(linkHits).where(and(eq(linkHits.linkId, link.id), eq(linkHits.ipHash, ipHash), isNull(linkHits.blockedReason)));
    if ((result?.value ?? 0) >= link.perIpLimit) return blocked(link.id, request, "ip-limit", "Per-IP limit reached", "This device or connection has used this redirect the maximum number of times.");
  }
  if (link.cooldownMinutes) {
    const [last] = await db.select({ createdAt: linkHits.createdAt }).from(linkHits).where(and(eq(linkHits.linkId, link.id), eq(linkHits.ipHash, ipHash), isNull(linkHits.blockedReason))).orderBy(desc(linkHits.createdAt)).limit(1);
    if (last?.createdAt && now.getTime() - last.createdAt.getTime() < link.cooldownMinutes * 60_000) {
      return blocked(link.id, request, "cooldown", "Please wait", `This redirect can only be used once every ${link.cooldownMinutes} minute${link.cooldownMinutes === 1 ? "" : "s"} from the same connection.`);
    }
  }

  const url = new URL(request.url);
  if (link.showWarning && url.searchParams.get("continue") !== "1" && password === null) {
    return warningPage(link.title, link.destination, `/${encodeURIComponent(link.slug)}?continue=1`);
  }

  await db.insert(linkHits).values({
    linkId: link.id,
    ipHash,
    referrer: request.headers.get("referer"),
    userAgent: request.headers.get("user-agent"),
  });
  await db.update(links).set({ clicks: sql`${links.clicks} + 1`, updatedAt: new Date() }).where(eq(links.id, link.id));
  return Response.redirect(link.destination, link.redirectType === 301 ? 301 : 302);
}

async function blocked(linkId: number, request: Request, reason: string, title: string, message: string) {
  await recordBlocked(linkId, request, reason);
  return htmlPage(title, message, 429);
}

async function recordBlocked(linkId: number, request: Request, reason: string) {
  const db = await getDb();
  await db.insert(linkHits).values({
    linkId,
    ipHash: await requestIpHash(request),
    referrer: request.headers.get("referer"),
    userAgent: request.headers.get("user-agent"),
    blockedReason: reason,
  });
  await db.update(links).set({ blocked: sql`${links.blocked} + 1`, updatedAt: new Date() }).where(eq(links.id, linkId));
}

async function requestIpHash(request: Request) {
  const ip = request.headers.get("cf-connecting-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  return sha256(`linkvault:${ip}`);
}

function passwordPage(linkTitle: string, error = "", status = 200) {
  return new Response(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Password required</title>${gateCss()}</head><body><main class="gate"><div class="title">LinkVault protected redirect</div><div class="body"><h1>Password required</h1><p>Enter the password to continue to <b>${escapeHtml(linkTitle)}</b>.</p>${error ? `<p class="error">${escapeHtml(error)}</p>` : ""}<form method="post"><input type="password" name="password" required autofocus autocomplete="current-password"><button>Continue</button></form><small>The destination is hidden until the correct password is entered.</small></div></main></body></html>`, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}

function warningPage(linkTitle: string, destination: string, continuePath: string) {
  let host = destination;
  try { host = new URL(destination).host; } catch {}
  return new Response(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Leaving LinkVault</title>${gateCss()}</head><body><main class="gate"><div class="title">LinkVault destination notice</div><div class="body"><h1>You are leaving LinkVault</h1><p><b>${escapeHtml(linkTitle)}</b> will send you to:</p><p class="destination">${escapeHtml(host)}</p><p>Only continue if you recognize and trust this destination.</p><a class="button" href="${continuePath}">Continue to website</a> <a class="cancel" href="/">Cancel</a></div></main></body></html>`, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}

function htmlPage(title: string, message: string, status: number) {
  return new Response(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(title)}</title>${gateCss()}</head><body><main class="gate"><div class="title">LinkVault redirect</div><div class="body"><h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p><a class="cancel" href="/">Return to LinkVault</a></div></main></body></html>`, { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
}

function gateCss() {
  return `<style>body{margin:0;min-height:100vh;display:grid;place-items:center;padding:20px;box-sizing:border-box;background:#edf1f4;color:#222;font:15px Arial}.gate{width:min(440px,100%);border:1px solid #9faeb8;background:#fff;box-shadow:0 5px 20px #0002}.title{padding:12px 15px;color:#fff;background:linear-gradient(#315f88,#244d73);font-weight:bold}.body{padding:23px}.body h1{margin:0 0 13px;color:#2d4658;font:normal 28px Georgia}.body p{color:#64717a;line-height:1.55}.body form{display:flex;gap:7px;margin:18px 0}.body input{min-width:0;flex:1;padding:9px;border:1px solid #aeb8c0}.body button,.button{display:inline-block;padding:9px 15px;border:1px solid #275d2c;color:#fff;background:linear-gradient(#53944d,#397334);font-weight:bold;text-decoration:none;cursor:pointer}.cancel{color:#315f88}.error{padding:9px;border:1px solid #d5aaa7;background:#fbefee;color:#873a35!important}.destination{padding:9px;border:1px solid #ccd5db;background:#f1f4f6;color:#2e536f!important;font-family:monospace}.body small{color:#7a858d}</style>`;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character);
}
