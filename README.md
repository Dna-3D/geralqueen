# Geralqueen International School

A multipage school portal and marketing site. `client/` contains the React/Vite application (Home, About, login, results, and role-protected dashboards); `server/` contains the Express API, Neon database access, Cloudinary upload, and Flutterwave payment/webhook logic. One Vercel project builds both as Services and routes them on the same domain.

## Local development

1. Use Node.js 20+ and run `npm install` from the repository root.
2. Copy `server/.env.example` to `server/.env` and set your Neon URL, a 32+ character JWT secret, staff invite code, and Cloudinary credentials. Flutterwave is disabled by default; leave `FLW_ENABLED=false` to keep portals available without payment configuration, or set it to `true` and provide its secret key and webhook hash to enable PIN purchases. The API defaults to port `5000`.
3. Copy `client/.env.example` to `client/.env`. Flutterwave checkout is disabled by default; set `VITE_FLW_ENABLED=true` and `VITE_FLW_PUBLIC_KEY` to enable it after enabling the server integration. Keep `VITE_PIN_PRICE` aligned with server `PIN_PRICE`. Optionally set `VITE_SITE_URL` to the canonical production origin; the school address and phone in this example are the school's supplied contact details.
4. Apply the schema with `npm run migrate --workspace server`.
5. In separate terminals, run `npm run dev:server` and `npm run dev`. Vite proxies `/api/*` to `http://localhost:5000`.

`FLW_SECRET_HASH` is the current webhook hash setting. `FLW_WEBHOOK_HASH` is accepted as a backwards-compatible alias. `FLW_REDIRECT_URL` is optional: locally it defaults to the student portal, and on Vercel it is derived from the deployment URL.

## Vercel Services deployment checklist

1. **Configure environment variables.** In Vercel Project Settings → Environment Variables, set server-only `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `STAFF_INVITE_CODE`, `PIN_PRICE`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`. Flutterwave remains disabled unless `FLW_ENABLED=true`; then also set `FLW_SECRET_KEY` and `FLW_SECRET_HASH`. Set client build variables `VITE_FLW_ENABLED=false`, `VITE_PIN_PRICE`, `VITE_SCHOOL_ADDRESS`, and `VITE_SCHOOL_PHONE`; only when enabling checkout, set `VITE_FLW_ENABLED=true` and `VITE_FLW_PUBLIC_KEY`. Optionally set `VITE_SITE_URL` to the canonical production origin. Never prefix server secrets with `VITE_`. Run the migration once against the production Neon database with `npm run migrate --workspace server`.
2. **Deploy the repository root as one Vercel project with Services enabled.** `vercel.json` builds `client/` as Vite and `server/` as Express. The `/api/*` rewrite exposes the server service under the API prefix; the client service receives other public paths and rewrites SPA routes to `index.html`.
3. **When enabling Flutterwave**, configure its webhook URL as `https://<domain>/api/pins/webhook` and enter the same secret hash configured as `FLW_SECRET_HASH`. The app checks `verif-hash` and independently verifies each transaction with Flutterwave before issuing a PIN.

Use `vercel dev` from the repository root to run the Services together and test the rewrites. The client calls `/api/*` on the shared domain from the browser; it does not make a private service-to-service call, so no Vercel service binding is needed. The webhook uses Express's JSON parser for the event payload and the `verif-hash` header for authentication. Passport uploads are held in memory and sent directly to Cloudinary. CSV imports are parsed in memory, and report cards are generated in-browser with print-to-PDF; no user uploads or generated reports are written to the deployment filesystem.

## CSV result import

The staff workspace accepts a UTF-8 CSV with headers `admission_no,term,session,section,subject,ca1,ca2,exam,days_opened,present,absent`. Use one row per subject. Imported results remain drafts until reviewed and published.
