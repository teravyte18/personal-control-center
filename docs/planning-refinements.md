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
