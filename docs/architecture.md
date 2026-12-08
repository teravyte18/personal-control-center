# Architecture

## Current planning and assistant boundaries

Home and Inbox share the existing capture and triage path. Week resolves references to canonical work; dated selections appear once. Rhythm history, planner fields and existing Calendar mappings remain in place. The server checks the default-off `PCC_AI_ENABLED` switch before assistant context retrieval, planner queue and proposal operations, or Rem transport calls. See [the pause and rollback procedure](pcc-ai-pause.md).

> Current status (2026-10-30): Focus + Atlas #102 and polish #103/#105 are merged into `main`. Trial/merge-pending passages below describe the earlier trial and are historical; use current `main` and the delivery rules in `AGENTS.md` for new work. The read-only assistant connection is documented in [assistant-connection.md](assistant-connection.md).

## Product shape

Personal Control Center is a phone-first responsive web application packaged as an installable Progressive Web App (PWA).

Desktop remains supported, but the primary interaction assumptions are:

- short, frequent capture sessions from a phone;
- one-handed navigation where practical;
- large touch targets and readable layouts without zooming;
- fast startup and minimal required input;
- longer review, editing, planning, and analytics sessions that also work comfortably on a larger screen.

A separate native application should only be introduced if an important workflow cannot be delivered reliably through the PWA.

### Focus + Atlas trial status

The responsive UI on `agent/focus-atlas-trial` / draft PR #102 is in owner usage trial as of 22 October 2026. It does not change the domain, provider, API, database, crypto or authentication implementations. The owner has authorized replacing the normal production UI with this unmerged branch; main remains the rollback source and merge approval is pending. The interface details below describe this branch. See [`focus-atlas-trial.md`](focus-atlas-trial.md) and [`../DESIGN.md`](../DESIGN.md) for coverage and visual tokens.

## Current stack

The deployed stack is:

- Next.js with TypeScript and React, built as a standalone server image;
- PostgreSQL through the `postgres` client;
- Tailwind CSS and shared CSS-variable theme tokens;
- Docker Compose on a Raspberry Pi 5 (`linux/arm64`), with the same stack validated on `linux/amd64` in CI;
- Tailscale Funnel for public HTTPS without a purchased domain or router port forwarding;
- Node's built-in test runner for domain tests and production-stack integration checks;
- validated local PostgreSQL and upload backups;
- client-side encrypted and deduplicated `restic` snapshots in a private Cloudflare R2 bucket.

PostgreSQL has been the canonical personal-data store since Slice 3. Browser storage remains intentionally limited to:

- explicit migration of the original prototype data;
- browser-only development mode;
- temporary fallback protection if server persistence fails;
- the per-device offline Quick Capture queue;
- device-specific theme and mobile quick-access preferences.

It is not a general offline synchronisation or collaborative editing system. Personal Expenses uses the canonical server snapshot and is online-only rather than extending the Quick Capture queue implicitly.

## System topology

```mermaid
graph TD
    subgraph device["Phone or desktop"]
        CLIENT["Browser or installed PWA"]
        PREFS["Device preferences and pending capture queue"]
        CLIENT --- PREFS
    end

    CLIENT -->|"HTTPS"| TS

    subgraph pi["Raspberry Pi 5 — Docker Compose"]
        TS["tailscale container<br/>(Funnel; shares app network namespace)"]
        APP["app container<br/>Next.js"]
        MIGRATE["migrate container<br/>runs before app startup"]
        DB[("PostgreSQL volume")]
        UPLOADS[("data/uploads<br/>review photos and book covers")]
        BACKUP["backup container<br/>validated local backup + optional restic snapshot"]
        LOCAL[("data/backups")]
        STAGING[("data/offsite-restore")]

        TS -->|"http://127.0.0.1:3000"| APP
        MIGRATE --> DB
        APP --> DB
        APP --> UPLOADS
        BACKUP --> DB
        BACKUP --> UPLOADS
        BACKUP --> LOCAL
        BACKUP --> STAGING
    end

    APP -->|"OAuth and Calendar API"| GOOGLE[("Google Calendar")]
    BACKUP -->|"client-side encrypted"| R2[("Private Cloudflare R2 bucket")]
```

The host publishes the app only on `127.0.0.1:3000`. PostgreSQL is not published outside the Compose network. The Tailscale container uses the app container's network namespace and is the only intended public ingress path.

The current trial uses the normal topology above: the unmerged branch replaces `app` on 3000, served by the usual HTTPS origin on 443. Existing accounts, PostgreSQL, private uploads and workers are retained. Normal pre-deployment backups apply; the UI branch introduces no schema change. Non-main refs deploy at their fetched commit in detached HEAD so a branch held by a separate worktree is not moved. Redeploying main restores its UI without undoing ordinary data edits. The earlier `compose.trial.yaml` / `app-trial` / 8443 setup is retired. See [`phone-deployment.md`](phone-deployment.md#focus--atlas-on-the-normal-production-url) for deployment and rollback.

See:

- `docs/phone-deployment.md` for Funnel and production deployment;
- `docs/authentication.md` for users, sessions, and invitations;
- `docs/review-photo-storage.md` for durable private uploads;
- `docs/offsite-backups.md` for R2 and `restic` recovery;
- `docs/google-calendar.md` for the optional one-way Calendar projection;
- `docs/offline-capture.md` for the narrow offline boundary;
- `docs/notes.md` for Notes autosave and safe Markdown rendering;
- `docs/book-library.md` for the Library data/cover boundary;
- `docs/expenses.md` for Personal Expenses calculations, analytics, and compatibility state.

## Persistence and synchronisation

Each authenticated account owns one row in `personal_data_state`. That row contains:

- an incrementing revision;
- a versioned `jsonb` snapshot;
- items of every supported kind, including projects, tasks, thoughts, notes, and books;
- project action history, note ordering, and Library ordering/classification payloads;
- Personal Expenses transactions plus backward-compatible expense settings/reconciliation fields;
- the active Weekly Review draft;
- completed review history.

Mutations are scoped by authenticated user ID and run in a transaction. The server locks the user's state row with `SELECT ... FOR UPDATE`, applies one validated domain mutation, increments the revision, and returns the updated snapshot.

The client applies discrete mutations optimistically so actions feel immediate. Continuously edited Inbox, Notes, and Weekly Review text is kept local while typing and persisted after a short idle delay or immediately on relevant blur/exit/submit boundaries. This prevents one database write per character and prevents older responses from replacing newer text.

Expense mutations use the same server mutation boundary and row locking. The Expenses page has a focused client hook that normalises the complete returned snapshot, queues its writes serially, shows save/error state, and refreshes canonical state after a failed optimistic save. This does not create a second persistence store.

A browser periodically checks for a newer server revision when no local mutation is pending. The current model is designed for a very small number of independent users and low write contention, not collaborative simultaneous editing.

## Device-local state

Two preferences intentionally remain per browser/device rather than in PostgreSQL:

- the four mobile quick-access destinations;
- the selected visual theme.

Both use versioned `localStorage` keys, validate stored values, and fall back safely when a value is missing or malformed. This allows a phone and desktop browser for the same account to use different navigation and appearance.

Pending offline captures are also device-local until the server confirms them. They use stable client-generated item IDs so ambiguous retries do not create duplicates.

Expense state is not device-local. A failed or offline expense write is not advertised as durable until the server confirms it. The legacy reconciliation marker, if present in an older snapshot, remains server-canonical compatibility data rather than a current UI workflow.

## Navigation architecture

Navigation is driven by `src/lib/navigation.ts` rather than page-specific hard-coded menus.

### Compact screens

- one permanent central Capture action;
- four configurable pinned destinations;
- a PCC/Account header and floating bottom dock with separate safe-area background;
- a visible All Spaces link in the phone header;
- an All Spaces directory for every available working module, account access, mobile-pin configuration, and future destinations.

The default phone pins are Projects, Tasks, Week (destination ID `rhythm`, route `/rhythm`), and Review. Other available pinnable destinations can replace them through All Spaces. Saved pin configuration remains per browser/device.

Accomplishments and Archive remain available through All Spaces without crowding the dock.

### Wider screens

Wider screens use independently configurable desktop pins rather than every destination. The labelled rail is 112px from 768px and 200px from 1200px. Capture, All Spaces and Account remain permanent paths. Working layouts add context columns as space permits; Library's selected detail panel appears from 1200px. Existing records and mutations remain shared across all layouts.

### Future modules

Trips, Fitness, Habits/Routines, Events/Appointments, and later modules register in the shared navigation configuration. A module can appear as a disabled future destination before implementation, then become available and optionally pinnable without redesigning the shell.

## Interface and theme architecture

The neutral interface uses shared layout, spacing, card, control, icon, and heading conventions defined in `docs/interface-rules.md`.

A theme is applied at the document root through `data-theme` and shared CSS variables. The saved preference is applied before first paint to avoid a flash of the Default palette. Themes may change:

- page and surface colours;
- foreground and muted colour scales;
- primary actions;
- borders and restrained line treatment;
- the centre Capture artwork on phone and desktop;
- the browser theme colour.

They do not change routes, information hierarchy, touch targets, or workflows. Danger, Waiting, success, disabled, and focus meaning remains understandable across themes.

The current game artwork is packaged as one small sprite, with the Pokémon symbol rendered as a crisp vector. Advanced art-direction effects remain later optional work.

The phone dock remains visible during editing and uses visualViewport geometry when the software keyboard overlays the layout viewport. Page viewport metadata follows the device-selected theme; manifest colors remain the neutral installation/launch fallback. Actual Android system-bar behavior requires installed-device verification.

## PWA, offline, and notification strategy

Delivered layers are:

1. web-app manifest and mobile metadata;
2. home-screen installation with standard, maskable, and Apple icons;
3. authenticated multi-device persistence;
4. opt-in server-driven Weekly Review Web Push reminders;
5. a root-scope service worker with a pre-cached Capture-only fallback and durable duplicate-safe pending queue.

The service worker does not cache authenticated application HTML or personal API responses. A prepared installed PWA uses normal network-first navigation and serves the dedicated offline Capture page only when navigation cannot reach the server.

Weekly Review background delivery uses device-scoped Push subscriptions, device timezones, an hourly Pi worker, and a root-scope service-worker push handler. Saturday remains the intended review day; an unsubmitted review can trigger one neutral due reminder per local day from Saturday through Friday after 08:00. PCC does not add a second global in-app reminder banner.

Push remains deliberately Weekly Review-specific. Broader notifications and full offline editing are not implied by this capability. Personal Expenses does not widen the offline promise.

## Domain model

Domain logic in `src/domain/` is plain TypeScript and is independent of React and PostgreSQL.

### Item

`Item` provides the shared lifecycle for captured records:

- identity, title, description, kind, area, status, and timestamps;
- prior status metadata for correct reopen and archive restoration;
- an optional task check-in date and unset-by-default High/Medium/Low priority;
- a project-action timeline for projects;
- completion metadata used by Weekly Review and history.

Status transitions, completion, archival, task-date rules, review periods, and snapshot normalisation are implemented in domain functions rather than duplicated across pages.

### Project actions

Projects preserve a sequence of action points and may contain several independently open actions. Each action may be dated or undated and may have optional High/Medium/Low priority. Priority does not imply a date or weekly selection. Completed and rescheduled actions retain dates, notes, and history.

A project with no open actions becomes Waiting. Adding an action reactivates it. Project completion is a separate explicit action with required takeaways; completing one action never completes the project implicitly.

### Standalone tasks

Tasks represent one-off actions that do not need a project timeline. They have a title, optional notes, area, and optional check-in date. Undated tasks remain open without age-based warnings. Completed tasks leave the active Tasks view while retaining metadata required for Weekly Review, export, and backup.

### Thoughts and Notes

Thoughts are retained observations that remain read-only by default and do not use normal deletion or completion workflows.

Notes are editable reference records. Their first line is the implicit title, cards use persistent manual ordering, and text autosaves rather than relying on a lossy Cancel action. Storage remains ordinary text; a constrained Markdown subset supplies useful formatting and safe preview rendering without turning Notes into arbitrary HTML. Notes remain distinct from Thoughts throughout Inbox organisation, views, import, export, backup, and restore.

### Book Library

A book reuses the existing item snapshot with a versioned Library payload. Reading state, ownership, and priority remain independent so generated views can be derived without duplicating records. Optional dates, 0–10 ratings, thoughts/takeaways, and Up next ordering are preserved in the same canonical snapshot.

The default My library view includes `ownership === "owned"` or `ownership === "borrowed"`; Owned remains an explicit filter; Wishlist is an explicit view and is excluded from ordinary reading-state views. Sorting the owned shelf is derived from the overall score (rated high to low) with unrated books retaining title order. No extra stored shelf tables are needed.

Original cover uploads are private user-scoped files. The authenticated cover endpoint generates a bounded WebP display response on request, uses private browser caching and ETag revalidation, and falls back to the original bytes if optimisation fails. Backups preserve the original upload tree, not a second derivative store.

### Personal Expenses

Expense state extends the same personal-data snapshot with:

- `expenseTransactions` — user-scoped expense and income records;
- `expenseSettings` — EUR/settings shape retained for snapshot compatibility;
- `expenseReconciliation` — legacy weekly-check state retained for normalization/round-trip compatibility but no longer exposed in the UI.

Amounts are stored as positive integer cents. Type/category combinations and calendar dates are validated in the domain layer. Expense categories map to Essentials, Fun, or Future You; income categories remain separate.

The current 50/30/20 reference is a code-level constant rather than a mutable in-app setting. Monthly summaries are derived from canonical transactions:

- bucket actual percentages are each bucket's share of total monthly outflows;
- absolute target cents remain 50/30/20 percentages of recorded monthly income;
- net cash flow is income minus all outflows;
- the Fun Fund is derived from monthly income and Fun spending from its start month onward, rolls unused allowance forward, and floors at zero.

Insights also derives data directly from the same transactions. Date presets/custom month ranges filter expense records; optional category selection either leaves the result grouped by category or groups the selected category by normalized transaction description. Total spending, counts, average/month, donut segments, and monthly trend values are calculated client-side from the filtered canonical records. There is no separate analytics database or reporting table.

Older snapshots continue to normalize safely, including the historical reconciliation marker and settings shape, so the current feature requires no PostgreSQL schema migration. Import/export and database/off-site backups automatically include expense state.

### Weekly Review

One review period opens each Saturday for the immediately preceding Saturday-to-Friday period. A draft remains tied to that period through Friday, completion locks that period, and a new Saturday replaces an unfinished older draft.

Generated context includes:

- projects needing an action or dated-action response;
- project actions opened and completed during the period;
- projects completed during the period;
- open tasks;
- tasks completed during the period;
- thoughts added during the period;
- books started or finished during the period when dates exist.

## Weekly Rhythm persistence

Weekly Rhythm is stored inside the existing per-user `PersonalDataSnapshot`; it does not introduce a new database table.

The snapshot contains three separate structures:

- `rhythmTemplates` — active/paused weekly intentions and optional preferences;
- `rhythmCompletions` — timestamped completion events used to derive weekly progress and preserve bounded history;
- `weeklyFocuses` — week-scoped references to canonical Tasks or Project Actions rather than duplicated work records.

The planning week is deterministic **Saturday-to-Friday**, matching Weekly Review. Completing or deleting canonical work causes Weekly Focus resolution to stop surfacing that work without copying completion state into the focus record.

Rhythm mutations use the normal revisioned Personal Data mutation path, export/import, browser fallback, PostgreSQL persistence, and backup/restore flow. They are explicitly excluded from Google Calendar projection reconciliation because a Rhythm change does not change a dated Task or Project Action.

The `/rhythm` screen combines Rhythm progress, Weekly Focus, dated canonical work, and read-only fixed commitments from the existing Calendar/Agenda integration. PCC-projected Task/Project Calendar events are filtered from the fixed-commitment list to avoid showing the same work twice.

Weekly Review consumes derived Rhythm progress and unfinished Weekly Focus. Personal Context exposes Rhythm as its own explicit bounded domain.

## Personal Context Layer

Cross-space integrations consume a deterministic Personal Context Layer implemented in `src/domain/personal-context.ts`.

The layer reads the already-normalised per-user `PersonalDataSnapshot`; it does not create a second store or require a database migration. Callers explicitly select from the supported domains:

- Projects;
- Tasks;
- Weekly Reviews;
- Weekly Rhythm;
- Thoughts;
- Notes;
- Library;
- Food;
- Expenses.

The builder returns a versioned read-only representation with stable record IDs, bounded record counts, bounded recent history, bounded text, and bounded open project actions. Domain-specific encodings such as Book, Media, and Recipe metadata are parsed before exposure rather than leaking their storage representation.

The authenticated `/api/personal-context` route resolves the current session user before loading the canonical snapshot. Its domain parser rejects undeclared domains. Keychain is excluded by construction: the context module has no Keychain import, no Keychain domain value, and no generic database access path.

The Context Inspector at `/spaces/context` calls the same endpoint and renders the exact representation plus an approximate size/token count. It is an inspection/debug surface, not a separate source of truth.

Calendar and Markets are intentionally absent from the first context version. They can be added later when a concrete integration requires a deliberate representation.

### Retrieval is a separate layer

The bounded Personal Context representation is **not** the future search universe for an Advisor.

Record-count, recency, and text limits protect the active representation sent to a consumer. They do not imply that older eligible records should become undiscoverable.

The planned retrieval architecture introduces three distinct layers:

1. **canonical archive** — the complete retained PCC records in their normal domains;
2. **retrieval corpus** — derived searchable documents with stable source IDs, text, dates, and metadata;
3. **resolved context bundle** — the small ranked/current subset selected for one question and constrained by a token/character budget.

A future Context Planner may select domains and searches from a free-form question, but PCC executes and validates retrieval. The model never receives unrestricted SQL access.

Retrieval should combine exact/lexical matching, metadata/current-state boosts, and later semantic similarity where useful. The record cap applies after retrieval/ranking, not before.

See [`context-retrieval-memory.md`](context-retrieval-memory.md).

## Google Calendar projection

The optional Calendar integration stores one encrypted refresh-token connection per application user plus durable source-to-event mappings.

The projection includes:

- dated open Tasks;
- every dated open project action whose project is active and not archived or completed;
- planned Planner Sessions that do not have a recorded outcome.

Tasks and Project Actions become all-day events. Planner Sessions become timed events in the planner's configured timezone. The existing user-scoped mapping stores each session ID as its source key, so a reschedule updates the mapped event and deletion/outcome removes it. Relevant item/project/planner mutations trigger reconciliation; review-only and expense-only mutations do not. Calendar failure is recorded and surfaced to the user, but never rolls back a successful canonical Personal Control Center mutation. Planner projections are excluded from fixed-commitment availability so they cannot block their own rescheduling.

The integration is one-way. Direct Google-side edits are not imported, and the app does not write to the user's primary calendar.

## Relational schema

PostgreSQL stores authentication, personal state, and integration metadata in a small schema:

- `users` — identity, role, status, password hash, and timestamps;
- `personal_data_state` — one revisioned snapshot per user, including Personal Expenses state;
- `personal_data_imports` — idempotency records for browser-data imports;
- `auth_sessions` and `user_invites` — hashed tokens and expiry metadata;
- Google Calendar connection and event-mapping tables — encrypted credentials, secondary-calendar identity, source/event IDs, sync hashes, and errors;
- `schema_migrations` — applied migration versions.

The snapshot model was chosen over a fully normalised item schema to keep lifecycle changes atomic and the private deployment simple. More normalised reporting tables can be introduced later if querying needs justify them. The current expense workload is small enough that monthly summaries, Fun Fund state, category/description breakdowns, and trend data are derived directly from the snapshot.

## Private file storage

`UPLOAD_ROOT` is mounted from `./data/uploads` and stores user-scoped files outside the application container:

```text
<user-id>/review-photos/<photo-id>
<user-id>/book-covers/<cover-id>
```

The server generates opaque IDs, validates file signatures and size limits, resolves paths inside the authenticated user's directory, and never exposes arbitrary filesystem paths.

The backup service creates a paired upload archive with every database dump, and restic snapshots include the raw upload tree for deduplication.

## Security boundaries

Implemented controls include:

- secrets in ignored deployment files and read-only secret mounts, never browser code;
- application-layer user isolation on every personal-data, integration, and filesystem operation;
- `scrypt` password hashing and timing-safe comparison;
- SHA-256 storage of session and invitation tokens rather than raw tokens;
- global and per-account login throttling with fixed dummy password work;
- HTTP-only, `SameSite=Lax` sessions and Secure cookies in production;
- user-scoped upload paths, server-generated UUID references, size limits, and file-signature validation;
- AES-256-GCM encryption of Google refresh tokens at rest;
- PostgreSQL and app endpoints kept off public interfaces;
- client-side encryption before backup data reaches R2;
- validated local and off-site restore preparation before destructive application.

Personal Expenses inherits the same authenticated user scope and backup boundary as the rest of the snapshot. It introduces no bank credential, account number, Open Banking token, or additional secret-storage path.

The current user-isolation and rate-limit model is appropriate for one trusted application process. A future multi-process or collaborative deployment would require revisiting shared rate-limit state, concurrency, and authorisation design.

## Architecture decision records

Use short records for choices that would be expensive or confusing to revisit. Each record should include context, decision, consequences, and status.


## Optional owner chat (disabled by default)

Talk to Rem adds a pinnable, phone-first conversation destination with
cookie-owner-bound private routes and a host-only Unix-socket adapter. It adds
no automatic context collection, transcript archive or live configuration. It
remains off until separately authorized provisioning and rollout verification. See
[Rem chat](rem-chat.md) for the contract, restrictions and remaining gates.

## Reviewable planner proposals

Assistant planner submissions write only to `planner_proposals`, a user-scoped durable draft table, and acknowledge optional `planner_requests`. No assistant route changes canonical sessions. An authenticated same-origin browser decision checks revision, source references, mobility and fresh Google Calendar busy intervals. A transaction locks the draft and `personal_data_state`, applies only explicit reviewed session changes, and records the applied revision. The existing Calendar projection runs afterward and its result is stored on the proposal; projection failure does not reverse the canonical approval. Drafts are included in full PostgreSQL backups but not the personal-data snapshot export.
