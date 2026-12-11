# Portfolio

One-page portfolio at https://grobolsek.com: Vue 3, Vite, Tailwind CSS 4 and Lucide icons, prerendered at build
time and served by nginx, published through a Cloudflare Tunnel. Design system and checks from taste-skill
(`frontend/public/kit/`).

## Develop

```bash
cd frontend
npm install
npm run dev
```

## Change the content

Everything the page says is in `frontend/src/content.js`: projects, skills (with `learning: true` for the
greyed ones), work, education, the About lines and the age (worked out from the birth date).

- **Photographs:** every picture slot is a grey box until it has a photo. Put yours in `frontend/public/img/` and set
  `src: '/img/<file>'` on its entry in `photos` (or on a project's `image`). Pictures are landscape; they keep their
  tilt, fade into the page and glow with their own colours; `position` picks the part of a tall photo that shows.
- **Portrait:** stands in front of the circle with its head above the edge. That needs a PNG with the background
  removed (`cutout: true`); a normal photo works with `cutout: false` and is cropped into the circle.
- **Pentest report:** the PDF lives in `frontend/src/docs/`; the project shows its first page and links to it.
- **Theme:** follows the system until a visitor picks one with the toggle; the dark palette is in `index.html`.

## Run locally with Docker

```bash
docker compose up --build          # http://localhost:8080 (this machine only)
```

## Publish on grobolsek.com (Cloudflare Tunnel)

The site runs in Docker next to `cloudflared`, which connects out to Cloudflare; Cloudflare serves the domain over
HTTPS. No ports are opened on the server.

1. **Cloudflare, once:** Zero Trust > Networks > Tunnels > your tunnel > Public Hostname > Add:
   hostname `grobolsek.com`, service type `HTTP`, URL `frontend:80`. Add `www.grobolsek.com` the same way if you
   want it. If Cloudflare says a record already exists, delete the old **A** record for that name under DNS first
   (leave the mail records alone).
2. **Server:** copy the tunnel's token (the long string in its "Install connector" command) into `.env`:
   ```bash
   cp .env.example .env               # then set TUNNEL_TOKEN=...
   docker compose -f compose.yaml -f compose.tunnel.yaml up -d --build
   ```
3. **Updates:** `git pull`, then the same `docker compose ... up -d --build`.

If `cloudflared` already runs on the server as a system service instead, skip the tunnel compose file: run
`docker compose up -d --build` and point the public hostname at `http://localhost:8080`.

The Caddy setup (`compose.https.yaml`) is the alternative for a server with ports 80 and 443 open and no tunnel.

## Health check

nginx answers `GET /healthz` with `200 ok`. Docker checks it every 30 seconds (`docker compose ps` shows
`healthy`), and `cloudflared` or Caddy start only once the site is healthy. Point an outside uptime monitor
(UptimeRobot, Better Stack, Uptime Kuma) at `https://grobolsek.com/healthz` to get told when the site is down.

## Analytics (Umami, self-hosted)

`compose.analytics.yaml` adds [Umami](https://umami.is) and its Postgres. It counts visitors and unique visitors
without cookies, so no consent banner is needed. On top of page views, `frontend/src/analytics.js` records:

- **View `section`:** once per visit, when a section (projects, skills, work, education, about, contact)
  crosses the middle of the screen.
- **Open `project`:** a project row opened.
- **Click `label`:** every link and button (CV, GitHub, Email me, project links, nav, theme toggle), with its
  `href` and the part of the page it was in. Set `data-track="Name"` on an element to name its event yourself.

The page loads the tracker from its own origin (`/stats/s.js`, proxied by nginx), so only the dashboard needs a
hostname. The tracker runs only on grobolsek.com, so local runs aren't counted.

1. In `.env` set `UMAMI_APP_SECRET` and `UMAMI_DB_PASSWORD` (`openssl rand -hex 32` each).
2. Cloudflare: add a Public Hostname `stats.grobolsek.com` -> `HTTP` `umami:3000`. You can also put a Cloudflare
   Access policy in front of it.
3. `docker compose -f compose.yaml -f compose.tunnel.yaml -f compose.analytics.yaml up -d --build`
4. Open stats.grobolsek.com, log in as `admin` / `umami` (it makes you change the password), then go to
   Settings > Websites > Add `grobolsek.com`. Copy its Website ID into `.env` as `UMAMI_WEBSITE_ID`.
5. Run the same `up -d --build` again, so the page is built with the tracker.

The results are on the dashboard: Visitors (unique), Visits and Views on the overview, and Events for the sections,
projects and clicks (open an event to see its `href` and `place` breakdown).
