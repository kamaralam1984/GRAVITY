---
name: deploy
description: Commit, push and deploy KVL Track (kvltrack.kvlbusinesssolutions.com) from the GRAVITY repo's main branch to the Hostinger VPS, then verify it live. Use whenever the user asks to deploy, ship, release or "live karo" any website/backend change of this project.
---

# Deploy KVL Track (GRAVITY repo → VPS)

## Rules (the owner's standing instruction)
- **Only this repo:** `https://github.com/kamaralam1984/GRAVITY.git`, local clone
  `/Volumes/Macintosh HD 1/Users/kvl/gravity/GRAVITY`. Never deploy from any other repo, folder or copy
  (not from `/Users/kvl/KVL-Sites/kvltrack`, which is the Mac standby copy, and not from a branch).
- **Only `main`:** every deploy is: commit on `main` → `git push origin main` → deploy that exact commit.
  If work was done on another branch, fast-forward/merge it into `main` first.
- **Never edit code on the VPS.** The VPS checkout must always equal `origin/main`.
- **Do NOT run `deploy.sh`.** It uses `docker-compose.prod.yml` (Postgres). Production runs
  `/var/www/kvltrack/docker-compose.yml` (SQLite in the `kvltrack_sqlite_data` volume).
- Do not touch other projects on the VPS (8rupiya, aapkaplot, kvl-*, restro-*, vidyt, ...) or nginx/cloudflared.
- Pushing `main` also triggers `.github/workflows/flutter.yml` (rebuilds the "latest" APK release). Say so.

## Facts
| | |
|---|---|
| VPS | `ssh hostinger` (187.127.148.237), app dir `/var/www/kvltrack` |
| Containers | `kvltrack-backend` (FastAPI :8000), `kvltrack-frontend` (Next.js :3020); code is baked into the images |
| Database | SQLite `/var/lib/docker/volumes/kvltrack_sqlite_data/_data/gravity.db` |
| Public path | Cloudflare tunnel `kvl-kvltrack` → nginx 127.0.0.1:13020 (`/api/*` → backend with `/api` stripped) |
| Mac hot standby | pm2 `kvltrack-standby` (`/Users/kvl/KVL-Sites/bin/standby-controller.sh`) mirrors backend code + DB every 60 s and the frontend image every 10 min. Nothing to do for it, never deploy into it. |

## Steps

### 1. Local: test, commit, push `main`
```bash
cd "/Volumes/Macintosh HD 1/Users/kvl/gravity/GRAVITY"
git checkout main && git pull --ff-only origin main
# backend sanity (venv exists in website/backend/venv, Python 3.12)
for f in $(git diff --name-only HEAD -- 'website/backend/*.py'); do website/backend/venv/bin/python -m py_compile "$f"; done
git add <changed files>        # never add .env, *.db, venv, node_modules
git commit -m "<type(scope): summary>"   # end with the Co-Authored-By line from the session's attribution reminder
git push origin main
SHA=$(git rev-parse --short HEAD)
```

### 2. VPS: safety net (backup + rollback tags)
```bash
ssh hostinger "D=/var/lib/docker/volumes/kvltrack_sqlite_data/_data; \
  python3 -c \"import sqlite3;s=sqlite3.connect('file:\$D/gravity.db?mode=ro',uri=True);d=sqlite3.connect('/root/kvltrack-before-deploy-$SHA.db');s.backup(d);d.close()\" && \
  cd /var/www/kvltrack && PREV=\$(git rev-parse --short HEAD) && echo \"rollback=\$PREV\" && \
  docker tag kvltrack-backend:latest kvltrack-backend:rollback-\$PREV && \
  docker tag kvltrack-frontend:latest kvltrack-frontend:rollback-\$PREV"
```

### 3. VPS: update code to `origin/main`
```bash
ssh hostinger 'cd /var/www/kvltrack && git fetch -q origin main && git checkout -q main && git reset -q --hard origin/main && git log --oneline -1'
```
The commit printed must equal `$SHA`. (`git reset --hard` is safe here only because the VPS never holds its own edits; untracked folders are left alone.)

### 4. VPS: build, then swap containers (site stays up during the build)
Run the build in the background; it takes a few minutes (Next.js build).
```bash
ssh hostinger 'cd /var/www/kvltrack && docker compose build backend frontend'
ssh hostinger 'cd /var/www/kvltrack && docker compose up -d --no-deps --no-build backend && docker compose up -d --no-deps --no-build frontend'
```
Only rebuild what changed (backend-only change → `build backend` / `up ... backend`).
Wait until `docker inspect -f '{{.State.Health.Status}}' kvltrack-backend` is `healthy`.
The swap causes a few seconds of 502; the Mac standby only takes over after ~60 s of failures, so it will not trigger.

### 5. Verify live
```bash
H=https://kvltrack.kvlbusinesssolutions.com
for p in / /login /pricing /ai-guardian /live-tracking; do curl -s -o /dev/null -w "$p %{http_code}\n" $H$p; done
curl -s $H/api/health                                          # {"status":"ok"}
curl -s -o /dev/null -w "%{http_code}\n" $H/families/2/members  # must be 401 (no login)
```
Also test the feature that was changed with a real login (test account `kamaralampatna@gmail.com`, never the
owner's real family data), and check `ssh hostinger 'docker logs --since 5m kvltrack-backend 2>&1 | grep -E "Traceback|Error" | grep -v Redis'` is empty.

### 6. Report
Commit SHA, what was rebuilt, test results, backup file and rollback tag.

## Rollback
```bash
ssh hostinger 'cd /var/www/kvltrack && docker tag kvltrack-backend:rollback-<PREV> kvltrack-backend:latest && \
  docker tag kvltrack-frontend:rollback-<PREV> kvltrack-frontend:latest && \
  docker compose up -d --no-deps --no-build backend frontend'
```
Then `git revert` the bad commit on `main` locally, push, and deploy again so the VPS checkout equals `origin/main`.
Restore the DB from `/root/kvltrack-before-deploy-<SHA>.db` only if the deploy damaged data (stop the backend first).
