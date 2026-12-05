# Deploy

Production runs on Cloudflare Workers. `void deploy` owns the Worker, D1, the Browser Run
binding and migrations, and records resource IDs in `void.lock.json` (commit it).
OpenTofu in `infra/` owns what void does not: Cloudflare Access before launch, and the
service token CI uses for void's readiness check behind Access.

## What you need

- A Cloudflare account, and a Google OAuth client for sign-in.
- For `infra/` only: the [1Password CLI](https://developer.1password.com/docs/cli/get-started/)
  (`op`, signed in), plus `curl` and `jq`. `infra/scripts/create-tokens.sh` stores the Cloudflare
  tokens and the state passphrase in a 1Password item, and `infra/op.env` hands them to tofu
  through `op run`. Using another secret store instead: export the variables `infra/op.env`
  lists (`TF_VAR_state_passphrase`, `TF_VAR_cloudflare_api_token`) yourself and run `tofu`
  without `op run`; create the tokens in the Cloudflare dashboard with the permissions the
  script lists.

The app itself (`bun run dev`, `void deploy`, CI) does not use 1Password.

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
  infra/scripts/create-tokens.sh            # tofu + deploy tokens and the state passphrase → 1Password
cd infra && cp terraform.tfvars.example terraform.tfvars   # fill it in
op run --env-file=op.env -- tofu init
op run --env-file=op.env -- tofu apply
```

## Deploy from CI

Set in the repository (an environment named `production`):

| Name                                     | From                                                      |
| ---------------------------------------- | --------------------------------------------------------- |
| secret `CLOUDFLARE_API_TOKEN`            | 1Password `deploy-api-token`                              |
| secret `CLOUDFLARE_ACCOUNT_ID`           | the account                                               |
| secret `CF_ACCESS_CLIENT_ID` / `_SECRET` | `tofu output deploy_access_client_id` / `…_client_secret` |
| variable `CLOUDFLARE_WORKERS_SUBDOMAIN`  | the workers.dev subdomain                                 |
| variable `DEPLOY_ENABLED`                | `true` turns `.github/workflows/deploy.yml` on            |

Then every green CI run on main deploys.

## Launch

Set `prelaunch = false` in `terraform.tfvars` and apply. Link previews need `/og/*` public,
which launching gives. Remove the `CF_ACCESS_*` secrets afterwards.
