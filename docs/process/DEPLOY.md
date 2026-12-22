# Docker image, Coolify and the public test link

Owner 2026-12-22. The image is a Vite build served by nginx on port 80 (`Dockerfile`, `nginx.conf`, `.dockerignore`).

## Run it locally

```bash
docker build -t shoomla-front .
docker rm -f shoomla-front   # only when an old one runs
docker run -d --name shoomla-front --restart unless-stopped -p 127.0.0.1:8080:80 shoomla-front
```

## Build arguments

Vite writes them into the JS, so a change needs a new build, not a restart.

| Argument            | Default (demo)          | Real backend                                              |
| ------------------- | ----------------------- | --------------------------------------------------------- |
| `VITE_API_MOCKING`  | `true` (MSW, demo data) | `false`                                                   |
| `VITE_API_BASE_URL` | `http://localhost:3000` | the site's own origin, for example `https://<app-domain>` |

The demo needs HTTPS (or localhost): service workers and `crypto.randomUUID` do not exist on a plain `http://` domain.
For the real backend the API must answer under the app's own domain (`/v1`), because its CORS refuses calls with
cookies from another origin (`vite.config.ts`, `server.proxy`). Not set up or tested yet.

## Coolify

New application from the Git repository, build pack «Dockerfile», location `/Dockerfile`, exposed port `80`, an
`https://` domain. Change the two variables above as build variables. Not tested on a Coolify server yet.

## Public test link (Cloudflare quick tunnel)

When the owner asks for a tunnel link, it always serves the built app (the container on 8080), never the dev server.
Build and run the image as above, then:

```bash
cloudflared tunnel --no-autoupdate --url http://127.0.0.1:8080
node scripts/tunnel-check.mjs https://<name>.trycloudflare.com   # sign-in, deep route, 1280 / 390; then send the link
```

- No account needed. The link changes at every start and dies with the process or the PC. At most 200 requests at once,
  no uptime guarantee, for tests only (Cloudflare docs).
- A new link can take 2 - 22 minutes to resolve (error 1016 / 530 until then): a known Cloudflare delay since 2026-12-15
  (cloudflared issue #1835). Keep the process running and wait; a new tunnel starts the wait again. The
  owner chose to stay with this quick link, no named tunnel on `shoomla.az` (2026-12-22).
- Anyone with the link can open it. The mock data lives in each visitor's own browser: nobody sees another's entries.
