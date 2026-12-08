# Pause PCC AI

The application defaults to `PCC_AI_ENABLED=0`. The app enforces the pause
before data retrieval, queue writes, draft submission and approval, or
transport calls. Existing notes, sessions, requests, proposals and grants
are retained. Existing grants can still be listed and revoked from Account.
Calendar, Spotify, data import/export, and local Book-cover OCR are outside
the switch.

## Deploy after approval

1. After review and merge, leave `PCC_AI_ENABLED` unset or set it to `0`
   in the Pi's operator-managed Compose environment. This patch adds no
   database migration.
2. Run `scripts/deploy-production.sh main` from the production checkout.
   The script takes the pre-deployment backups and handles the app/Funnel
   restart. Note the previous revision it records.
3. Check Home, Inbox, Week and Review with a normal browser session. Open
   `/spaces/rem`, `/spaces/context` and `/rhythm/plan` directly and
   confirm the paused page. Without sending a token, verify
   `GET /api/assistant/planner?mode=requests` returns the pause message
   with 503. With an authenticated browser session verify an empty JSON
   `POST /api/planner/requests/dispatch` also returns 503.
4. Existing PCC polling, dispatch, context and submission calls are refused
   even with a formerly valid grant. An external scheduler that calls its
   own model before contacting PCC can still use tokens independently.
   If a PCC-specific proactive job exists, record its scheduler ID and
   disable only that job after authorization. Leave standalone Rem,
   OpenClaw, the adapter, and their credentials in place.

## Rollback

For a full UI rollback, deploy the previously approved, known-good ref with
`scripts/deploy-production.sh <known-good-ref>`. The script expects a ref
it can fetch from origin. A revision from before the AI switch restores the
previous AI behavior, so verify the legacy opt-ins and scheduler state before
using it. No data restore is required for this patch.

To reopen the retained AI routes and direct pages on this release, set
`PCC_AI_ENABLED=1` in the operator-managed Compose environment and recreate
the app using the deployment procedure, with Tailscale recreated alongside it
on the Funnel deployment. Feature-specific opt-ins and access checks still
apply. Review retained pending requests before resuming polling. Re-enable
only a specifically paused scheduler job by its recorded ID.
