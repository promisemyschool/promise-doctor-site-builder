# DocPress prescriptions and appointments in the Doctor CRM

## Scope

Bring the complete DocPress prescription workflow into the existing Doctor CRM and merge DocPress appointment desk capabilities into the existing appointment system. A doctor can start a prescription from an eligible booking or create one for a walk-in. The CRM owns editing, review, history, printing and delivery. Preserve the existing DocPress prescription workflow and its speech and AI behavior. Limit changes to what is needed to integrate with the CRM. This is a functionality-only merge. Existing DocPress bookings and prescriptions stay in DocPress.

Use Doctor Pages accounts, tenant membership, doctor profiles, chambers, staff accounts and the existing Next.js dashboard. DocPress mobile and desktop apps, its account system and its standalone admin and deployment stack are outside this import.

## Appointment merge

- Extend the existing TypeORM appointments module and CRM screens. Keep current appointment IDs, public booking endpoints, availability rules, website links, reminders and status history. Apply the same scheduling rules to web bookings and CRM desk bookings.
- Add a per-chamber, per-day queue in the clinic timezone. Keep the existing booking lifecycle and track queue progress separately. Proposed queue states are booked, waiting, with doctor, seen and absent. Booking cancellation and rejection remove the appointment from the active queue. Closing a visit can offer the existing booking completion action.
- Assign a stable daily serial when an appointment enters the queue. Allocate it transactionally with a unique constraint on chamber, date and serial. Do not reuse a cancelled serial. Rescheduling to another day allocates a serial for the new day and retains the old assignment in history. Use the existing scheduled time for the patient's expected time.
- Add desk check-in, daily and past views, new versus follow-up visit labels and a permitted extra-booking override for full or closed days. Audit overrides and restrict desk views to assigned chambers.
- Add **Start visit** to eligible bookings. It opens the existing prescription workspace for the appointment if one exists. Concurrent starts must converge on one encounter. Prefill booking details and allow the doctor to select a verified existing patient or create a new record. Preserve the walk-in path without requiring a booking.
- Migrate Doctor Pages additively. Retain historical booking statuses and avoid inferring queue states from historical data where the mapping is ambiguous. The merge uses existing Doctor Pages records. Historical DocPress bookings and prescriptions are outside scope.

## Prescription workflow

- Add a CRM prescription editor and history, available from the appointment and patient views. Store clinical patients and prescription encounters with tenant and doctor scope. Reuse chamber and appointment references. Avoid automatically merging patients who share a phone number.
- Port structured complaints, examination findings, diagnoses, investigations, medicines, advice and follow-up. Include doctor-specific medicine, test and advice lists, pins, quick picks, templates and repeat from the patient's history. Review catalogue rights before enabling connected data. Label duplicate and allergy name matches with their limited scope.
- Require the doctor to review the draft before finalizing. Use revisions to detect stale edits, transactions for finalization and amendment, and immutable versions with allowlisted doctor, patient and chamber print fields. Keep draft notes and recording artifacts private.
- Port pad layout and paper settings, print preview, authenticated PDF download and prescription history. Port email and WhatsApp delivery with an explicit send action, private expiring links where applicable and delivery auditing. Keep public doctor sites and booking APIs free of prescription data.

## Speech and AI

| Capability | Implementation |
| --- | --- |
| Bengali speech-to-text | Port the server-side sherpa-onnx recognizer, model setup and ffmpeg pipeline. Support field dictation and consultation transcription. |
| Mixed Bangla and English | Port the Gemini adapter for transcription, structured extraction and draft summaries. Configure primary and fallback models through environment settings and validate model availability in staging. |
| Structured prescription suggestions | Port field parsing, medicine and test matching, uncertain matches and doctor approvals. Keep clinician edits intact and require explicit acceptance of ambiguous products and doses. |
| Speaker identification | Port the optional doctor voice enrollment and labeling workflow. Treat labels as editable and support deleting the enrolled profile. |
| Prescription photo import | Port local OCR and the consented Gemini path. Show extracted text and medicines for review before applying them to a draft. |

The source implements speech-to-text. Text-to-speech read-back is outside scope.

Use the existing Redis and BullMQ infrastructure for durable audio jobs. Give uploads and jobs stable IDs, make retries idempotent and enforce one active recording per encounter. Apply tenant authorization to every media request and live session. Keep local processing available without cloud fallback. Record consent and explicitly enable cloud processing before sending clinical audio, text or images to a provider. Validate model output and surface failures without interrupting manual prescribing.

## Implementation order

1. **Appointment merge and access.** Add queue persistence, chamber assignments and desk views. Integrate the Start visit action with one encounter per appointment. Verify public and CRM bookings still share availability and reminders.
2. **Prescription workflow.** Implement clinical entities, authorization, editor, history, versions, templates and printing. Verify walk-in and booked visits end to end using synthetic records.
3. **Speech and AI.** Add local dictation, consented Gemini suggestions, live transcription, speaker labels and photo import. Test noisy, mixed-language and interrupted sessions.
4. **Delivery and pilot.** Verify private downloads, email and WhatsApp delivery, redacted logs, retention and backup restore. Roll out by tenant with separate controls for cloud processing and delivery. Preserve records if the features are disabled.

Restrict clinical records, recordings and prescriptions to authorized doctors by default. Give desk staff only the appointment information and queue actions for their assigned chambers. Test cross-tenant access, concurrent bookings and visit creation, stale draft saves, amendment history, duplicate audio uploads, provider failure, consent enforcement and the public booking flow. Verify the migration on a staging copy before rollout.

## Rollout configuration

Set cloud processing permissions, approved providers and retention before enabling those integrations for real patients.

## Implementation decisions

The CRM hosts the original prescription editor in an embedded workspace and authenticates it through a server-side bridge. The original Prisma-based runtime remains isolated to preserve DocPress behavior. TypeORM and PostgreSQL continue to own the shared appointment queue. The CRM creates prescription encounters for existing appointments without copying booking rows. The scribe retains its existing single-instance coordination and database recovery. Deployment and test configuration are documented in the prescription runtime README.

## Verification results

- The Doctor Pages API suite passed all 31 tests. The imported DocPress online suite passed 52 tests with its encrypted-storage case skipped in that mode. The encrypted suite passed all 44 tests, including that case.
- The CRM smoke test passed against fresh test databases. It covered staff assignment and clinical denial, appointment queue and concurrent visit launch, recording consent and device conflicts, the two noisy recordings, duplicate upload, stale revisions, finalized history, amendment and private PDF access.
- The browser smoke test authenticated into the embedded editor, confirmed that the iframe allowed microphone access, recorded a synthetic audio stream using MediaRecorder and verified that the resulting transcript was displayed. A physical microphone was outside this test.
- Real Gemini generated a transcript and a structured summary from both fictional consultations. Local and Gemini transcription both misheard parts of the dialogue. Separate Gemini dictation accuracy checks failed, including an unexpected medicine proposal when a conversation with no dictated medicine was passed to the dictation tool. The existing doctor review step is required. The CRM leaves Gemini disabled until explicitly configured.
- Local OCR and speaker identification passed with the installed models. Email, WhatsApp and catalogue tests used local stand-ins. Live delivery and production rollout remain unverified.
- Both web production builds and the API and web type checks completed. The Doctor Pages build reported that its ESLint configuration could not resolve `eslint-plugin-react-hooks`, so the CRM lint check remains unverified. A pre-existing locale type error in the local demo page was corrected to complete the web type check.
