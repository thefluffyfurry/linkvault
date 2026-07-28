# LinkVault

LinkVault is a public redirect-link manager and WordPress-style website builder.

## Features

- Accounts with many independent custom slugs
- Password-protected redirects
- Total-use, per-IP, cooldown, start-time, and expiration rules
- 301 and 302 redirects
- Safety warning pages and redirect analytics
- Website themes, page editing, drafts, publishing, preview, and HTML export
- Public user websites
- Cloudflare D1 persistence and Sign in with ChatGPT

## Live website

https://linkvault-redirects.brycenmadren.chatgpt.site

## Development

```bash
npm install
npm run dev
```

The app uses the OpenAI Sites Vinext starter. Its hosted database binding is configured as `DB` in `.openai/hosting.json`.

## Checks

```bash
npm run lint
npm run build
```
