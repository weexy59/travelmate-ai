# TravelMate AI

TravelMate AI is a React and TypeScript travel planner with an Express REST API and a PostgreSQL database. The catalog includes 82 destinations across all 28 Indian states, 8 Union Territories, and 18 international countries. Users can explore destinations, build and edit trips, track costs, save favourite places, and keep travel conversations attached to their accounts.

## Run locally

Use Node.js 22 or newer.

```sh
npm ci
cp .env.example .env
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). With an empty `DATABASE_URL`, the server runs embedded PostgreSQL through PGlite and persists data under `.travelmate/postgres`. For a standalone PostgreSQL server, create an empty database, set `DATABASE_URL`, and start the app. Startup creates tables and loads seed data. Seed updates leave edited destinations intact.

To run the built application locally, use `npm run build` and `npm start`. The built app serves the frontend and API from the same origin.

## Configure integrations

Enter secrets in the local `.env` file or in the hosting service's secret manager.

| Variable | Purpose |
| --- | --- |
| `APP_URL` | Browser origin and base URL for sign-in and email links |
| `DATABASE_URL` | External PostgreSQL URL. Required when `NODE_ENV=production` |
| `OPENAI_API_KEY`, `OPENAI_MODEL` | Live streaming assistant. The key stays on the Express server |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google sign-in. Register `<APP_URL>/api/auth/google/callback` as the provider redirect URI |
| `SMTP_URL`, `MAIL_FROM` | Verification, verification resend, and password reset email. With SMTP enabled, password sign-in requires a verified address |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Create an administrator on first startup. Set before the address is registered and use a unique private password of at least 12 characters |
| `TRUST_PROXY` | Number of trusted reverse-proxy hops. Leave empty for direct local access |
| `PGLITE_PATH` | Optional embedded database path for local development |

The OpenAI assistant needs its provider key before it can answer. The itinerary builder uses the local destination catalog and works without AI credentials. The Google and email flows are available once their providers are configured. Maps, nearby places, driving routes, weather, and exchange rates require internet access and depend on OpenStreetMap, Overpass, OSRM, Open-Meteo, and Frankfurter.

Open `/admin/login` for administrator access. Create listings, edit destination data, moderate reviews, and suspend or restore traveller accounts from `/admin`.

## Travel estimates and listings

The example accommodation and restaurant listings are marked as samples. Daily travel budgets are approximate local estimates in INR. In the itinerary editor, use **Print / Save as PDF** for PDF output or **Download offline copy** for an HTML file that can be opened without an internet connection. Publishing a trip link makes that specific itinerary visible to anyone with the link. The owner can turn sharing off from the trip page.

The homepage photos are from Unsplash. Featured imagery includes [Lago di Braies](https://unsplash.com/s/photos/lago-di-braies), [Udaipur](https://unsplash.com/s/photos/udaipur), [Alleppey](https://unsplash.com/s/photos/alleppey), [Kyoto](https://unsplash.com/s/photos/kyoto), and [Bali](https://unsplash.com/s/photos/bali-rice-terraces). Other catalog entries show category illustrations when they lack a photograph.

## Verification

`npm test` runs the journey against a temporary PostgreSQL database. It checks registration and sign-in, language persistence, destination browsing, isolated streaming chat and history, public sharing and group editing, favourites, review moderation, and saved data after restarting the server. The test simulates the OpenAI streaming response.

## Deployment files

The Dockerfile and Railway configuration are included for a future deployment. Build and run with `docker build -t travelmate-ai .` and `docker run --env-file .env -p 3000:3000 travelmate-ai` using a PostgreSQL URL reachable by the container. On Railway, add one app service and one PostgreSQL service, reference the database URL from the app service, set `TRUST_PROXY=1`, and configure provider secrets. The app uses `RAILWAY_PUBLIC_DOMAIN` to infer its HTTPS origin unless `APP_URL` is provided. Railway checks `/api/health` before serving traffic. [Railway PostgreSQL](https://docs.railway.com/databases/postgresql) · [Railway CLI deployment](https://docs.railway.com/cli/up)

On Render, create a Blueprint from a connected repository. The included `render.yaml` defines a Docker web service and a PostgreSQL database in Singapore, connects them through `DATABASE_URL`, and configures the health check. The app uses `RENDER_EXTERNAL_URL` for its public origin. Render's free PostgreSQL instance expires after 30 days. [Render Blueprints](https://render.com/docs/infrastructure-as-code) · [Render free plan](https://render.com/docs/free)

## REST API

Paths below are relative to `/api`. Requests use JSON unless stated otherwise. Authenticated routes use the HTTP-only session cookie from sign-in. Errors use `{"error":"message"}`.

| Area | Routes |
| --- | --- |
| Health and configuration | `GET /health`, `GET /config` |
| Account | `POST /auth/register`, `/auth/login`, `/auth/logout`, `/auth/forgot`, `/auth/resend`, `/auth/reset`, `/auth/verify`; `GET /auth/google`; `GET/PATCH /auth/me` |
| Destinations | `GET /destinations` with search, region, country, budget, category, duration, climate, adventure, travel type, sort, limit and offset; `GET /destinations/:id` |
| External travel data | `GET /destinations/:id/weather`, `/destinations/:id/nearby`, `/geocode?q=…`, `/route?from=lon,lat&to=lon,lat`, `/currency?to=USD` |
| Trips | `POST /planner`, `POST /trips`, `GET/PATCH/DELETE /trips/:id`, `POST /trips/:id/members` |
| Chat | `GET/POST /chats`, `GET/PATCH/DELETE /chats/:id`, `POST /chats/:id/messages`. Replies stream newline-delimited JSON with `delta`, `done`, and `error` event types |
| Favourites and listings | `GET /stays`, `GET /favorites`, `PUT/DELETE /favorites/:id`, `PUT/DELETE /hotel-favorites/:id` |
| Reviews | `GET/PUT /destinations/:id/reviews`, `POST /reviews/:id/report`, `DELETE /reviews/:id` |
| Dashboard | `GET /dashboard`, `POST /notifications`, `PATCH /notifications/:id` |
| Administration | `POST /admin/login`, `GET /admin`, `PATCH /admin/users/:id`, `PATCH /admin/reviews/:id`, `POST /admin/destinations`, `PATCH/DELETE /admin/destinations/:id`, `PUT/DELETE /admin/listings/:type/:id` |

## Current scope

English, Hindi, and Kannada cover the main traveller journey. Some administrator controls, provider errors, category values, and proper names appear in English. In-app reminders are stored with due dates. Collaborative editing uses shared saved itineraries and requires a reload to see edits made elsewhere. Activity-level route distances and live listing availability are unavailable. Public maps and forecasts use the external services listed above.
