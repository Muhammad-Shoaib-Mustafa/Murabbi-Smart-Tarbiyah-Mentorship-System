# Deploying Murabbi

This guide takes Murabbi from the local demo to a server real students can use. The choices of hosting, domain, database provider, AI provider and email provider are yours; each step says what you need from them.

## 1. What you need

| Item | Why | Examples |
| --- | --- | --- |
| A Linux server or container host | Runs the API and serves the site | Any VPS with Docker, Render, Railway, AWS, Azure |
| A domain name | Students open the site here; needed for HTTPS | `murabbi.youruniversity.edu` |
| MongoDB 6 or newer with backups | Stores all data | MongoDB Atlas (managed, automatic backups) or the bundled container |
| An AI key | Real AI Mentor and AI Psychiatrist answers | Google Gemini (`GEMINI_API_KEY`) or OpenAI (`OPENAI_API_KEY`) |
| SMTP email | Verification codes, password resets, session emails | Gmail app password, SendGrid, Mailgun, the university mail server |

Without an AI key the chat still works with built-in supportive replies. Without SMTP nobody can verify a new account, so email is required for production.

## 2. Configure

1. Copy `deploy/production.env.example` to `deploy/production.env` and fill it in. This file is ignored by git; never commit it.
2. Generate `JWT_SECRET` and `CHAT_ENCRYPTION_KEY` with:
   ```bash
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
   Keep `CHAT_ENCRYPTION_KEY` safe and never change it later: stored chats can only be read with the same key.
3. Set `FRONTEND_URL` to the exact public address, for example `https://murabbi.youruniversity.edu`. Only this origin can call the API from a browser.
4. Set `ADMIN_EMAIL` and a strong `ADMIN_PASSWORD`. Signing in as Admin with them creates the first administrator. Remove both lines after that first sign-in.

The server checks this configuration when it starts. In production it refuses to start with a missing or weak `JWT_SECRET`, a missing `FRONTEND_URL`, or a weak `ADMIN_PASSWORD`, and it logs a warning when SMTP or AI keys are missing.

## 3. Run with Docker Compose

The repository includes `docker-compose.yml` with three services: MongoDB, the API, and the frontend (nginx serving the built React app and forwarding `/api` and `/socket.io` to the API).

```bash
# Password for the bundled MongoDB (letters and numbers only, or URL-encode it)
echo "MONGO_ROOT_PASSWORD=$(node -e "console.log(require('crypto').randomBytes(24).toString('hex'))")" > .env

docker compose up -d --build
docker compose exec backend npm run db:setup     # collections and indexes
```

The site is then on port 8080 of the server. MongoDB is not published outside the Docker network.

To use MongoDB Atlas instead, delete the `MONGO_URI` line from the `backend` service in `docker-compose.yml`, put your Atlas connection string in `deploy/production.env`, and remove the `mongo` service.

Without Docker: run `npm ci --omit=dev` and `node server.js` in `Murabbi-Backend` under a process manager such as systemd or PM2, build the frontend with `VITE_API_BASE_URL=/api npm run build`, and serve `frontend/dist` with the rules in `frontend/nginx.conf`.

## 4. Turn on HTTPS

Always serve Murabbi over HTTPS: it carries passwords, session tokens and private conversations.

- **Simplest:** put [Caddy](https://caddyserver.com) in front of port 8080. It gets and renews certificates automatically:
  ```
  murabbi.youruniversity.edu {
    reverse_proxy 127.0.0.1:8080
  }
  ```
- **On a platform (Render, Railway, a cloud load balancer):** HTTPS is provided; point it at the frontend container.
- **nginx on the host:** use certbot (`certbot --nginx`) and proxy to `127.0.0.1:8080`.

The API sends HSTS headers in production, and `TRUST_PROXY=1` (set in `docker-compose.yml`) makes rate limits use the real client address. If you add another proxy layer, raise `TRUST_PROXY` to the number of proxies.

## 5. Before opening to students

- Do not run `npm run db:seed` on the production database. It refuses to run when `NODE_ENV=production`.
- If demo data was ever loaded, remove it: `docker compose exec backend npm run db:remove-demo`. This deletes only accounts ending in `.demo@murabbi.com` and their records.
- Sign in as the administrator and open **System Settings**: set the institution name, the crisis helplines for your university (the defaults are Pakistan national numbers), the weekly session limit, risk thresholds and chat retention.
- Send yourself a test sign-up to confirm verification emails arrive.

## 6. Backups

- **MongoDB Atlas:** turn on continuous backups (cloud backup) for the cluster and test a restore once.
- **Bundled MongoDB:** schedule a daily dump and copy it off the server, for example:
  ```bash
  docker compose exec -T mongo sh -c 'mongodump --archive --gzip -u "$MONGO_INITDB_ROOT_USERNAME" -p "$MONGO_INITDB_ROOT_PASSWORD" --authenticationDatabase admin' > murabbi-$(date +%F).archive.gz
  ```
  Restore with `mongorestore --archive --gzip` the same way.
- Keep a copy of `deploy/production.env` in a password manager. Losing `CHAT_ENCRYPTION_KEY` makes stored chats unreadable.

## 7. Logs and monitoring

- In production the API writes one JSON line per request and per error to standard output (`docker compose logs -f backend`). Each response carries an `X-Request-Id` header that appears in the matching log line, so a reported problem can be traced. Request bodies, passwords and tokens are never logged.
- Point an uptime monitor (UptimeRobot, Better Stack, your host's health checks) at `https://your-domain/api/health`. It returns 503 when the database is unreachable.
- To collect errors centrally, forward the container logs to your log service (most hosts do this automatically) and alert on lines with `"level":"error"`.

## 8. Security features already in place

- HTTPS-only headers in production (HSTS), strict security headers on the API and the site, no `X-Powered-By`.
- CORS limited to `FRONTEND_URL`.
- Rate limits on the whole API, on failed sign-ins per email, on sign-ups and verification codes, on password resets and on the AI chat.
- Request bodies containing MongoDB operators are rejected.
- One password policy everywhere: 8 to 128 characters with upper and lower case letters, a number and a symbol. Passwords are hashed with bcrypt.
- Session tokens use HS256 only, expire after `JWT_EXPIRES_IN`, and stop working when the password is changed or the account is suspended or deleted.
- AI chats are encrypted at rest (AES-256-GCM) and deleted automatically after the retention period.
- Containers run as non-root users; MongoDB is not exposed outside Docker.

## 9. Updating

```bash
git pull
docker compose up -d --build
docker compose exec backend npm run db:setup
```

Run the tests on a development machine before deploying: `cd Murabbi-Backend && npm test` (needs a local MongoDB).
