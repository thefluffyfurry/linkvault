"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

type Tab = "home" | "links" | "sites" | "stats" | "account";
type User = { name: string; email: string };
type RedirectLink = {
  id: number;
  title: string;
  slug: string;
  destination: string;
  status: string;
  redirectType: number;
  passwordHash?: string | null;
  totalLimit?: number | null;
  perIpLimit?: number | null;
  cooldownMinutes?: number | null;
  startsAt?: string | null;
  expiresAt?: string | null;
  showWarning?: boolean;
  clicks: number;
  blocked: number;
  note?: string;
};
type SitePage = {
  id: number;
  title: string;
  slug: string;
  heading: string;
  intro: string;
  body: string;
  buttonLabel: string;
  buttonUrl: string;
};
type UserSite = {
  id: number;
  name: string;
  slug: string;
  theme: string;
  accent: string;
  status: string;
  pages: SitePage[];
};

const sampleLinks: RedirectLink[] = [
  { id: -1, title: "Main download", slug: "download", destination: "https://example.com/files/app.zip", status: "active", redirectType: 302, totalLimit: 500, perIpLimit: 3, cooldownMinutes: null, clicks: 84, blocked: 7, passwordHash: "protected", showWarning: false },
  { id: -2, title: "Community server", slug: "discord", destination: "https://example.com/community", status: "active", redirectType: 302, clicks: 51, blocked: 2, passwordHash: null, showWarning: true },
  { id: -3, title: "Old portfolio", slug: "portfolio", destination: "https://example.com/portfolio", status: "paused", redirectType: 301, clicks: 26, blocked: 0, passwordHash: null, showWarning: false },
];

const blankLink = {
  title: "",
  slug: "",
  destination: "",
  password: "",
  totalLimit: "",
  perIpLimit: "",
  cooldownMinutes: "",
  startsAt: "",
  expiresAt: "",
  redirectType: "302",
  showWarning: false,
  note: "",
};

const nav: { id: Tab; label: string }[] = [
  { id: "home", label: "Control Panel Home" },
  { id: "links", label: "Redirect Links" },
  { id: "sites", label: "Website Maker" },
  { id: "stats", label: "Statistics & Reports" },
  { id: "account", label: "Account Settings" },
];

export default function DashboardClient({ user, signOutPath }: { user: User; signOutPath: string }) {
  const [tab, setTab] = useState<Tab>(() =>
    typeof window !== "undefined" && new URLSearchParams(window.location.search).get("tab") === "sites"
      ? "sites"
      : "home",
  );
  const [links, setLinks] = useState<RedirectLink[]>([]);
  const [sites, setSites] = useState<UserSite[]>([]);
  const [loading, setLoading] = useState(true);
  const [showLinkForm, setShowLinkForm] = useState(false);
  const [linkForm, setLinkForm] = useState(blankLink);
  const [search, setSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [siteName, setSiteName] = useState("");
  const [siteSlug, setSiteSlug] = useState("");
  const [siteTheme, setSiteTheme] = useState("classic");
  const [selectedSiteId, setSelectedSiteId] = useState<number | null>(null);
  const [selectedPageId, setSelectedPageId] = useState<number | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/links").then((response) => response.ok ? response.json() : Promise.reject()),
      fetch("/api/sites").then((response) => response.ok ? response.json() : Promise.reject()),
    ])
      .then(([linkData, siteData]) => {
        setLinks(linkData.links ?? []);
        setSites(siteData.sites ?? []);
        if (siteData.sites?.[0]) {
          setSelectedSiteId(siteData.sites[0].id);
          setSelectedPageId(siteData.sites[0].pages?.[0]?.id ?? null);
        }
      })
      .catch(() => setLinks(sampleLinks))
      .finally(() => setLoading(false));
  }, []);

  const activeLinks = links.filter((item) => item.status === "active").length;
  const totalClicks = links.reduce((sum, item) => sum + item.clicks, 0);
  const totalBlocked = links.reduce((sum, item) => sum + item.blocked, 0);
  const filteredLinks = links.filter((item) =>
    `${item.title} ${item.slug} ${item.destination}`.toLowerCase().includes(search.toLowerCase()),
  );
  const selectedSite = sites.find((site) => site.id === selectedSiteId) ?? null;
  const selectedPage = selectedSite?.pages.find((page) => page.id === selectedPageId) ?? selectedSite?.pages[0] ?? null;

  function showMessage(message: string) {
    setNotice(message);
    setError("");
    window.setTimeout(() => setNotice(""), 3200);
  }

  async function createLink(event: FormEvent) {
    event.preventDefault();
    setError("");
    const response = await fetch("/api/links", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(linkForm),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Could not create the redirect.");
      return;
    }
    setLinks((current) => [data.link, ...current.filter((item) => item.id >= 0)]);
    setLinkForm(blankLink);
    setShowLinkForm(false);
    showMessage(`Redirect /${data.link.slug} was created.`);
  }

  async function changeLink(id: number, action: "toggle" | "delete") {
    if (id < 0) {
      setLinks((current) => action === "delete" ? current.filter((item) => item.id !== id) : current.map((item) => item.id === id ? { ...item, status: item.status === "active" ? "paused" : "active" } : item));
      return;
    }
    const response = await fetch("/api/links", {
      method: action === "delete" ? "DELETE" : "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, action }),
    });
    if (!response.ok) return setError("The link could not be changed.");
    if (action === "delete") setLinks((current) => current.filter((item) => item.id !== id));
    else setLinks((current) => current.map((item) => item.id === id ? { ...item, status: item.status === "active" ? "paused" : "active" } : item));
  }

  async function createSite(event: FormEvent) {
    event.preventDefault();
    setError("");
    const response = await fetch("/api/sites", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "create", name: siteName, slug: siteSlug, theme: siteTheme }),
    });
    const data = await response.json();
    if (!response.ok) return setError(data.error ?? "Could not create the website.");
    setSites((current) => [data.site, ...current]);
    setSelectedSiteId(data.site.id);
    setSelectedPageId(data.site.pages[0]?.id ?? null);
    setSiteName("");
    setSiteSlug("");
    showMessage(`${data.site.name} was created.`);
  }

  async function savePage() {
    if (!selectedSite || !selectedPage) return;
    const response = await fetch("/api/sites", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "savePage", siteId: selectedSite.id, page: selectedPage }),
    });
    if (!response.ok) return setError("The page could not be saved.");
    showMessage("Page changes saved.");
  }

  async function togglePublish() {
    if (!selectedSite) return;
    const nextStatus = selectedSite.status === "published" ? "draft" : "published";
    const response = await fetch("/api/sites", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "status", siteId: selectedSite.id, status: nextStatus }),
    });
    if (!response.ok) return setError("The website status could not be changed.");
    setSites((current) => current.map((item) => item.id === selectedSite.id ? { ...item, status: nextStatus } : item));
    showMessage(nextStatus === "published" ? "Website published." : "Website returned to draft.");
  }

  function editSelectedPage(field: keyof SitePage, value: string) {
    if (!selectedSite || !selectedPage) return;
    setSites((current) => current.map((site) => site.id !== selectedSite.id ? site : {
      ...site,
      pages: site.pages.map((page) => page.id === selectedPage.id ? { ...page, [field]: value } : page),
    }));
  }

  function exportHtml() {
    if (!selectedSite || !selectedPage) return;
    const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${escapeHtml(selectedPage.title)}</title><style>body{margin:0;font:16px Arial;color:#333;background:#faf9f6}nav{padding:18px 7%;background:#fff;border-bottom:1px solid #ddd;font-weight:bold}main{max-width:760px;margin:auto;padding:100px 24px;text-align:center}h1{font:42px Georgia}p{line-height:1.7;color:#666}a{display:inline-block;padding:10px 16px;color:#fff;background:${selectedSite.accent};text-decoration:none}</style></head><body><nav>${escapeHtml(selectedSite.name)}</nav><main><h1>${escapeHtml(selectedPage.heading)}</h1><p>${escapeHtml(selectedPage.intro)}</p><p>${escapeHtml(selectedPage.body)}</p><a href="${escapeHtml(selectedPage.buttonUrl)}">${escapeHtml(selectedPage.buttonLabel)}</a></main></body></html>`;
    const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${selectedSite.slug}.html`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const title = nav.find((item) => item.id === tab)?.label ?? "Control Panel";

  return (
    <main className="cp-shell">
      <header className="cp-topbar">
        <div className="cp-topbar-inner">
          <Link className="brand" href="/"><span className="brand-mark">L</span><span>LinkVault</span></Link>
          <div className="cp-user"><span>Signed in as <b>{user.name}</b></span><a href={signOutPath}>Sign out</a></div>
        </div>
      </header>
      <div className="cp-layout">
        <aside className="cp-sidebar">
          <div className="cp-side-title">CONTROL PANEL</div>
          <nav className="cp-nav" aria-label="Control panel">
            {nav.map((item) => <button className={tab === item.id ? "active" : ""} key={item.id} onClick={() => setTab(item.id)}>{item.label}</button>)}
          </nav>
          <div className="cp-side-title">ACCOUNT</div>
          <div className="cp-side-help">Each account can create many custom slugs and websites. Slugs are first-come, first-served.</div>
        </aside>

        <section className="cp-main">
          <div className="cp-breadcrumb">LinkVault &gt; {title}</div>
          <div className="cp-heading">
            <h1>{title}</h1>
            {(tab === "home" || tab === "links") && <button className="button button-primary" onClick={() => { setTab("links"); setShowLinkForm(true); }}>Create Redirect</button>}
          </div>
          {notice && <div className="notice">{notice}</div>}
          {error && <div className="notice error-notice">{error}</div>}
          {loading ? <div className="cp-panel"><div className="empty-state">Loading your account...</div></div> : (
            <>
              {tab === "home" && (
                <>
                  <div className="cp-stats">
                    <div className="cp-stat"><b>{activeLinks}</b><span>Active redirects</span></div>
                    <div className="cp-stat"><b>{sites.length}</b><span>Websites</span></div>
                    <div className="cp-stat"><b>{totalClicks}</b><span>Total visits</span></div>
                    <div className="cp-stat"><b>{totalBlocked}</b><span>Blocked attempts</span></div>
                  </div>
                  <div className="cp-panel">
                    <div className="cp-panel-title"><span>Quick Tasks</span></div>
                    <div className="cp-panel-body cp-toolbar">
                      <button className="button" onClick={() => { setTab("links"); setShowLinkForm(true); }}>Create a redirect link</button>
                      <button className="button" onClick={() => setTab("sites")}>Create a website</button>
                      <button className="button" onClick={() => setTab("stats")}>View reports</button>
                    </div>
                  </div>
                  <LinkTable links={links.slice(0, 5)} onChange={changeLink} title="Recent Redirect Links" />
                </>
              )}

              {tab === "links" && (
                <>
                  {showLinkForm && (
                    <form className="cp-panel" onSubmit={createLink}>
                      <div className="cp-panel-title"><span>Create New Redirect</span><button type="button" className="small-button" onClick={() => setShowLinkForm(false)}>Close</button></div>
                      <div className="cp-panel-body">
                        <div className="form-grid">
                          <FormField label="Link name" value={linkForm.title} onChange={(value) => setLinkForm({ ...linkForm, title: value })} placeholder="Main download" required />
                          <FormField label="Custom slug" value={linkForm.slug} onChange={(value) => setLinkForm({ ...linkForm, slug: slugify(value) })} placeholder="download" prefix="/" required help="Letters, numbers, and hyphens. Must be available." />
                          <FormField label="Destination URL" value={linkForm.destination} onChange={(value) => setLinkForm({ ...linkForm, destination: value })} placeholder="https://example.com/page" required full />
                          <FormField label="Password (optional)" type="password" value={linkForm.password} onChange={(value) => setLinkForm({ ...linkForm, password: value })} placeholder="Leave blank for no password" />
                          <FormField label="Total-use limit" type="number" value={linkForm.totalLimit} onChange={(value) => setLinkForm({ ...linkForm, totalLimit: value })} placeholder="Unlimited" />
                          <FormField label="Uses allowed per IP" type="number" value={linkForm.perIpLimit} onChange={(value) => setLinkForm({ ...linkForm, perIpLimit: value })} placeholder="Unlimited" />
                          <FormField label="Cooldown per IP (minutes)" type="number" value={linkForm.cooldownMinutes} onChange={(value) => setLinkForm({ ...linkForm, cooldownMinutes: value })} placeholder="None" />
                          <div className="form-row"><label>Redirect type</label><select className="field" value={linkForm.redirectType} onChange={(event) => setLinkForm({ ...linkForm, redirectType: event.target.value })}><option value="302">302 — Temporary</option><option value="301">301 — Permanent</option></select></div>
                          <FormField label="Starts at (optional)" type="datetime-local" value={linkForm.startsAt} onChange={(value) => setLinkForm({ ...linkForm, startsAt: value })} />
                          <FormField label="Expires at (optional)" type="datetime-local" value={linkForm.expiresAt} onChange={(value) => setLinkForm({ ...linkForm, expiresAt: value })} />
                          <FormField label="Private note" value={linkForm.note} onChange={(value) => setLinkForm({ ...linkForm, note: value })} placeholder="Only you can see this" full />
                          <label className="form-row full"><span><input type="checkbox" checked={linkForm.showWarning} onChange={(event) => setLinkForm({ ...linkForm, showWarning: event.target.checked })} /> Show a destination warning before redirecting</span></label>
                        </div>
                        <div className="form-actions"><button type="button" className="button" onClick={() => setShowLinkForm(false)}>Cancel</button><button className="button button-primary">Create Redirect</button></div>
                      </div>
                    </form>
                  )}
                  <div className="cp-panel">
                    <div className="cp-panel-title"><span>Find Redirects</span></div>
                    <div className="cp-panel-body cp-toolbar">
                      <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search slug, name, or destination" />
                      <button className="button" onClick={() => setShowLinkForm(true)}>New Redirect</button>
                      <button className="button" onClick={() => downloadJson("linkvault-links.json", links)}>Export</button>
                    </div>
                  </div>
                  <LinkTable links={filteredLinks} onChange={changeLink} title={`${filteredLinks.length} Redirect Link${filteredLinks.length === 1 ? "" : "s"}`} />
                </>
              )}

              {tab === "sites" && (
                <div className="cp-panel">
                  <div className="cp-panel-title"><span>WordPress-style Website Maker</span><span className="muted">Create pages, preview, publish, and export</span></div>
                  {sites.length === 0 ? (
                    <div className="cp-panel-body">
                      <div className="notice">Create your first website. It will stay in Draft until you publish it.</div>
                      <SiteCreateForm name={siteName} slug={siteSlug} theme={siteTheme} setName={setSiteName} setSlug={setSiteSlug} setTheme={setSiteTheme} onSubmit={createSite} />
                    </div>
                  ) : (
                    <>
                      <div className="tabs"><button className="active">Pages</button><button>Design</button><button>Settings</button><button onClick={() => { setSites([]); setSelectedSiteId(null); }}>+ New Website</button></div>
                      <div className="site-manager">
                        <aside className="site-list">
                          <b>Your websites</b>
                          <div style={{ height: 9 }} />
                          {sites.map((site) => <button className={`site-list-item ${site.id === selectedSiteId ? "active" : ""}`} key={site.id} onClick={() => { setSelectedSiteId(site.id); setSelectedPageId(site.pages[0]?.id ?? null); }}>{site.name}<br /><small>/{site.slug} · {site.status}</small></button>)}
                          <div style={{ height: 12 }} />
                          <button className="button" onClick={() => { setSites([]); setSelectedSiteId(null); }}>Create another site</button>
                        </aside>
                        <div className="editor-area">
                          {selectedSite && selectedPage ? (
                            <>
                              <div className="cp-toolbar" style={{ marginBottom: 14 }}>
                                <b>{selectedSite.name}</b>
                                <span className={`badge ${selectedSite.status === "published" ? "green" : ""}`}>{selectedSite.status}</span>
                                <a className="button" href={`/site/${selectedSite.slug}`} target="_blank" rel="noreferrer">View site</a>
                                <button className="button" onClick={togglePublish}>{selectedSite.status === "published" ? "Unpublish" : "Publish Website"}</button>
                                <button className="button" onClick={exportHtml}>Export HTML</button>
                              </div>
                              <div className="editor-layout">
                                <div className="editor-fields">
                                  <FormField label="Page title" value={selectedPage.title} onChange={(value) => editSelectedPage("title", value)} />
                                  <FormField label="Page slug" value={selectedPage.slug} onChange={(value) => editSelectedPage("slug", slugify(value))} prefix="/" />
                                  <FormField label="Main heading" value={selectedPage.heading} onChange={(value) => editSelectedPage("heading", value)} />
                                  <div className="form-row"><label>Introduction</label><textarea className="field" rows={3} value={selectedPage.intro} onChange={(event) => editSelectedPage("intro", event.target.value)} /></div>
                                  <div className="form-row"><label>Body text</label><textarea className="field" rows={5} value={selectedPage.body} onChange={(event) => editSelectedPage("body", event.target.value)} /></div>
                                  <FormField label="Button label" value={selectedPage.buttonLabel} onChange={(value) => editSelectedPage("buttonLabel", value)} />
                                  <FormField label="Button URL" value={selectedPage.buttonUrl} onChange={(value) => editSelectedPage("buttonUrl", value)} />
                                  <button className="button button-primary" onClick={savePage}>Save Page</button>
                                </div>
                                <div className="editor-preview">
                                  <div className="preview-bar">Website preview — desktop</div>
                                  <div className="preview-page" style={{ "--site-accent": selectedSite.accent } as React.CSSProperties}>
                                    <div className="preview-site-nav"><b>{selectedSite.name}</b><span>Home &nbsp; About &nbsp; Contact</span></div>
                                    <div className="preview-site-body"><h2>{selectedPage.heading}</h2><p>{selectedPage.intro}</p><p>{selectedPage.body}</p><a>{selectedPage.buttonLabel}</a></div>
                                  </div>
                                </div>
                              </div>
                            </>
                          ) : <div className="empty-state">Select a website and page.</div>}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {tab === "stats" && (
                <>
                  <div className="cp-stats">
                    <div className="cp-stat"><b>{totalClicks}</b><span>Successful visits</span></div>
                    <div className="cp-stat"><b>{totalBlocked}</b><span>Blocked attempts</span></div>
                    <div className="cp-stat"><b>{links.length}</b><span>Redirect records</span></div>
                    <div className="cp-stat"><b>{Math.max(totalClicks - totalBlocked, 0)}</b><span>Net redirects</span></div>
                  </div>
                  <div className="cp-panel"><div className="cp-panel-title">Report Tools</div><div className="cp-panel-body"><p className="muted">Export your redirect list, review per-link totals, and identify links that reach their limits.</p><button className="button" onClick={() => downloadJson("linkvault-report.json", { generatedAt: new Date(), links })}>Download full JSON report</button></div></div>
                  <LinkTable links={[...links].sort((a, b) => b.clicks - a.clicks)} onChange={changeLink} title="Traffic by Redirect" />
                </>
              )}

              {tab === "account" && (
                <div className="cp-panel">
                  <div className="cp-panel-title">Account Information</div>
                  <div className="cp-panel-body">
                    <div className="form-grid">
                      <div className="form-row"><label>Display name</label><input className="field" value={user.name} disabled /></div>
                      <div className="form-row"><label>Email address</label><input className="field" value={user.email} disabled /></div>
                      <div className="form-row full"><label>Account limits</label><div className="notice">You can create many redirect slugs and websites. Slugs must be unique across LinkVault.</div></div>
                    </div>
                    <p className="muted">Account identity and sign-in security are managed by ChatGPT. LinkVault never receives your ChatGPT password.</p>
                    <a className="button" href={signOutPath}>Sign out</a>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}

function LinkTable({ links, onChange, title }: { links: RedirectLink[]; onChange: (id: number, action: "toggle" | "delete") => void; title: string }) {
  return (
    <div className="cp-panel">
      <div className="cp-panel-title"><span>{title}</span></div>
      <div className="cp-table-wrap">
        <table className="cp-table">
          <thead><tr><th>Name and slug</th><th>Destination</th><th>Rules</th><th>Status</th><th>Uses</th><th>Actions</th></tr></thead>
          <tbody>
            {links.length === 0 ? <tr><td colSpan={6} className="empty-state">No redirects found.</td></tr> : links.map((link) => (
              <tr key={link.id}>
                <td><b>{link.title}</b><br /><a className="slug-text" href={`/${link.slug}`} target="_blank" rel="noreferrer">/{link.slug}</a></td>
                <td><span className="muted">{truncate(link.destination, 42)}</span></td>
                <td>{link.passwordHash && <span className="badge">Password</span>}{link.totalLimit && <span className="badge">Limit {link.totalLimit}</span>}{link.perIpLimit && <span className="badge">IP {link.perIpLimit}</span>}{link.expiresAt && <span className="badge">Expires</span>}{link.showWarning && <span className="badge">Warning</span>}{!link.passwordHash && !link.totalLimit && !link.perIpLimit && !link.expiresAt && !link.showWarning && <span className="muted">None</span>}</td>
                <td><span className={`badge ${link.status === "active" ? "green" : "red"}`}>{link.status}</span></td>
                <td>{link.clicks}<br /><small className="muted">{link.blocked} blocked</small></td>
                <td><div className="row-actions"><button className="small-button" onClick={() => navigator.clipboard?.writeText(`${location.origin}/${link.slug}`)}>Copy</button><button className="small-button" onClick={() => onChange(link.id, "toggle")}>{link.status === "active" ? "Pause" : "Enable"}</button><button className="small-button" onClick={() => onChange(link.id, "delete")}>Delete</button></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FormField({ label, value, onChange, type = "text", placeholder = "", required = false, help, full = false, prefix }: { label: string; value: string; onChange: (value: string) => void; type?: string; placeholder?: string; required?: boolean; help?: string; full?: boolean; prefix?: string }) {
  return <div className={`form-row ${full ? "full" : ""}`}><label>{label}</label><div style={{ display: "flex", alignItems: "center" }}>{prefix && <span style={{ padding: "8px", border: "1px solid #aeb8c0", borderRight: 0, background: "#edf1f4" }}>{prefix}</span>}<input className="field" style={{ width: "100%" }} type={type} value={value} placeholder={placeholder} required={required} onChange={(event) => onChange(event.target.value)} /></div>{help && <small>{help}</small>}</div>;
}

function SiteCreateForm({ name, slug, theme, setName, setSlug, setTheme, onSubmit }: { name: string; slug: string; theme: string; setName: (value: string) => void; setSlug: (value: string) => void; setTheme: (value: string) => void; onSubmit: (event: FormEvent) => void }) {
  return <form onSubmit={onSubmit}><div className="form-grid"><FormField label="Website name" value={name} onChange={setName} placeholder="My Website" required /><FormField label="Public site slug" value={slug} onChange={(value) => setSlug(slugify(value))} prefix="/site/" placeholder="my-website" required /><div className="form-row full"><label>Starting theme</label><select className="field" value={theme} onChange={(event) => setTheme(event.target.value)}><option value="classic">Classic Website</option><option value="blog">Simple Blog</option><option value="business">Small Business</option><option value="portfolio">Portfolio</option><option value="blank">Blank Page</option></select></div></div><div className="form-actions"><button className="button button-primary">Create Website</button></div></form>;
}

function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 64);
}
function truncate(value: string, length: number) { return value.length > length ? `${value.slice(0, length)}…` : value; }
function downloadJson(filename: string, value: unknown) { const url = URL.createObjectURL(new Blob([JSON.stringify(value, null, 2)], { type: "application/json" })); const anchor = document.createElement("a"); anchor.href = url; anchor.download = filename; anchor.click(); URL.revokeObjectURL(url); }
function escapeHtml(value: string) { return value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ?? character); }
