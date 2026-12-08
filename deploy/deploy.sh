#!/usr/bin/env bash
# Deploy the static demo (site/) to Cloudflare Pages.
# All config comes from env vars (see .env.example); nothing account-specific lives in this repo.
# Gates run first and fail closed: leak check, then a gitleaks secret scan.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -f .env ] && set -a && . ./.env && set +a
: "${CLOUDFLARE_API_TOKEN:?set CLOUDFLARE_API_TOKEN}"
: "${CLOUDFLARE_ACCOUNT_ID:?set CLOUDFLARE_ACCOUNT_ID}"
: "${CF_PAGES_PROJECT:?set CF_PAGES_PROJECT}"
BRANCH="${CF_PAGES_BRANCH:-main}"
echo "[gate] leak check"; python3 tools/leak_check.py
echo "[gate] secret scan"; gitleaks dir site --redact --no-banner
echo "[deploy] site/ -> Pages project ${CF_PAGES_PROJECT} (${BRANCH})"
npx --yes wrangler@3 pages deploy site --project-name "$CF_PAGES_PROJECT" --branch "$BRANCH" --commit-dirty=true
echo "[verify] run: python3 tools/leak_check.py https://<your-demo-host>  (checks the live site)"
