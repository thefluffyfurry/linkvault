import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const links = sqliteTable(
  "links",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    ownerEmail: text("owner_email").notNull(),
    title: text("title").notNull(),
    slug: text("slug").notNull(),
    destination: text("destination").notNull(),
    status: text("status").notNull().default("active"),
    redirectType: integer("redirect_type").notNull().default(302),
    passwordHash: text("password_hash"),
    totalLimit: integer("total_limit"),
    perIpLimit: integer("per_ip_limit"),
    cooldownMinutes: integer("cooldown_minutes"),
    startsAt: integer("starts_at", { mode: "timestamp" }),
    expiresAt: integer("expires_at", { mode: "timestamp" }),
    showWarning: integer("show_warning", { mode: "boolean" }).notNull().default(false),
    clicks: integer("clicks").notNull().default(0),
    blocked: integer("blocked").notNull().default(0),
    note: text("note").notNull().default(""),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("links_slug_unique").on(table.slug),
    index("links_owner_idx").on(table.ownerEmail),
  ],
);

export const linkHits = sqliteTable(
  "link_hits",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    linkId: integer("link_id").notNull().references(() => links.id, { onDelete: "cascade" }),
    ipHash: text("ip_hash").notNull(),
    referrer: text("referrer"),
    userAgent: text("user_agent"),
    blockedReason: text("blocked_reason"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
  },
  (table) => [
    index("hits_link_idx").on(table.linkId),
    index("hits_link_ip_idx").on(table.linkId, table.ipHash),
  ],
);

export const sites = sqliteTable(
  "sites",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    ownerEmail: text("owner_email").notNull(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    theme: text("theme").notNull().default("classic"),
    accent: text("accent").notNull().default("#35668f"),
    status: text("status").notNull().default("draft"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("sites_slug_unique").on(table.slug),
    index("sites_owner_idx").on(table.ownerEmail),
  ],
);

export const sitePages = sqliteTable(
  "site_pages",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    siteId: integer("site_id").notNull().references(() => sites.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    slug: text("slug").notNull().default("home"),
    heading: text("heading").notNull(),
    intro: text("intro").notNull().default(""),
    body: text("body").notNull().default(""),
    buttonLabel: text("button_label").notNull().default("Learn more"),
    buttonUrl: text("button_url").notNull().default("#"),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull().$defaultFn(() => new Date()),
  },
  (table) => [
    uniqueIndex("site_pages_site_slug_unique").on(table.siteId, table.slug),
    index("site_pages_site_idx").on(table.siteId),
  ],
);
