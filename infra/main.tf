# Cloudflare resources void does not own. `void deploy` creates the Worker, D1 and the
# Browser Run binding and records them in void.lock.json; OpenTofu owns who may open the
# app before launch, and the service token CI uses for void's readiness check.

locals {
  hosts = [
    "${var.worker_name}.${var.workers_subdomain}.workers.dev",
    # Version and Preview URLs: <version or alias>-<worker>.<subdomain>.workers.dev
    "*-${var.worker_name}.${var.workers_subdomain}.workers.dev",
  ]
}

resource "cloudflare_zero_trust_access_policy" "allowed_emails" {
  count      = var.prelaunch ? 1 : 0
  account_id = var.account_id
  name       = "${var.worker_name} allowed emails"
  decision   = "allow"

  include = [for email in var.allowed_emails : { email = { email = email } }]
}

# `void deploy` in CI checks each new version before it takes traffic. Behind Access it
# needs a service token (CF_ACCESS_CLIENT_ID / CF_ACCESS_CLIENT_SECRET).
resource "cloudflare_zero_trust_access_service_token" "deploy" {
  count      = var.prelaunch ? 1 : 0
  account_id = var.account_id
  name       = "${var.worker_name} deploy readiness"
}

resource "cloudflare_zero_trust_access_policy" "deploy" {
  count      = var.prelaunch ? 1 : 0
  account_id = var.account_id
  name       = "${var.worker_name} deploy readiness"
  decision   = "non_identity"

  include = [{ service_token = { token_id = cloudflare_zero_trust_access_service_token.deploy[0].id } }]
}

# Until launch every workers.dev URL of the Worker needs sign-in. Set prelaunch = false to
# open the app; the OG image route must be public for link previews to work after that.
resource "cloudflare_zero_trust_access_application" "prelaunch" {
  count        = var.prelaunch ? 1 : 0
  account_id   = var.account_id
  name         = "${var.worker_name} prelaunch"
  type         = "self_hosted"
  destinations = [for host in local.hosts : { type = "public", uri = host }]
  allowed_idps = length(var.identity_provider_ids) > 0 ? var.identity_provider_ids : null

  auto_redirect_to_identity = length(var.identity_provider_ids) == 1

  policies = [
    { id = cloudflare_zero_trust_access_policy.allowed_emails[0].id, precedence = 1 },
    { id = cloudflare_zero_trust_access_policy.deploy[0].id, precedence = 2 },
  ]
}
