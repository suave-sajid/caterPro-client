# CaterPro web

The CaterPro frontend uses Next.js and the CaterPro API.

## Local development

1. Configure the API in `caterpro-api` and start it on port `5000`.
2. Set up the web app environment from `.env.example` (keep actual credentials in an ignored local env file).
3. Run `npm install` and `npm run dev`.
4. Open `http://localhost:3000`.

`NEXT_PUBLIC_API_BASE_URL` is the absolute base URL for the API, including its
version prefix, for example `http://localhost:5000/api/v1`. Next.js embeds
`NEXT_PUBLIC_*` values into browser assets at build time, so production
deployments must set the production API URL before building the frontend.

Set `BETTER_AUTH_URL` and `BETTER_AUTH_TRUSTED_ORIGINS` to the deployed web
origin(s). Configure the API's `CORS_ORIGIN` to allow those same frontend
origins. Keep database and auth secrets server-side; never add a secret to a
`NEXT_PUBLIC_*` variable.

For Google sign-in, add
`<BETTER_AUTH_URL>/api/auth/callback/google` as an authorized redirect URI in
Google Cloud and configure the Google OAuth client ID and secret in the web
server environment.
