# Journal

A short log of problems I hit while building this repo, and what I learned.

## 2026-12-05: My own generator wasn't ready for Kubernetes

### What broke

I generated the app with NestOps. It ran fine on my laptop, but a lot of it would break or be unsafe in a cluster:

- Logs went to rotating files. Kubernetes only collects what the container writes to stdout.
- TypeORM had `synchronize: true` and there were no migrations, so the app changed the database schema by itself on every start.
- There were no health routes for the probes.
- A header check returned 405 outside development when a request had no language or time zone header. Kubelet probes don't send those headers, so the pod would never become Ready.
- TLS to the database was switched on by `NODE_ENV`, with certificate checks turned off.
- The e2e test from the template was broken, and `npm run lint:check` failed with 19 errors in the generated code.

### How I found the cause

A code review of the generated app before the first deploy. The review checked it against what a pod needs: logs on stdout, probes that work, a schema that only changes through migrations, and verified TLS to the database.

### Fix

- JSON logs to stdout with Winston, file rotation removed.
- `synchronize` is off unless `DATABASE_SYNCHRONIZE=true`. The schema comes from TypeORM migrations, and `migration:generate --check` shows the entity and the migration match.
- `/health/live`, and `/health/ready` that pings the database.
- The header check falls back to `en` and `Africa/Cairo` when the headers are missing.
- TLS is switched on by `DATABASE_SSL=true` and always checks the certificate, with an optional CA file, so the app can trust the CloudNativePG CA later.
- The e2e tests run against a real Postgres. Lint passes after fixing the types. I didn't change the lint rules.

### Lesson

"It runs on my laptop" says very little about whether an app is ready for Kubernetes. These are generator defaults, so every project NestOps makes starts with the same problems.

## 2026-12-05: Error responses showed internal details

### What broke

The global exception filter from the template sent the raw message of unknown errors to the client. For a unique key error (Postgres code 23505) it sent the Postgres detail text, which includes the value that already exists. This happened in every environment. My own `/health/ready` route had the same problem: its 503 response included the database error text, so a client could see things like the database address.

### How I found the cause

An automated security check flagged the filter, and a code review found the same problem in my health route.

### Fix

Outside development, unknown errors return "Internal server error", and the 23505 detail and the details of any 5xx response are hidden. The full error still goes to the logs. Unit tests cover it.

### Lesson

For each kind of error, I check what the client gets back in production mode. The logs can keep the details.

## 2026-12-05: The rate limit would see every user as one

### What broke

The app has a rate limit per client IP. Once the app runs behind Traefik, every request will come from Traefik's IP, so all users would share one limit.

### How I found the cause

Code review.

### Fix

A new setting, `TRUST_PROXY_HOPS`. It's 0 (off) by default, and the Deployment will set it to 1 because Traefik is one hop. Express then takes the client IP from `X-Forwarded-For`. Setting `trust proxy` to `true` would let a client fake its IP by sending its own `X-Forwarded-For`.

### Lesson

Anything that uses the client IP needs to know how many proxies sit in front of the app.

## 2026-12-05: kind switched my kubectl context

### What broke

`kind create cluster` sets the new cluster as the current kubectl context in `~/.kube/config`, and it has no flag to turn that off. I also work with real clusters, so after `mise run up` my next plain `kubectl` command would go to a different cluster than I expected.

### How I found the cause

Review of `scripts/up.sh`, then `kind create cluster --help` to confirm there is no flag for it.

### Fix

`up.sh` saves the current context before it creates the cluster and switches back right after. Every `kubectl` and `flux` call in the scripts passes `--context kind-<name>`, so they never depend on the current context.

### Lesson

Scripts should name the cluster on every call and leave the user's current context alone.

## 2026-12-05: `set -e` didn't catch a failed `openssl`

### What broke

`up.sh` created the API key Secret with `--from-literal=APP_API_KEY="$(openssl rand -hex 32)"`. If `openssl` fails inside an argument like that, `set -e` doesn't stop the script. kubectl would create the Secret with an empty key, and because the script only creates the Secret when it's missing, every later run would keep the empty key.

### How I found the cause

Review, and this one-line test:

```bash
bash -c 'set -euo pipefail; printf "[%s]\n" "--from-literal=K=$(false)"; echo reached'
```

It prints `[--from-literal=K=]` and then `reached`.

### Fix

The key is made on its own line with `api_key=$(openssl rand -hex 32) || fail ...`, then checked for being empty, then passed to kubectl. The script never prints it.

### Lesson

`set -e` has gaps. A command substitution that can fail goes on its own line, where `set -e` can see it.

## 2026-12-06: Picking the base images

### What I chose

The build and deps stages use `node:22.23.5-trixie-slim`. The runtime stage uses `gcr.io/distroless/nodejs22-debian13:nonroot`.

### Why

- Distroless has no shell and no package manager, only Node and the libraries it needs. That leaves less for an attacker to use, and less for a scanner to flag.
- `:nonroot` runs as UID 65532. I write `USER 65532:65532` in the Dockerfile because Kubernetes can only check `runAsNonRoot` against a number, and the Deployment will use the same `runAsUser`.
- Trixie is Debian 13, the same release as the runtime image, and both have Node v22.23.5. If a package ever builds a native addon in the deps stage, it runs on the same glibc it was built against.

### What it costs

- No shell, so `kubectl exec -- sh` won't work. Debugging needs `kubectl debug` with an extra container.
- `node` isn't on the PATH. The entrypoint is already `/nodejs/bin/node`, so the migration in the init container is args only: `node_modules/typeorm/cli.js migration:run -d dist/modules/database/data-source.js`.

### Size

`docker image ls` shows 396 MB. 161 MB of that is the production `node_modules`. I haven't tried to make it smaller yet.

## 2026-12-06: My container talked to the wrong Postgres

### What broke

The image built fine, but `/health/ready` never answered. `docker ps` showed the container as Up, curl got "connection refused", and a few seconds later `docker logs` said "No such container".

### How I found the cause

- I ran it again without `--rm`, so the logs stayed. After 27 seconds it exited with `password authentication failed for user "notes"`. Nest's TypeORM module tries 9 times, 3 seconds apart, and the app only opens port 8000 after the database connects. So the container was Up the whole time, but nothing listened.
- The same user and password worked when I connected straight to the `notes-pg` container IP.
- `netstat.exe` on Windows showed two programs on port 5432: Docker Desktop and `postgres.exe` from a Windows PostgreSQL 18 service. `host.docker.internal` points to Windows, so the app reached that one.
- The Windows Postgres log had the failed `notes` logins, 3 seconds apart. The `notes-pg` log had none.

### Fix

For local runs I point `DATABASE_HOST` at the `notes-pg` container IP instead of `host.docker.internal`:

```bash
IP=$(docker inspect notes-pg --format '{{range .NetworkSettings.Networks}}{{.IPAddress}}{{end}}')
```

The image didn't need a change.

### Lesson

Up in `docker ps` doesn't mean ready, and `--rm` throws away the logs I need. When a login fails, I first check which server I reached, then the password.

## Entry template

### Date

### What broke

### How I found the cause

### Fix

### Lesson
