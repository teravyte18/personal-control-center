# Planning refinements checkpoint

Baseline: main after PR #132 (`963a3c8`). Branch: `agent/planning-refinements`.

## First interaction slice

Tasks and project actions share title-only quick-add (Enter adds) and an explicit
Save changes editor for all fields. Completion stays separate from selection.
Selection remains after saving, and default task ordering uses creation time so
editing fields does not move a row. Empty/default list metadata is omitted.

Project detail is now a regular working page within the shell rather than a
modal that makes navigation inert. Project selection lives in the URL to support
sidebar navigation and browser Back. Other dialog focus traps remain unchanged.

## Resume and verification limits

The initial temporary checkout and fictional screenshots were lost in an
environment restart. The changes were recreated in a persistent isolated clone.
No merge, deployment, production-data change, or Rem change was performed.
Capture → Inbox, manual Week selection, and AI off remain required regressions.

Before continuing: rerun browser-only desktop/phone interactions with fictional
data and capture screenshots. The earlier baseline reproduction confirmed that
the project modal made the rail inert. Its replacement still needs mouse,
keyboard and Back verification in this checkout. Recovered code passes lint, TypeScript (with locked dependencies), and 18
targeted domain tests. Full tests/build/Compose checks
remain required before handoff.

Next slices, in order: project action split pane and optional task/action
priority; freeform Weekly Review and History; floating mobile dock and Android
theme/safe-area behavior; borrowed shelf fix and shared Library controls;
listening-led Music. No installed Android device verification has been performed.

## Tasks and Projects layout/priority

Shared-interaction browser checks passed at 1280px and 390px, including Enter,
explicit save, row selection, separate completion controls, mouse/keyboard rail
navigation, and Back from another space into a project. Fictional screenshots
are retained outside Git. A local-only feedback bug was corrected: an expected
initial server-unavailable error in browser-only mode no longer masks local save
success. Production failures still show as failures.

Project detail now uses the width for the list and selected editor, stacked on
phone. Done starts collapsed. Waiting remains a project state; no per-action
Waiting workflow was invented. Default action order stays stable while editing;
explicit priority sort may change placement. Existing Next ordering seeds the
list on opening. Optional High/Medium/Low priority is validated in snapshot and
mutation boundaries, clears explicitly, and does not add dates or Week focus.
Existing records normalize to unset. Targeted domain regressions pass.

## Review checkpoint

New entries use a large growing autosaving reflection, stored in the existing
`happened` field; this needs no schema migration. Legacy draft sections are
retained read-only under Earlier draft sections, and completed entries preserve
their original text. Location/photo remain optional. Draft writes debounce and
flush on blur, completion, page hide, visibility changes, and leaving the page.
History keeps its toggle in a sticky week header, hides empty sections, retains
focus, and animates the inline reveal with a reduced-motion override.

Lint, TypeScript, 10 targeted Review/Rhythm tests, and fictional 1280px/390px
browser checks passed: growing editor, debounced persistence, legacy long entry,
empty-section suppression, sticky toggle, keyboard focus and no horizontal
overflow. Screenshots remain outside Git. Priority persistence and explicit sort
also passed browser checks. Next: floating dock and theme/safe-area behavior.

## PWA/navigation checkpoint

The phone dock floats above a separate theme-background safe area, retains the
four configured pins and permanent Capture, and keeps All Spaces in the header.
It stays visible during editing; visualViewport geometry raises it above an
overlaid keyboard, while resizes-content browsers position it in the resized
viewport. Main content keeps bottom clearance. Desktop navigation stays intact.
The saved page theme updates viewport metadata at hydration and stays synchronized
when Next replaces metadata. The manifest keeps a neutral installation/launch
fallback because the theme preference is per device, not a server account value.

Lint/TypeScript and 18 targeted theme/navigation/keyboard/offline checks pass.
Browser checks pass for saved dark theme metadata, one theme-color meta, floating
dock bounds, editing visibility, All Spaces, and desktop rail. Desktop viewport
simulation does not validate Android system bars, gesture insets or the actual
software keyboard. Those need an installed-app real-device check. Android Share
is deferred rather than expanding the authenticated capture/PWA boundary here.

## Borrowed shelf checkpoint

My library now includes Owned and Borrowed independently of reading stage. Owned
remains an explicit shelf/filter; Wishlist stays separate. Default sorting keeps
rated-first behavior for the expanded My library shelf. Eleven Library domain
tests pass. A borrowed fixture without a reading stage passes default and search
at 1280px and 390px, while Owned excludes it. Screenshots retained outside Git.


## Shared Library checkpoint

Books, Movies and Series now share search/shelf placement, list/grid and sort
controls. Layout preference carries across tabs on this browser. Progress fields
remain unchanged. Games is sketched in media-library.md and deferred because its
progress states do not cleanly reuse film/episode fields. No backfill is required.
Lint, TypeScript, 18 Library/Media tests and desktop/phone fictional browser checks
pass, including list/grid persistence across tabs and S2/E3 resume text. The full
domain suite currently passes all 261 tests, including the AI-off regressions.
Next: listening-led Music, then final full validation and draft PR.


## Music checkpoint

Listening leads with the last 30 days and a deterministic Rediscover list (five
qualified listens, no recorded listen for 180 days). Existing History, Archive,
sync and Surprise me remain intact. The new read-only endpoint rejects anonymous
requests with 401 and uses authenticated user scope for events and metadata joins.
Lint/TypeScript and 11 targeted Music tests pass. Fictional network fixtures pass
desktop/phone listening, Rediscover, Spotify links, empty/error/retry and archive
navigation checks. Real database query/isolation coverage is added to Compose CI;
it is not established by the browser mock. Next: final full checks and CI.


## Final validation and handoff

Implementation checkpoint: `a36cc24` plus the final documentation commit on
`agent/planning-refinements`. Draft PR: https://github.com/teravyte18/personal-control-center/pull/133
The persistent isolated checkout location is recorded in the private handoff.

Passed locally: lint; TypeScript; all 261 domain tests; production build on retry;
normal and Funnel Compose configuration checks with fictional values. The first
local build compiled/type-checked but stopped on Next's upgrade advisory; retry
exited successfully. Production audit has no high/critical findings, but reports
existing moderate Next.js advisories. This branch changes no dependencies.

Full GitHub CI passed for the implementation commit: Quality, Production stack
and Validate, run 48131403914. This includes the new Music listening/rediscovery
PostgreSQL test, authenticated user isolation, existing persistence/auth/upload/
PWA/Keychain/backup checks, and AI-off regressions. Final browser checks cover
Capture → Inbox → Task, undated/unset defaults, manual Week selection, project
completion as a separate form, selected-action restoration with Back, paused AI
pages/API, and every changed route at 1280px/390px.

Fictional screenshots and repeatable browser scripts are retained outside Git;
their location is recorded in the private handoff. They contain no production data.
The screenshot index identifies views captured at earlier slice checkpoints.

Unverified: installed Android system bars, actual keyboard and gesture-area
behavior. The manifest retains a neutral launch fallback; page theme follows the
saved device selection after hydration. Games and Android Share are deferred.
The Projects/Tasks mockup images were not present in the supplied attachment;
the written layout guidance and existing design system were used.

Next step: owner reviews the draft and screenshots, then checks the installed
Android PWA before approving merge/deployment. No merge or deployment is
performed or implied. Rem, production data and deployment configuration remain
untouched. No further code changes are required by the local/CI test results.
