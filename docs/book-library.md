# Book Library

**Status: delivered in PR #32, with later cover, shelf/rating, and comic/sequential-work refinements.**

The Library is a books-first personal reading space. It is intentionally separate from Tasks, Projects, Notes, Thoughts, and later general-media ideas.

## Product model

Every Library Book record has a required title and optional author, edition note, cover, start/finish dates, and one flexible Thoughts and takeaways field.

A record can optionally be marked **Comic / sequential work**. Comic mode adds:

- reading format: Unspecified, Physical, Digital, or Both;
- free-form current issue / resume position;
- free-form issues-read history.

Issue fields deliberately accept labels and ranges such as `#6`, `#1–6`, `Vol. 2 #3`, or `Annual #1` instead of assuming simple integer numbering.

Three independent classifications generate useful views:

- reading state: Unread, Reading, Finished, Paused, or Abandoned;
- ownership: Unspecified, Owned, Borrowed, or Wishlist;
- priority: None, Up next, Soon, or Later.

Ratings are optional half-step values from 0 to 10 for Enjoyment, Impact, and Execution. The aggregate uses whichever dimensions are filled; an optional overall override preserves the dimensions. Zero remains distinct from Unrated. Legacy 0-to-5 ratings are read at twice their stored value. Existing v1/v2 records remain readable and are written to the version 3 Library payload on the record's next save.

Dates are optional historical context. Selecting Finished supplies today only when the finish date is empty, and the value can be changed or cleared.

## Library navigation

The default view is **My library**, which contains books marked Owned or Borrowed. Wishlist entries are intentionally excluded so a large wishlist does not clutter the bookshelf view; they appear only when the explicit Wishlist view is selected.

My library orders rated books from highest to lowest overall score. Unrated books follow the existing title ordering after the rated books. Reading states remain visible on each card rather than being split into separate default sections.

The compact interface also includes generated views for Currently reading, Up next, Owned unread, Wishlist, Finished, and Paused/abandoned; visible title/author search; expandable detailed filters with an active count; a current-view heading and result count; a responsive cover grid; and persistent earlier/later controls for Up next ordering.

Wishlist books are also excluded from the ordinary reading-state generated views, so Wishlist remains an intentional destination rather than leaking into Finished, Currently reading, or Paused/abandoned views.

Changing a book's properties moves it between generated views immediately without duplicating records.

## Persistence

The Library reuses the revisioned user-scoped personal-data snapshot. A versioned Library payload distinguishes a Book from a normal Note, avoiding a database migration while preserving server mutations, browser fallback, import, export, backups, and restore compatibility. Books are excluded from normal Notes and Thoughts views.

## Private covers

Original covers are stored under:

```text
UPLOAD_ROOT/<user-id>/book-covers/<cover-id>
```

Retrieval and deletion require the authenticated owner. JPEG, PNG, WebP, and GIF files up to 10 MB are accepted after signature validation. Original uploads remain unchanged and participate in local upload archives, R2/restic snapshots, and restore.

### Display delivery

The authenticated endpoint rotates according to metadata, fits inside 900 × 1350 without enlargement, encodes WebP at quality 84, and falls back to the original when optimisation fails. It returns private one-day caching, a seven-day stale-while-revalidate window, and ETag support so reopening Library avoids repeatedly transferring the original phone photo.

Display derivatives are generated in memory rather than persisted as a second recovery set.

## Cover-assisted title and author

The Book editor can use the existing cover image to prefill only **Title** and **Author**.

The workflow is deliberately lightweight:

1. add or keep the normal front-cover image;
2. choose **Recognize title & author**;
3. PCC preprocesses the image and runs Tesseract OCR locally inside the app container;
4. only recognized text fragments are sent to Open Library search;
5. PCC ranks catalogue results against the full OCR text;
6. only a clearly preferred title/author pair is returned;
7. the form fields are filled for review, but nothing is saved automatically.

The uploaded image itself is never sent to Open Library. Recognition works with both a newly selected unsaved image and an existing private cover.

Ambiguous results are intentionally rejected rather than guessed. This is especially relevant to comics, repeated titles, variants, and editions. A failed recognition leaves existing Title and Author values unchanged and manual entry remains the normal fallback.

The runtime includes English and Portuguese Tesseract language data. Recognition is occasional CPU work on the Raspberry Pi rather than a continuously running model.

## Comic / sequential-work support

Comic support is implemented as a mode inside Books rather than a fourth top-level Library shelf.

The Book editor exposes a **Comic / sequential** toggle. When enabled, it shows:

- **Format** — Unspecified, Physical, Digital, or Both;
- **Current issue / resume position** — free-form;
- **Issues read** — free-form ranges/labels.

Ownership remains independent from format:

- Owned/Borrowed/Wishlist answers **whether the work is possessed/wanted**;
- Physical/Digital/Both answers **how it is possessed/read**.

Library filters include Type and Format. Comic cards surface a Comic badge and current issue when present.

The first version deliberately does **not** require issue-by-issue catalogue completeness, variant-cover cataloguing, public publication metadata, or automatic issue-number validation.

The Personal Context Layer exposes content type, format, current issue, and issues-read data when present, so later retrieval/Advisor work can reason about comic progress without a separate Comic domain.

## Weekly Review and Calendar

A book appears in generated Review context when its optional start or finish date falls inside the reviewed period. Missing dates remain valid. Books do not create Google Calendar entries.

## Regression checklist

1. Open Library and confirm My library is the default and contains Owned and Borrowed books, including a borrowed record with no reading stage. Search for that record. Confirm Owned excludes it and Wishlist stays separate.
2. Confirm rated Owned books sort highest to lowest, followed by unrated books in title order.
3. Confirm Wishlist books appear only in the explicit Wishlist view and do not leak into reading-state views.
4. Create an Owned + Unread + Up next book and confirm it appears in the expected generated views without duplicates.
5. Reorder several Up next books, refresh, and confirm persistence.
6. Search by title/author and exercise detailed filters, including Type and Format.
7. Move a book through Reading and Finished, including editable/clearable optional dates.
8. Verify zero versus Unrated ratings, aggregate calculation, and overall override.
9. Save and reopen Thoughts and takeaways.
10. Upload, cache, replace, remove, back up, and restore a cover.
11. With a cover selected, run **Recognize title & author** and confirm a clear ordinary book prefills editable Title/Author without auto-saving.
12. Try an ambiguous/poor cover and confirm existing fields remain unchanged.
13. Organise an Inbox capture as Book and confirm context becomes initial takeaways.
14. Confirm Books remain absent from Notes and Thoughts.
15. Confirm dated reading activity appears in the correct Review period.
16. Create/edit a Comic record with Physical/Digital/Both format, a non-numeric current issue, and mixed issue ranges; refresh and confirm persistence.
17. Confirm Comic records remain inside ordinary Library shelves and do not leak into Notes.
18. Inspect Library Personal Context and confirm comic progress appears only on the Book record.
19. Confirm cross-account cover URLs remain inaccessible.

20. Open Add book using the keyboard: Title receives initial focus, Tab/Shift+Tab stay inside, and Escape/Cancel return focus to Add book. Repeat from an existing book launcher.

## Current boundaries

The delivered Library does not yet include issue-by-issue comic catalogues, automatic issue metadata/number validation, ISBN/barcode scanning, reverse-image cover matching, page progress, reading timers, highlights, ebook ingestion, detailed lending, social activity, AI summaries/recommendations, or automatic metadata saving.

Cover recognition is intentionally best-effort OCR + metadata matching rather than a general visual-recognition system.

## P2 presentation follow-up

Book views offer shelf order, reading first, title and highest score. Up next always preserves the manual queue, and sorting never changes shelf membership. Cards open the same full editor directly on phone and desktop.
