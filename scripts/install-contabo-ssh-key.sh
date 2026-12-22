#!/usr/bin/env bash
# Install this machine's deploy public key on Contabo using the password
# stored only in the gitignored file .deploy/contabo.env.
# Do not paste the password into chat.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
env_file="$root/.deploy/contabo.env"

if [[ ! -f "$env_file" ]]; then
  echo "Missing $env_file"
  exit 1
fi

set -a
# shellcheck disable=SC1090
source "$env_file"
set +a

: "${CONTABO_HOST:?CONTABO_HOST is required}"
: "${CONTABO_USER:?CONTABO_USER is required}"
CONTABO_PORT="${CONTABO_PORT:-22}"
CONTABO_SSH_KEY="${CONTABO_SSH_KEY:-$HOME/.ssh/doctorsite-contabo}"
pubkey="${CONTABO_SSH_KEY}.pub"

if [[ ! -f "$pubkey" ]]; then
  echo "Missing public key $pubkey"
  exit 1
fi

if ssh -i "$CONTABO_SSH_KEY" -p "$CONTABO_PORT" \
  -o BatchMode=yes -o StrictHostKeyChecking=accept-new -o ConnectTimeout=10 \
  "${CONTABO_USER}@${CONTABO_HOST}" 'echo key_ok' >/dev/null 2>&1; then
  echo "Deploy key already works."
  exit 0
fi

if [[ -z "${CONTABO_SSH_PASSWORD:-}" ]]; then
  echo "Set CONTABO_SSH_PASSWORD in .deploy/contabo.env on this machine, then rerun."
  exit 1
fi

if ! command -v sshpass >/dev/null 2>&1; then
  echo "sshpass is required for the one-time password login."
  exit 1
fi

SSHPASS="$CONTABO_SSH_PASSWORD" sshpass -e ssh \
  -p "$CONTABO_PORT" \
  -o StrictHostKeyChecking=accept-new \
  -o PreferredAuthentications=password \
  -o PubkeyAuthentication=no \
  "${CONTABO_USER}@${CONTABO_HOST}" \
  "mkdir -p ~/.ssh && chmod 700 ~/.ssh && touch ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys && grep -qxF '$(cat "$pubkey")' ~/.ssh/authorized_keys || echo '$(cat "$pubkey")' >> ~/.ssh/authorized_keys"

ssh -i "$CONTABO_SSH_KEY" -p "$CONTABO_PORT" \
  -o BatchMode=yes -o StrictHostKeyChecking=accept-new -o ConnectTimeout=10 \
  "${CONTABO_USER}@${CONTABO_HOST}" 'echo key_ok'
echo "Deploy key installed. You can clear CONTABO_SSH_PASSWORD from .deploy/contabo.env."
