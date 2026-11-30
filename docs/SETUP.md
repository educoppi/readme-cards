# Setup: turning on every feature

The site works with **nothing configured**: editor, templates, Rate my profile, Card studio, guides and the .zip
download. Each item below turns on one more feature. All public values go in [`site/config.js`](../site/config.js);
secrets go only in the Cloudflare Worker. A feature whose value is empty stays hidden.

Recommended order: 0 → 1 → 2 → 3 → 6 (they unlock publishing and Pro), then 4, 5, 7 when you have traffic.

---

## 0. Rename the repository and publish the site

1. On GitHub: **Settings → General → Repository name** → `readme-editor`. GitHub redirects the old name, so
   existing workflows with `educoppi/readme-cards@v1` keep working.
2. Locally: `git remote set-url origin https://github.com/educoppi/readme-editor.git`
3. **Settings → Pages → Build and deployment → Source: GitHub Actions**. Every push to `main` deploys the site
   (`.github/workflows/pages.yml`).
4. Release the Action so the new themes work in workflows: create the tag `v1.3.0` and move `v1` to it
   (`git tag v1.3.0 && git tag -f v1 && git push origin v1.3.0 && git push -f origin v1`).
   The current `v1` tag predates the streak card, so this also fixes streak workflows.
5. Optional: once the rename is done, change `ACTION_REF` in `src/readme/project.mjs` and `ACTION` in
   `site/app.js` to `educoppi/readme-editor@v1`.

**Custom domain** (when you buy one): add it in Settings → Pages, then update `siteUrl` in `site/config.js`,
`ALLOWED_ORIGINS` in `worker/wrangler.toml` and the OAuth App URLs below.

## 1. Cloudflare Worker (sign-in, Pro, events)

Free tier is enough. Needs Node.js.

```bash
cd worker
npx wrangler login
npx wrangler kv namespace create PREMIUM      # copy the id into wrangler.toml (kv_namespaces)
npx wrangler deploy                            # prints https://readme-editor.<you>.workers.dev
```

Put that URL in `workerUrl` in `site/config.js`.

## 2. GitHub OAuth App ("Publish to GitHub")

1. GitHub → **Settings → Developer settings → OAuth Apps → New OAuth App**.
2. Homepage URL: your site (`https://educoppi.github.io/readme-editor/`).
   Authorization callback URL: the editor page (`https://educoppi.github.io/readme-editor/editor.html`).
3. Copy the **Client ID** into `githubClientId` (site/config.js) **and** `GITHUB_CLIENT_ID` (worker/wrangler.toml).
4. Generate a client secret and store it in the Worker only:
   `npx wrangler secret put GITHUB_CLIENT_SECRET`, then `npx wrangler deploy`.

The editor asks for `public_repo workflow`: `workflow` is required by GitHub to add files under `.github/workflows/`.

## 3. Pro pack (Lemon Squeezy)

1. Create a Lemon Squeezy store and a product (e.g. "Readme Editor Pro", $5, single payment) with
   **License keys** turned on. Lemon Squeezy is the merchant of record: it charges buyers worldwide and handles taxes.
2. Put the product's checkout link in `checkoutUrl` (site/config.js) and optionally its product id in
   `LEMON_PRODUCT_ID` (worker/wrangler.toml).
3. The pack lives in `premium/pack.json` (**ignored by git**: keep a private backup). Format:
   `premium/pack.example.json`. Upload it to the Worker:
   `npx wrangler kv key put pack --path ../premium/pack.json --binding PREMIUM --remote`
4. After changing the pack, regenerate the public previews: `node scripts/premium-previews.mjs`
   (writes `site/premium/<id>.svg`) and list new templates in `PREMIUM` in `src/readme/templates.mjs`.

## 4. Google AdSense

1. Apply at adsense.google.com with your site URL (the guides and templates pages give it the content AdSense
   asks for; a custom domain usually helps approval).
2. Put your publisher id in `adsense.client` (`ca-pub-…`) and create one ad unit per place:
   `home`, `templates`, `rate`, `guides`. Ads never load in the editor.
3. The build writes `ads.txt` automatically.
4. In AdSense → **Privacy & messaging**, turn on Google's consent message for EU/UK visitors.

## 5. Newsletter (Buttondown)

Create a free Buttondown account and put the username in `buttondownUser`. Signup forms appear on the home page,
templates, Rate my profile, the footer and the Pro dialog.

## 6. Analytics

- **Page views**: Cloudflare dashboard → Web Analytics → add site → copy the token into `cfAnalyticsToken`.
  Cookie-free, so no consent banner is needed for it.
- **Product events** (block added, theme, template, export, publish, rate score, Pro): sent to the Worker's
  Analytics Engine dataset `readme_editor_events`. Query them in the Cloudflare dashboard (Analytics Engine SQL),
  e.g. `SELECT blob1 AS event, count() FROM readme_editor_events GROUP BY event`.

## 7. Support links

`sponsorUrl`, `kofiUrl`, `customOrderUrl` ("Custom README, made for you") and `youtubeUrl` show up in the footer
(and the custom order band on the home page) as soon as they have a value.

---

### Local development

```bash
node scripts/serve.mjs          # http://localhost:4173
node --test                     # unit tests
node scripts/build-site.mjs     # production build in _site/
```
