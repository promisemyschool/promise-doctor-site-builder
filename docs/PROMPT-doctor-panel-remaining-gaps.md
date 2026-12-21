# Prompt: fix the remaining doctor panel gaps

Copy everything below the line into a new chat.

---

Fix the remaining gaps in the doctor panel (`apps/web/src/app/(doctor)/dashboard/*`, Next.js + React Query, API in `apps/api` NestJS). Work on branch `feature/doctorsite-platform`.

**Important:** local dev talks to the **production database**. Do not run migrations or seeds, and do not click save/delete/pay in the browser while testing unless I say so. Verify by type-checking (`npx tsc --noEmit -p .` in `apps/web` and `apps/api`), API unit tests (`npx jest` in `apps/api`), and read-only browser checks at http://localhost:3000/dashboard (start with `pnpm dev`; `.claude/launch.json` has a `dev` config).

Already done, don't redo: mobile sidebar drawer (`components/doctor-shell.tsx`), appointment actions by status + API transition guard, billing renew wording + API extends active plans, builder preview contains the fixed booking bar, Overview waits for data, Website/Domains status text.

Template content editing, hero banner/carousel and scroll animations have their own spec in `docs/SPEC-template-content-hero-animation.md`: **not** part of this task.

## Fix, in this order

### 1. Shared patterns (all pages)
- Add a small toast/notice for success and failure after every save, delete and action. Today most forms just clear with no message, and failed deletes show nothing.
- Confirm before every delete (services, chambers, blog posts, pages, uploaded media). Name the item in the message.
- Format money as `৳1,500` (no `.00`) everywhere it's shown (Services list, Billing). Put a helper in `apps/web/src/lib`.
- Show dates as e.g. "19 Dec 2026, 10:00 AM" rather than raw `2026-12-19 10:00`.

### 2. Edit instead of delete-and-re-add
- **Services:** inline edit (title, description, fee as a number) using the existing `PATCH` route if there is one (check `apps/api/src/modules/services`; add it if missing). Add reorder if the entity has an order column.
- **Chambers:** full edit of name, hospital, city, phone, address, map location and weekly schedule (today only map location is editable). Reuse the add-form.
- **Website → Pages:** fill the slug in from the title automatically (editable). Add an "Edit in builder" link per page. This page duplicates the builder's page list; make it link to the builder with that page selected (`?page=<id>`).

### 3. Chambers page
- Show the existing chambers list **above** the "Add chamber" form; put the form behind an "Add chamber" button.
- New chamber schedule should default every day to **closed**, not open with empty times. Validate that open days have start < end.
- Move the Google Maps API key setting out of Chambers into Settings (or an "Advanced" section). Doctors shouldn't see it on Chambers.

### 4. Appointments (beyond the status fix already done)
- Filters: status tabs (Requests / Upcoming / Past / All), date range, chamber; search by patient name or phone.
- Sort upcoming first; paginate (check whether `GET /appointments` supports paging; add `?status=&from=&to=&page=` if not).
- Reject should allow an optional reason (the API already takes `note`).
- Add "Mark completed" for accepted appointments in the past (API allows ACCEPTED → COMPLETED; add a `/complete` endpoint like accept/reject).
- Let the doctor add an appointment manually (walk-in / phone booking).
- Overview: show today's appointments count and pending requests count.

### 5. Builder loading time
- The builder shows skeletons for ~15–17 s. The `/v1/chambers` request is the slow one. Find out why in `apps/api/src/modules/chambers` (N+1 relations? missing index on tenant id?) and fix it; also show a "Loading your website…" message instead of bare skeletons.
- Warn before leaving with unsaved changes (`dirty` state already exists in `website/builder/page.tsx`); `beforeunload` + intercept sidebar links.
- Replace the silent `catch {}` blocks around lines 264–298 of the builder page with visible errors.

### 6. Settings page (currently only 3 links)
Make it a real page:
- Change password (check what the auth module supports; it has OTP and password login).
- Notification preferences: SMS / email for new booking requests (check `queues` module for what's sent).
- Language of the portal (if no i18n exists in the portal, leave this out and note it).
- Google Maps key (moved from Chambers) and analytics setup link.
- Delete account: show a "contact support" note only; do not build actual deletion.

### 7. Overview
- Replace "Tenant" card and "Tenant slug" with doctor-friendly wording ("Clinic account: Active") or remove them.
- "Verification" showing "—": show "Pending review" / "Verified" / "Not submitted" with a line on what it means.
- Checklist: "Purchase a plan" must check the subscription (`GET /billing/subscription` → `canPublish`), not `published`. Each unchecked item links to where you do it.

### 8. Profile
- Photo: replace the "Photo URL" text box with an upload (reuse the media upload the builder uses).
- Explain the read-only fields (name, email, phone, specialty): "Contact support to change".
- Add fields if the entity supports them, otherwise list what's needed: degrees, hospital affiliations, awards.

### 9. Blog
- Unpublish action for published posts (add API route if missing).
- Slug from title automatically; Markdown preview tab; cover image upload; SEO title/description.

### 10. Analytics
- When totals are empty, say "No visits yet. Visits appear after people open your published site." instead of "—".
- Put the GA4 property ID / service account JSON behind an "Advanced: connect Google Analytics" toggle.
- Simple line chart of daily visits for the last 28 days; range picker 7/28/90 days if the API supports `days`.

### 11. Billing
- Payment history / invoices list (check `billing` module for a payments table and add `GET /billing/payments` if missing).
- Remove "Staff seats" from the plan's feature list (no staff feature exists) or flag it to me.
- Reminder banner in the portal when the plan ends within 7 days.

### 12. Header
- Header bar shows only "Doctor Portal". Add the doctor's name, a "View my site" link (when published), and a badge for pending appointment requests.

## When done
Give me a list of what changed per page, anything you skipped and why, and API changes separately (new routes, changed behaviour). Don't commit until I ask.
