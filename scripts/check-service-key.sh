#!/usr/bin/env bash
# CI guard: fail if the service role key is exposed to the browser bundle.
# Add this as a step before `next build` in your GitHub Actions workflow.

set -e

if grep -rn "NEXT_PUBLIC_SUPABASE_SERVICE" src/ 2>/dev/null; then
  echo ""
  echo "ERROR: SUPABASE_SERVICE_ROLE_KEY found with NEXT_PUBLIC_ prefix."
  echo "This would expose the key to the browser. Remove NEXT_PUBLIC_ from the variable name."
  exit 1
fi

echo "Service key check passed."
