# Deploy

Production runs on Cloudflare Workers. `void deploy` owns the Worker, D1, the Browser Run
binding and migrations, and records resource IDs in `void.lock.json` (commit it).
OpenTofu in `infra/` owns what void does not: Cloudflare Access before launch, and the
service token CI uses for void's readiness check behind Access.

## What you need

- A Cloudflare account, and a Google OAuth client for sign-in.
- For `infra/` only: `curl`, `jq` and `openssl`, and optionally the
  [1Password CLI](https://developer.1password.com/docs/cli/get-started/) (`op`, signed in).

Where `infra/` keeps its secrets (the two Cloudflare tokens and the state passphrase):

- **1Password** (the default when `op` is installed): `infra/scripts/create-tokens.sh` stores
  them in a 1Password item, and `infra/op.env` hands them to tofu through `op run`.
- **A local file** (the default without `op`, or `SECRETS=file`): the script writes
  `infra/.env.local` (git-ignored, mode 600) with the same variable names. Back it up somewhere
  safe: losing the state passphrase means the encrypted tofu state cannot be read.

`infra/scripts/tofu.sh` runs tofu with whichever store exists, so the commands below are the same
for both. The app itself (`bun run dev`, `void deploy`, CI) uses neither.

## First deploy (once, from your machine)

1. Rename the app: `cloudflare.name` in `void.config.ts`, `worker_name` in
   `infra/terraform.tfvars`, the vault/item names in `infra/op.env`.
2. Google sign-in: create an OAuth client (redirect URI
   `https://<worker>.<subdomain>.workers.dev/api/auth/callback/google`), then
   `bunx void secret put AUTH_GOOGLE_CLIENT_ID=… AUTH_GOOGLE_CLIENT_SECRET=…`.
   For local dev, put the same keys and a `BETTER_AUTH_SECRET` in `.env` (never committed).
3. `bunx void cloudflare login && bunx void deploy --platform cloudflare`. Void creates the
   Worker and D1, applies migrations and creates `BETTER_AUTH_SECRET`. Commit `void.lock.json`.

## Access and tokens (OpenTofu)

```sh
APP_NAME=<app> CLOUDFLARE_ACCOUNT_ID=<id> CLOUDFLARE_API_TOKEN=<token with API Tokens Edit> \
  infra/scripts/create-tokens.sh            # tofu + deploy tokens and the state passphrase
cp infra/terraform.tfvars.example infra/terraform.tfvars   # fill it in
infra/scripts/tofu.sh init
infra/scripts/tofu.sh apply
```

## Deploy from CI

Set in the repository (an environment named `production`):

| Name                                     | From                                                  |
| ---------------------------------------- | ----------------------------------------------------- |
| secret `CLOUDFLARE_API_TOKEN`            | `deploy-api-token` (or `CLOUDFLARE_DEPLOY_API_TOKEN`) |
| secret `CLOUDFLARE_ACCOUNT_ID`           | the account                                           |
| secret `CF_ACCESS_CLIENT_ID` / `_SECRET` | `tofu.sh output deploy_access_client_id` / `…_secret` |
| variable `CLOUDFLARE_WORKERS_SUBDOMAIN`  | the workers.dev subdomain                             |
| variable `DEPLOY_ENABLED`                | `true` turns `.github/workflows/deploy.yml` on        |

Then every green CI run on main deploys.

## CI runners

Workflows run on `ubuntu-latest` unless the repository variable `CI_RUNNER` names another
runner label. GitHub-hosted minutes are free for public repositories. For a private app, a
faster runner such as [Blacksmith](https://docs.blacksmith.sh) (3,000 free minutes a month,
then a per-minute price) can cut both time and cost: install its GitHub App, then set
`CI_RUNNER` to a label such as `blacksmith-2vcpu-ubuntu-2404`. Since March 2026 GitHub also
charges a small per-minute platform fee for runners it does not host.

## Launch

Set `prelaunch = false` in `infra/terraform.tfvars` and run `infra/scripts/tofu.sh apply`. Link previews need `/og/*` public,
which launching gives. Remove the `CF_ACCESS_*` secrets afterwards.
