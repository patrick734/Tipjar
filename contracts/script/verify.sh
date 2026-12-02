#!/usr/bin/env bash
# Verifies the Tipjar contracts on the Elysium explorer (Blockscout).
#
#   OWNER=0x… ./script/verify.sh <vault> <tipjar>
# TREASURY, CUT_BPS and MIN_TIP default to what the deploy script used (OWNER, 200, 0.001 HYPE).
set -euo pipefail
cd "$(dirname "$0")/.."
VAULT=${1:?Usage: OWNER=0x… ./script/verify.sh <vault> <tipjar>}
JAR=${2:?}
OWNER=${OWNER:?Set OWNER to the owner (the deployer by default)}
TREASURY=${TREASURY:-$OWNER}
V=(--chain 99901 --verifier blockscout --verifier-url https://elysium.kinetiq.xyz/api/ --watch)
forge verify-contract "$VAULT" src/TipFeeVault.sol:TipFeeVault "${V[@]}" --constructor-args "$(cast abi-encode 'constructor(address,address)' "$OWNER" "$TREASURY")"
forge verify-contract "$JAR" src/Tipjar.sol:Tipjar "${V[@]}" --constructor-args "$(cast abi-encode 'constructor(address,address,uint16,uint256)' "$OWNER" "$VAULT" "${CUT_BPS:-200}" "${MIN_TIP:-1000000000000000}")"
