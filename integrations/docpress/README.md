# Doctor Pages prescription runtime

This workspace contains the DocPress API, web editor and shared code from revision `48a7719265258dfe3417e6d28f4e2883d7a8b205`. Doctor Pages serves the CRM, authenticates the doctor and owns appointment and chamber management. The embedded editor retains DocPress prescription behavior and stores new clinical records in its private database. No historical DocPress data is required.

## Set up a local environment

1. Install this workspace separately with `pnpm install --frozen-lockfile`. Use a fresh database for this runtime. Run the normal Doctor Pages migrations for the queue and the Prisma migrations in `apps/api` for the prescription database.
2. Copy the example environment files. For local use, set the runtime API to localhost port 4101 and start the editor with `pnpm --filter @docpress/web exec next dev -p 3101`. Set the runtime's `WEB_ORIGIN` and the CRM's `PRESCRIPTIONS_WEB_ORIGIN` to `http://localhost:3101`. Set `NEXT_PUBLIC_CRM_ORIGIN` to the Doctor Pages web origin and the editor's `NEXT_PUBLIC_API_URL` to the runtime API origin. The Doctor Pages web build needs `PRESCRIPTIONS_WEB_ORIGIN` in its environment to permit the iframe and microphone.
3. Give the CRM API `PRESCRIPTIONS_INTERNAL_URL` and set the same random bridge secret as `PRESCRIPTIONS_BRIDGE_SECRET` in CRM and `CRM_BRIDGE_SECRET` in the runtime. Set a separate random runtime JWT secret. Set `DOCPRESS_CRM=1` and use distinct 32-byte hex keys for `AUDIO_KEY` and `RECORD_KEY`. Keep backups of keys and data together under restricted access.
4. Run `pnpm build:shared` and `pnpm --filter @docpress/api build`. Start the API with `pnpm --filter @docpress/api exec node --env-file=.env dist/main.js`. From the CRM, open **Prescriptions** for a walk-in or **Appointments → Start or open visit** for a booking. Under **Appointment desk**, owners can assign chambers to existing staff.
5. For local transcription and speaker labels, run the model scripts from this workspace. Set the OCR model directory using the packaged DocRev reader files and provide Chrome or Chromium for OCR and PDF. Set `CRM_ENABLE_GEMINI=1` and configure the existing Gemini model settings when cloud processing is authorized. Configure SMTP, WhatsApp and catalogue access only if the corresponding features will be used.

## Production

Use HTTPS for the CRM, editor and API. Give the editor an origin dedicated to clinical work. Expose the public API routes and Socket.IO through the reverse proxy, and block external access to `/internal/crm`. The CRM API reaches that route through the internal address. The editor accepts launch credentials only from the configured CRM origin and access tokens are kept in the editor tab. Run one prescription API instance because the imported recording and scribe logic uses process-local coordination.

For a single-doctor rollout, set `PRESCRIPTIONS_DOCTOR_ID` on the CRM API to that doctor's existing Doctor Pages UUID. Set `PRESCRIPTIONS_SITE_HOST` to the doctor's website hostname and `PRESCRIPTIONS_CRM_ORIGIN` to the CRM origin on the CRM web app. The public website shows a Doctor sign-in link that redirects to the private workspace. Use the public hostname the doctor actually uses, including a custom domain if configured.

Use local processing by default. Decide retention, cloud processing and delivery settings before enabling access for real patients. Test backups and disk capacity with the separate clinical database and upload storage. The model binaries and keys are deployed separately.

## Test recordings

The repository contains two fictional Ogg consultations under `scripts/testing/fixtures`. They use speech synthesis with distinct voices and low background chatter and pink noise. Run `scripts/testing/create-consultation-recordings.sh <output-dir>` on macOS to regenerate clean and noisy WAV versions. The noisy clips exercise fever and cough intake and a follow-up with mixed English and Bangla.

Run `scripts/testing/prescription-crm-smoke.mjs` with Node against isolated test services. It requires a seeded synthetic doctor, an accepted appointment in the first chamber, local speech models and Chrome. Set `TEST_DOCTOR_EMAIL`, `TEST_DOCTOR_PASSWORD`, `TEST_CRM_URL` and `TEST_CLINICAL_URL` for the test deployment. The suite verifies the CRM launch, queue, consent, local transcription, finalization, amendment and private PDF. After building the two APIs, run `TEST_PG_PORT=<isolated-server-port> scripts/testing/run-prescription-crm-tests.sh` to start the test services and seed the databases. Add `TEST_BROWSER=1` to exercise the iframe and MediaRecorder in headless Chrome with a generated audio stream.

The imported runtime includes the upstream API, catalogue, speaker and OCR tests. Its API test suite requires dedicated PostgreSQL databases named `docpress_test`, `docpress_test_locked` and `docpress_test_catalog` and a test-only `.env`. Run it with standalone mode enabled by leaving `DOCPRESS_CRM` unset.
