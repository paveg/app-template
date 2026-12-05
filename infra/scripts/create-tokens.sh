#!/usr/bin/env bash
# Creates the two account API tokens the app needs and stores them, with a new state
# passphrase, in the 1Password item that infra/op.env reads, or without 1Password in
# infra/.env.local (git-ignored, mode 600). infra/scripts/tofu.sh reads either.
# - cloudflare-api-token: what OpenTofu runs with (Cloudflare Access).
# - deploy-api-token: what `void deploy` runs with in GitHub Actions.
# Cloudflare refuses to give a token created by another token the right to manage tokens,
# so tofu cannot create the deploy token itself; this script creates both instead.
# Run it again after changing the permissions below: when the 1Password item (or the file)
# exists, it updates the permissions of the existing tokens instead (their values stay the same).
#
# SECRETS=1password or SECRETS=file picks the store; the default is 1password when `op` is
# installed, else file.
#
# CLOUDFLARE_API_TOKEN must be an existing token with Account API Tokens Edit, such as
# another project's tofu token:
#   CLOUDFLARE_ACCOUNT_ID=<id> \
#   CLOUDFLARE_API_TOKEN=$(op read op://<vault>/<item>/<token with API Tokens Edit>) \
#   infra/scripts/create-tokens.sh
# No token or passphrase is printed or passed as a command-line argument: curl reads the
# Authorization header and op reads the new item from stdin.
set -euo pipefail

: "${CLOUDFLARE_ACCOUNT_ID:?set CLOUDFLARE_ACCOUNT_ID}"
: "${CLOUDFLARE_API_TOKEN:?set CLOUDFLARE_API_TOKEN to a token with Account API Tokens Edit}"
app="${APP_NAME:-app-template}"
vault=$app
item=$app
api="https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/tokens"
secrets_file="$(cd "$(dirname "$0")/.." && pwd)/.env.local"
if [ -z "${SECRETS:-}" ]; then
  if command -v op >/dev/null; then SECRETS=1password; else SECRETS=file; fi
fi
case "$SECRETS" in
  1password | file) ;;
  *) echo "create-tokens.sh: SECRETS must be 1password or file." >&2; exit 1 ;;
esac

# Permissions of each token. The deploy token updates the Worker void created on the first
# (local) deploy, applies D1 migrations and uses Browser Run for OG images.
# A name missing here stops the script before any token is created.
# "Access: Apps and Policies Write" is not enough: POST /access/policies returns 1010
# auth.forbidden with it, so the separate Apps and Policies groups are used.
tofu_permissions='["Access: Apps Write","Access: Policies Write","Access: Service Tokens Write"]'
deploy_permissions='["Workers Scripts Write","D1 Write","Browser Rendering Write","Account Settings Read"]'

# Sends one API request and prints its JSON. The token goes in a header read from
# stdin, never in argv. On failure it prints Cloudflare's errors and stops.
cf_api() {
  local response
  response=$(
    printf 'header = "Authorization: Bearer %s"\n' "$CLOUDFLARE_API_TOKEN" |
      curl --silent --show-error --config - "$@"
  )
  if ! printf '%s' "$response" | jq -e '.success == true' >/dev/null 2>&1; then
    echo "create-tokens.sh: Cloudflare API request failed:" >&2
    printf '%s' "$response" | jq '.errors // .' >&2 2>/dev/null || printf '%s\n' "$response" >&2
    exit 1
  fi
  printf '%s' "$response"
}

item_exists=false
if [ "$SECRETS" = file ]; then
  [ -e "$secrets_file" ] && item_exists=true
else
  # Whether the item exists is only trusted from a signed-in op: a signed-out `op item get`
  # also fails, and must not be read as "no item yet".
  if ! op whoami >/dev/null; then
    echo "create-tokens.sh: sign in to 1Password first (op signin), or run with SECRETS=file." >&2
    exit 1
  fi
  op vault get "$vault" >/dev/null 2>&1 || op vault create "$vault" >/dev/null
  if op item get "$item" --vault "$vault" --format json >/dev/null 2>&1; then
    item_exists=true
  fi
fi

groups=$(cf_api "$api/permission_groups")

# Prints the request body for a token named $1 with the permission names in $2.
token_body() {
  printf '%s' "$groups" |
    jq --arg name "$1" --argjson names "$2" --arg account "$CLOUDFLARE_ACCOUNT_ID" '
      .result as $all
      | [$names[] as $group
          | (first($all[] | select(.name == $group) | {id}))
            // error("no permission group named \($group)")]
      | {
          name: $name,
          policies: [{
            effect: "allow",
            permission_groups: .,
            resources: {("com.cloudflare.api.account." + $account): "*"}
          }]
        }'
}

# Build both bodies first, so a wrong permission name changes no token at all.
tofu_body=$(token_body "$app tofu" "$tofu_permissions")
deploy_body=$(token_body "$app deploy" "$deploy_permissions")

if [ "$item_exists" = true ]; then
  for body in "$tofu_body" "$deploy_body"; do
    name=$(printf '%s' "$body" | jq -r .name)
    # Search by name: the unfiltered list is paged and could miss the token.
    id=$(
      cf_api --get --data-urlencode "name=$name" --data per_page=50 "$api" |
        jq -er --arg name "$name" '
          [.result[] | select(.name == $name) | .id]
          | if length == 1 then .[0]
            else error("expected one token named \($name), found \(length); delete the extra ones in the dashboard")
            end'
    )
    cf_api --request PUT --header "Content-Type: application/json" \
      --data "$(printf '%s' "$body" | jq '. + {status: "active"}')" "$api/$id" >/dev/null
    echo "Updated the permissions of token $name."
  done
  exit 0
fi

# Tokens created by this run, deleted again unless they end up in the store, so a failed
# run leaves no token whose value nobody has.
created=()
stored=false
cleanup() {
  [ "$stored" = true ] && return
  for id in ${created[@]+"${created[@]}"}; do
    if (cf_api --request DELETE "$api/$id" >/dev/null); then
      echo "create-tokens.sh: deleted token $id created by this failed run." >&2
    else
      echo "create-tokens.sh: could not delete token $id; delete it in the dashboard." >&2
    fi
  done
}
trap cleanup EXIT

# Creates a token from body $1 and sets $2 to its value; the response never reaches argv.
create_token() {
  local response
  response=$(cf_api --request POST --header "Content-Type: application/json" --data "$1" "$api")
  created+=("$(printf '%s' "$response" | jq -er '.result.id')")
  printf -v "$2" '%s' "$(printf '%s' "$response" | jq -er '.result.value')"
}
create_token "$tofu_body" tofu_token
create_token "$deploy_body" deploy_token
passphrase=$(openssl rand -base64 32)

if [ "$SECRETS" = file ]; then
  # Same names as infra/op.env, so infra/scripts/tofu.sh loads either the same way.
  (
    umask 077
    {
      echo "# Written by infra/scripts/create-tokens.sh. Never commit it."
      printf 'TF_VAR_state_passphrase=%q\n' "$passphrase"
      printf 'TF_VAR_cloudflare_api_token=%q\n' "$tofu_token"
      printf 'CLOUDFLARE_DEPLOY_API_TOKEN=%q\n' "$deploy_token"
    } >"$secrets_file"
  )
  stored=true
  unset tofu_token deploy_token passphrase
  echo "Stored the tofu and deploy tokens and the state passphrase in $secrets_file."
  exit 0
fi

# The item goes to op as JSON on stdin; jq reads the secrets from its environment.
TOFU_TOKEN=$tofu_token DEPLOY_TOKEN=$deploy_token PASSPHRASE=$passphrase jq -n --arg title "$item" '
  def secret($label; $value): {id: $label, label: $label, type: "CONCEALED", value: $value};
  {
    title: $title,
    category: "LOGIN",
    fields: [
      secret("cloudflare-api-token"; env.TOFU_TOKEN),
      secret("deploy-api-token"; env.DEPLOY_TOKEN),
      secret("tofu-state-passphrase"; env.PASSPHRASE)
    ]
  }' | op item create --vault "$vault" - >/dev/null
stored=true
unset tofu_token deploy_token passphrase
echo "Stored cloudflare-api-token, deploy-api-token and tofu-state-passphrase in 1Password $vault/$item."
