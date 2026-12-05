output "app_url" {
  description = "Production URL on workers.dev."
  value       = "https://${local.hosts[0]}"
}

output "deploy_access_client_id" {
  description = "CF_ACCESS_CLIENT_ID for the deploy workflow (empty after launch)."
  value       = var.prelaunch ? cloudflare_zero_trust_access_service_token.deploy[0].client_id : ""
}

output "deploy_access_client_secret" {
  description = "CF_ACCESS_CLIENT_SECRET for the deploy workflow (empty after launch)."
  value       = var.prelaunch ? cloudflare_zero_trust_access_service_token.deploy[0].client_secret : ""
  sensitive   = true
}
