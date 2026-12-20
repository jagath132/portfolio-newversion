# Jagath R. portfolio

React and TypeScript portfolio, editor, and APIs for case studies, profile updates, and contact inquiries.

## Local setup

Use Node.js 22 or later with npm.

~~~sh
npm ci
cp .env.example .env
npm run dev
~~~

On Windows PowerShell, use **Copy-Item .env.example .env** for the copy step. The public site is at **http://127.0.0.1:3000/** and the editor is at **http://127.0.0.1:3000/admin**. npm scripts can be run as **npm.cmd** if PowerShell blocks its npm script shim.

Set a unique **ADMIN_PASSCODE** (at least 12 characters) and a separate **ADMIN_SESSION_SECRET** (at least 32 characters). Generate each value independently, for example with **node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"**. The settings are needed for editor sign-in. The seed is served automatically in development and before the first publish.

For a loopback-only development server, `PORTFOLIO_LOCAL_ADMIN=1` in the local `.env` allows a passcode of four or more characters. The session secret still requires at least 32 characters.

## Production

- **Single Express server** — Run **npm run build** and **npm start** from the project directory. It serves the portfolio, **/admin**, and the API together. Use one process with persistent disk for file storage, or configure Redis when running multiple instances. Set **PORT** and **HOST** for the deployment. Behind HTTPS termination, set **TRUST_PROXY=1** only when the proxy controls the forwarded protocol header.

### Deploying both Vercel projects from GitHub

Use the repository root (`./`) and the Vite preset for both projects so each includes the functions in `api/`. In each project's **Settings → Build and Deployment**, set the following overrides.

| Project | Build Command | Output Directory |
| --- | --- | --- |
| Public portfolio | `npm run build:portfolio` | `dist-portfolio` |
| Admin studio | `npm run build:admin` | `dist-admin` |

Keep the build command and output directory out of the shared `vercel.json`. Values there override both dashboards. The shared install command is `npm ci --include=dev`. With Vite defaults, `vercel-build` builds the public site into `dist`. The separate `vercel-admin.json` is for CLI deployments using `vercel --local-config vercel-admin.json`.

Set `ADMIN_PASSCODE` (12 or more characters) and a separate random `ADMIN_SESSION_SECRET` (32 or more characters) on the admin project. Use the same Upstash database and `PORTFOLIO_STORAGE_PREFIX` (default `portfolio`) for both projects. Deploy both from the updated commit. The editor opens at the root of the admin domain.

Set `PUBLIC_SITE_URL` to the portfolio origin for canonical URLs, social previews and a sitemap. The standalone editor uses this URL for **View published site** and defaults to `https://jagathrdev.vercel.app`. Rebuild the public site with updated seed data when changing previews for crawlers.

For Vercel publishing, set **UPSTASH_REDIS_REST_URL** and **UPSTASH_REDIS_REST_TOKEN**. Keep these values server-side. Upstash documents the [Redis REST API](https://upstash.com/docs/redis/features/restapi). A single Express instance without Redis writes to **PORTFOLIO_STATE_DIR**, defaulting to **.portfolio-state**. The directory contains the published document and uploaded images. Back it up before migrating storage. **data/portfolio.json** remains the initial content and offline fallback.

## Contact and portfolio content

Set `WEB3FORMS_ACCESS_KEY` on the public portfolio project and redeploy. The contact API checks the form settings, input, honeypot and rate limit, then returns the [public Web3Forms form ID](https://docs.web3forms.com/getting-started/faq). The [browser submits directly to Web3Forms](https://docs.web3forms.com/getting-started/troubleshooting). The form keeps the draft until the provider confirms acceptance.

For [Resend](https://resend.com/docs/api-reference/emails/send-email), set `RESEND_API_KEY`, `CONTACT_FROM_EMAIL` on a verified sender domain, and `CONTACT_TO_EMAIL` for the destination inbox. These values stay on the server. If `RESEND_API_KEY` is set, the API uses Resend exclusively to avoid duplicate messages.

The portfolio shows project details in a modal. Existing project URLs open the corresponding modal. Update the profile and project details in the admin dashboard, including links and image URLs. To regenerate the PDF available at **/jagath-r-resume.pdf**, install Chromium with **npx playwright install chromium** and run **npm run build:resume**.

**Save Changes** sends the draft and its last known revision to the API. If another editor already saved a newer revision, the draft stays open. Hover over **Save failed** to read the error before refreshing.

## Verification

~~~sh
npm run lint
npm test
npm run build:admin
npm run build:portfolio
npm run build
npx playwright install chromium
npm run test:e2e
~~~

The browser tests launch the production server with a temporary data directory and test account. Contact delivery is mocked in the test suite. The API health check is available at **/api/health** on the Express server.

