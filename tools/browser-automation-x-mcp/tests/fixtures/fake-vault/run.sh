#!/usr/bin/env bash
# Test double of the command "creds" of maya-creds. See fake-vault.ts.
exec node "$(dirname "$0")/fake-vault.ts" "$@"
