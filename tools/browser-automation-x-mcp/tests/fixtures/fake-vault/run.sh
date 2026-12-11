#!/usr/bin/env bash
# Test double of the command "auth" of maya-auth. See fake-vault.ts.
exec node "$(dirname "$0")/fake-vault.ts" "$@"
