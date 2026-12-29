#!/usr/bin/env bash
set -euo pipefail

root=$(cd "$(dirname "$0")/../.." && pwd)
cd "$root"
: "${TEST_PG_PORT:?Set TEST_PG_PORT to an isolated local PostgreSQL server}"
scratch=$(mktemp -d)
suffix=$(basename "$scratch" | tr -cd 'a-zA-Z0-9' | tr '[:upper:]' '[:lower:]')
crm_database="doctorpages_crm_test_$suffix"
clinical_database="docpress_crm_test_$suffix"
processes=()
cleanup() {
  for pid in "${processes[@]}"; do kill "$pid" 2>/dev/null || true; done
  echo "Synthetic test database names and logs: $crm_database, $clinical_database, $scratch"
}
trap cleanup EXIT

export PGHOST=127.0.0.1 PGPORT="$TEST_PG_PORT"
createdb "$crm_database"
createdb "$clinical_database"
export NODE_ENV=test
export DATABASE_URL="postgresql://${PGUSER:-$(id -un)}@127.0.0.1:$TEST_PG_PORT/$crm_database"
export TEST_DOCTOR_EMAIL='doctor@doctorsite.app'
export TEST_DOCTOR_PASSWORD='SyntheticDoctor123!'
export SEED_DOCTOR_EMAIL="$TEST_DOCTOR_EMAIL" SEED_DOCTOR_PASSWORD="$TEST_DOCTOR_PASSWORD"
export SEED_ADMIN_PASSWORD='SyntheticAdmin123!'
export PRESCRIPTIONS_BRIDGE_SECRET="$(openssl rand -hex 32)"
export JWT_ACCESS_SECRET="$(openssl rand -hex 32)" JWT_REFRESH_SECRET="$(openssl rand -hex 32)"
export PRESCRIPTIONS_INTERNAL_URL='http://127.0.0.1:4141'
export PRESCRIPTIONS_WEB_ORIGIN='http://localhost:4142'
export CORS_ORIGINS='http://localhost:4143'
export API_PORT=4140 REDIS_PORT=55434 REDIS_URL='redis://127.0.0.1:55434'
export TEST_CRM_URL='http://127.0.0.1:4140/v1' TEST_CLINICAL_URL='http://127.0.0.1:4141'
pnpm db:migrate > "$scratch/crm-migrations.log" 2>&1
pnpm db:seed > "$scratch/seed.log" 2>&1
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q <<'SQL'
INSERT INTO appointments (tenant_id, doctor_id, chamber_id, patient_name, patient_phone, scheduled_date, start_time, end_time, status)
SELECT c.tenant_id, c.doctor_id, c.id, 'Fictional Patient A', '01700000001',
       (now() AT TIME ZONE 'Asia/Dhaka')::date, '10:00', '10:30', 'ACCEPTED'
FROM chambers c JOIN doctors d ON d.id = c.doctor_id JOIN users u ON u.id = d.user_id
WHERE u.email = 'doctor@doctorsite.app' ORDER BY c.created_at DESC LIMIT 1;
SQL
redis-server --port 55434 --bind 127.0.0.1 --save '' > "$scratch/redis.log" 2>&1 &
processes+=("$!")
(cd apps/api && exec node dist/main.js) > "$scratch/crm.log" 2>&1 &
processes+=("$!")
(
  cd integrations/docpress/apps/api
  export DATABASE_URL="postgresql://${PGUSER:-$(id -un)}@127.0.0.1:$TEST_PG_PORT/$clinical_database"
  export PORT=4141 WEB_ORIGIN=http://localhost:4142 API_PUBLIC_URL=http://127.0.0.1:4141 BIND_HOST=127.0.0.1
  export DOCPRESS_CRM=1 CRM_BRIDGE_SECRET="$PRESCRIPTIONS_BRIDGE_SECRET"
  export JWT_SECRET="$(openssl rand -hex 32)" AUDIO_KEY="$(openssl rand -hex 32)" RECORD_KEY="$(openssl rand -hex 32)"
  export UPLOAD_DIR="$scratch/uploads" AI_PROVIDER=gemini GEMINI_API_KEY=''
  node ../../node_modules/prisma/build/index.js migrate deploy
  exec node dist/main.js
) > "$scratch/clinical.log" 2>&1 &
processes+=("$!")
for endpoint in "$TEST_CRM_URL/health" "$TEST_CLINICAL_URL/health"; do
  for attempt in {1..30}; do if curl -fs "$endpoint" >/dev/null; then break; fi; sleep 1; done
  curl -fs "$endpoint" >/dev/null
done
node scripts/testing/prescription-crm-smoke.mjs

if [ "${TEST_BROWSER:-0}" = 1 ]; then
  ffmpeg -v error -i scripts/testing/fixtures/fever-noisy.ogg -ar 48000 -ac 1 "$scratch/microphone.wav"
  (
    cd integrations/docpress/apps/web
    export NEXT_PUBLIC_API_URL='http://127.0.0.1:4141'
    export NEXT_PUBLIC_CRM_ORIGIN='http://localhost:4143'
    exec node ../../node_modules/next/dist/bin/next dev --port 4142
  ) > "$scratch/clinical-web.log" 2>&1 &
  processes+=("$!")
  (
    cd apps/web
    export NEXT_PUBLIC_API_URL='http://127.0.0.1:4140/v1'
    exec node --require ./polyfill-localstorage.cjs ./node_modules/next/dist/bin/next dev --port 4143
  ) > "$scratch/crm-web.log" 2>&1 &
  processes+=("$!")
  for endpoint in http://localhost:4143/login http://localhost:4142/crm; do
    for attempt in {1..30}; do if curl -fs "$endpoint" >/dev/null; then break; fi; sleep 1; done
    curl -fs "$endpoint" >/dev/null
  done
  browser=${CHROME_PATH:-'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'}
  "$browser" --headless=new --disable-gpu --remote-debugging-port=4144 \
    --user-data-dir="$scratch/browser" --use-fake-ui-for-media-stream --use-fake-device-for-media-stream \
    --use-file-for-fake-audio-capture="$scratch/microphone.wav" about:blank > "$scratch/browser.log" 2>&1 &
  processes+=("$!")
  node scripts/testing/prescription-browser-smoke.mjs
fi
