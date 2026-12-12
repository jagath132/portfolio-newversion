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
- **Public Vercel project** — The root **vercel.json** builds the portfolio to **dist-portfolio** and includes the API functions. Set **PUBLIC_SITE_URL** to the full public origin to generate canonical URLs, social previews, and a sitemap. Build-time metadata comes from the seed case studies. Rebuild with updated seed data when adding or changing case study previews for crawlers.
- **Standalone Vercel editor** — The editor builds independently to **dist-admin**. Deploy it with **vercel --local-config vercel-admin.json** against the editor project. Configure the same Redis URL, token, and **PORTFOLIO_STORAGE_PREFIX** in both projects so they share published content and images. Editor credentials are needed only where you intend to sign in.

For Vercel publishing, set **UPSTASH_REDIS_REST_URL** and **UPSTASH_REDIS_REST_TOKEN**. Keep these values server-side. Upstash documents the [Redis REST API](https://upstash.com/docs/redis/features/restapi). A single Express instance without Redis writes to **PORTFOLIO_STATE_DIR**, defaulting to **.portfolio-state**. The directory contains the published document and uploaded images. Back it up before migrating storage. **data/portfolio.json** remains the initial content and offline fallback.

## Contact and portfolio content

For server-side email, set **RESEND_API_KEY**, **CONTACT_FROM_EMAIL** on a verified sender domain, and **CONTACT_TO_EMAIL** for the destination inbox. You can also configure **WEB3FORMS_ACCESS_KEY** if Web3Forms has enabled server-side requests for your hosting environment. Test the form against the real inbox after configuration. [Resend sending API](https://resend.com/docs/api-reference/emails/send-email) · [Web3Forms server-side requirements](https://docs.web3forms.com/getting-started/troubleshooting)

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

