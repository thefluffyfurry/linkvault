import Link from "next/link";
import { chatGPTSignInPath, getChatGPTUser } from "./chatgpt-auth";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await getChatGPTUser();

  return (
    <main className="public-page">
      <header className="site-header">
        <div className="page-width header-inner">
          <Link className="brand" href="/">
            <span className="brand-mark">L</span>
            <span>LinkVault</span>
          </Link>
          <nav className="top-nav" aria-label="Main navigation">
            <a href="#features">Features</a>
            <a href="#website-builder">Website Builder</a>
            <a href="#security">Security</a>
            <Link className="button button-small" href={user ? "/dashboard" : chatGPTSignInPath("/dashboard")}>
              {user ? "Open Control Panel" : "Sign in"}
            </Link>
          </nav>
        </div>
      </header>

      <section className="hero-section">
        <div className="page-width hero-grid">
          <div>
            <p className="eyebrow">Redirect links and websites in one place</p>
            <h1>Make short links. Build simple websites. Stay in control.</h1>
            <p className="hero-copy">
              Create as many custom slugs as you need, protect links with rules,
              and build public multi-page websites from a familiar control panel.
            </p>
            <div className="hero-actions">
              <Link className="button button-primary" href={user ? "/dashboard" : chatGPTSignInPath("/dashboard")}>
                Create a free account
              </Link>
              <a className="button" href="#features">View features</a>
            </div>
            <p className="small-note">No credit card required. Sign in is handled securely by ChatGPT.</p>
          </div>

          <div className="classic-window" aria-label="Control panel example">
            <div className="window-title">
              <span>LinkVault Control Panel</span>
              <span className="window-controls">— □ ×</span>
            </div>
            <div className="window-toolbar">
              <button>New Redirect</button>
              <button>New Website</button>
              <button>Reports</button>
            </div>
            <div className="window-body">
              <aside>
                <strong>CONTROL PANEL</strong>
                <a className="active">Home</a>
                <a>Redirect Links</a>
                <a>Website Maker</a>
                <a>Statistics</a>
                <a>Account</a>
              </aside>
              <div className="window-content">
                <h3>Account Overview</h3>
                <div className="mini-stats">
                  <span><b>12</b> active links</span>
                  <span><b>3</b> websites</span>
                  <span><b>248</b> visits today</span>
                </div>
                <table>
                  <thead><tr><th>Slug</th><th>Status</th><th>Uses</th></tr></thead>
                  <tbody>
                    <tr><td>/download</td><td><i className="status-dot" /> Active</td><td>84</td></tr>
                    <tr><td>/discord</td><td><i className="status-dot" /> Active</td><td>51</td></tr>
                    <tr><td>/portfolio</td><td><i className="status-dot paused" /> Paused</td><td>26</td></tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="info-strip">
        <div className="page-width stats-strip">
          <span><b>Unlimited</b> custom slugs</span>
          <span><b>Password</b> protection</span>
          <span><b>Per-IP</b> use limits</span>
          <span><b>Public</b> website publishing</span>
        </div>
      </section>

      <section className="section page-width" id="features">
        <div className="section-heading">
          <p className="eyebrow">Redirect manager</p>
          <h2>More control than a normal short-link service</h2>
          <p>Every account can own lots of independent slugs. You choose the rules for each one.</p>
        </div>
        <div className="feature-grid">
          {[
            ["Custom slugs", "Use memorable paths like /download, /game, or /summer-sale."],
            ["Passwords", "Require a password before a visitor can continue."],
            ["Use limits", "Set a total limit, a per-IP limit, or a cooldown between visits."],
            ["Schedules", "Choose when a link starts, expires, pauses, or redirects somewhere else."],
            ["Redirect types", "Use temporary 302 or permanent 301 redirects when needed."],
            ["Analytics", "See clicks, blocked attempts, referrers, devices, and recent activity."],
            ["QR codes", "Create a printable QR code for any active redirect."],
            ["Safety page", "Optionally show the destination and a continue button before leaving."],
            ["Bulk tools", "Search, tag, duplicate, export, pause, or delete multiple links."],
          ].map(([title, text]) => (
            <article className="feature-box" key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section section-gray" id="website-builder">
        <div className="page-width builder-callout">
          <div>
            <p className="eyebrow">WordPress-style website maker</p>
            <h2>Let people make and publish their own website</h2>
            <p>
              Pick a theme, add pages, edit headings and text, change colors,
              preview the result, and publish it on a public LinkVault address.
              Sites can also be exported as a standard HTML file.
            </p>
            <ul className="check-list">
              <li>Blog, business, personal, portfolio, and blank templates</li>
              <li>Page editor with headings, text, buttons, navigation, and footer</li>
              <li>Draft, preview, publish, unpublish, duplicate, and export controls</li>
              <li>Mobile-ready pages with clean, editable themes</li>
            </ul>
            <Link className="button button-primary" href={user ? "/dashboard?tab=sites" : chatGPTSignInPath("/dashboard?tab=sites")}>
              Open Website Maker
            </Link>
          </div>
          <div className="builder-preview">
            <div className="builder-tabs"><b>Pages</b><span>Design</span><span>Settings</span></div>
            <div className="builder-main">
              <div className="page-list"><b>Pages</b><span className="selected">Home</span><span>About</span><span>Contact</span><button>+ Add page</button></div>
              <div className="page-canvas">
                <small>MY WEBSITE</small>
                <h3>Welcome to my website</h3>
                <p>Click any part of this page to edit the content.</p>
                <button>Learn more</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section page-width security-section" id="security">
        <div>
          <p className="eyebrow">Security and abuse controls</p>
          <h2>Built for public links without giving up control</h2>
        </div>
        <div className="security-list">
          <p><b>Reserved-slug protection:</b> System pages and account routes cannot be taken.</p>
          <p><b>Private editing:</b> Only the signed-in owner can change their redirects and websites.</p>
          <p><b>Limit enforcement:</b> Expiration, password, total-use, and per-IP rules run before redirecting.</p>
          <p><b>Safe destinations:</b> Redirects accept web addresses only and block unsafe URL schemes.</p>
        </div>
      </section>

      <footer className="site-footer">
        <div className="page-width footer-inner">
          <span>© 2026 LinkVault</span>
          <span>Redirect links and website publishing</span>
        </div>
      </footer>
    </main>
  );
}
