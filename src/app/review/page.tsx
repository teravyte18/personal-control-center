"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ReviewHistory } from "@/components/review-history";
import { ReviewNotificationControl } from "@/components/review-reminder";
import { ReviewPhotoField } from "@/components/review-photo-field";
import { buildReviewContext, formatDate, type ReviewLine } from "@/domain/review-context";
import { formatReviewPeriod, getCurrentReviewPeriod, isReviewCompletedForPeriod, isReviewDraftForPeriod } from "@/domain/weekly-review";
import { useDebouncedField } from "@/hooks/use-debounced-field";
import type { Item } from "@/lib/personal-data";
import { usePersonalData, useReviewData, useRhythmData } from "@/lib/personal-data";

type Tab = "current" | "history";

export default function ReviewPage() {
  const { items } = usePersonalData();
  const { draft, history, loaded, updateDraft, completeReview } = useReviewData();
  const { rhythmTemplates, rhythmCompletions, weeklyFocuses } = useRhythmData();
  const [tab, setTab] = useState<Tab>("current");
  const [selectedReview, setSelectedReview] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const period = getCurrentReviewPeriod();
  const ready = isReviewDraftForPeriod(draft, period);
  const completed = isReviewCompletedForPeriod(history, period);
  const completedEntry = history.find((entry) => entry.periodStart === period.start && entry.periodEnd === period.end);
  const context = buildReviewContext(items, period, {
    templates: rhythmTemplates,
    completions: rhythmCompletions,
    focuses: weeklyFocuses,
  });
  const location = useDebouncedField(draft.location, (value) => updateDraft("location", value));
  const happened = useDebouncedField(draft.happened, (value) => updateDraft("happened", value));

  const flushReflection = happened.flush;
  const flushLocation = location.flush;
  useEffect(() => {
    const flush = () => { flushReflection(); flushLocation(); };
    const onVisibility = () => { if (document.visibilityState === "hidden") flush(); };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      flush();
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [flushReflection, flushLocation]);

  function finishReview() {
    if (!ready || completed) return;
    flushSync(() => {
      location.flush();
      happened.flush();
    });
    completeReview();
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2200);
    setTab("history");
  }

  return (
    <section>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-3xl font-semibold tracking-tight">Review</h2>
          <p className="mt-2 text-sm text-slate-500">Reviewing: {formatReviewPeriod(period)}</p>
        </div>
        <div className="pcc-view-controls">
          <TabButton active={tab === "current"} onClick={() => setTab("current")}>Current</TabButton>
          <TabButton active={tab === "history"} onClick={() => setTab("history")}>History</TabButton>
        </div>
      </div>

      {tab === "history" ? (
        <div className="mt-7">
          <ReviewHistory key={selectedReview ?? "history"} history={history} saved={saved} initialExpandedId={selectedReview} />
          {rhythmCompletions.length ? <Link href="/rhythm/history" className="pcc-control mt-4">Rhythm history</Link> : null}
        </div>
      ) : (
        <div className="mt-7 space-y-5">
          {!loaded || (!ready && !completed) ? (
            <div className="rounded-[2rem] border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Preparing this review period…</div>
          ) : completed ? (
            <div className="rounded-[2rem] border border-emerald-200 bg-emerald-50 p-7 text-emerald-950 shadow-sm">
              <p className="text-sm font-semibold">Review complete</p>
              <h3 className="mt-2 text-2xl font-semibold">Your review is saved.</h3>
              <p className="mt-3 text-sm leading-6 text-emerald-800">{completedEntry ? `Completed ${new Date(completedEntry.completedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}.` : "The completed review is available in History."}</p>
              <button type="button" className="pcc-control mt-4" onClick={() => { setSelectedReview(completedEntry?.id ?? null); setTab("history"); }}>Read completed review</button>
              <p className="mt-3 text-sm">The next review period starts Saturday.</p>
            </div>
          ) : (
            <>
              <div className="pcc-review-freeform pcc-panel">
                <GrowingReflection value={happened.value} onChange={happened.setValue} onBlur={happened.flush} />
                <p className="pcc-record-meta mt-3" role="status">Draft saves automatically.</p>
                {[["What went well?",draft.wentWell],["What felt difficult?",draft.difficult],["What did you learn or notice?",draft.learned],["What deserves attention next week?",draft.nextWeek]].some(([,value]) => value.trim()) ? <details className="mt-5"><summary className="pcc-control">Earlier draft sections</summary>{[["What went well?",draft.wentWell],["What felt difficult?",draft.difficult],["What did you learn or notice?",draft.learned],["What deserves attention next week?",draft.nextWeek]].filter(([,value])=>value.trim()).map(([label,value])=><section key={label} className="mt-4"><h3 className="pcc-record-meta">{label}</h3><p className="whitespace-pre-wrap mt-2">{value}</p></section>)}</details> : null}
                <details className="mt-5"><summary className="pcc-control">Location &amp; private photo</summary><div className="mt-4 grid gap-5 md:grid-cols-2"><Field label="Location"><input aria-label="Review location" className="input" value={location.value} onChange={event => location.setValue(event.target.value)} onBlur={location.flush} /></Field><Field label="Photo"><ReviewPhotoField photoName={draft.photoName} onChange={value => updateDraft("photoName",value)} /></Field></div></details>
                <button type="button" className="pcc-control theme-home-button mt-5" onClick={finishReview}>Complete review</button>
              </div>
              <div className="pcc-recorded-context">
                <h3 className="pcc-section-title">Recorded context</h3>
                <TextPanel
                  title={`Needs attention (${context.attention.length})`}
                  entries={context.attention}
                  emphasis
                  emptyLabel="Nothing needs attention."
                />
                {context.rhythmProgress.length ? <TextPanel title={`Weekly rhythm (${context.rhythmProgress.length})`} entries={context.rhythmProgress} /> : null}
                {context.unfinishedFocus.length ? <TextPanel title={`Weekly focus still open (${context.unfinishedFocus.length})`} entries={context.unfinishedFocus} /> : null}
                {context.openedActions.length ? <TextPanel title={`Actions opened (${context.openedActions.length})`} entries={context.openedActions} /> : null}
                {context.completedActions.length ? <TextPanel title={`Actions completed (${context.completedActions.length})`} entries={context.completedActions} /> : null}
                {context.completedProjects.length ? <ItemPanel title={`Projects completed (${context.completedProjects.length})`} items={context.completedProjects} /> : null}
                {context.openTasks.length ? <ItemPanel title={`Open tasks (${context.openTasks.length})`} items={context.openTasks} /> : null}
                {context.completedTasks.length ? <ItemPanel title={`Tasks completed (${context.completedTasks.length})`} items={context.completedTasks} /> : null}
                {context.thoughts.length ? <ItemPanel title={`Thoughts added (${context.thoughts.length})`} items={context.thoughts} /> : null}
                {context.startedBooks.length ? <TextPanel title={`Books started (${context.startedBooks.length})`} entries={context.startedBooks} /> : null}
                {context.finishedBooks.length ? <TextPanel title={`Books finished (${context.finishedBooks.length})`} entries={context.finishedBooks} /> : null}
              </div>


            </>
          )}
          <ReviewNotificationControl />
        </div>
      )}
    </section>
  );
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} className={`min-h-11 rounded-xl px-4 text-sm font-semibold ${active ? "bg-white text-slate-950 shadow-sm" : "text-slate-500"}`}>{children}</button>;
}

function TextPanel({
  title,
  entries,
  emphasis = false,
  emptyLabel = "Nothing recorded.",
}: {
  title: string;
  entries: ReviewLine[];
  emphasis?: boolean;
  emptyLabel?: string;
}) {
  const tone = emphasis && entries.length
    ? "border-slate-200 border-l-4 border-l-rose-500 bg-white"
    : "border-slate-200 bg-white";
  return <section className={`rounded-2xl border p-4 shadow-sm ${tone}`}><h3 className="text-sm font-semibold text-slate-800">{title}</h3>{entries.length === 0 ? <p className="mt-3 text-xs leading-5 text-slate-400">{emptyLabel}</p> : <ul className="mt-3 space-y-3">{entries.slice(0, 6).map((entry) => <li key={entry.id} className="text-sm leading-5 text-slate-700"><p className="font-medium">{entry.text}</p>{entry.detail ? <p className="mt-1 text-xs text-slate-500">{entry.detail}</p> : null}</li>)}</ul>}</section>;
}

function ItemPanel({ title, items }: { title: string; items: Item[] }) {
  return <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><h3 className="text-sm font-semibold text-slate-800">{title}</h3><ul className="mt-3 space-y-2">{items.slice(0, 8).map((item) => <li key={item.id} className="text-sm leading-5 text-slate-700"><p className="font-medium">{item.title}</p>{item.kind === "task" && item.checkInDate ? <p className="mt-1 text-xs text-slate-500">Check in {formatDate(item.checkInDate)}</p> : null}</li>)}</ul></section>;
}
function Field({ label, children }: { label: string; children: React.ReactNode }) { return <div className="text-sm font-medium text-slate-700"><span className="mb-2 block">{label}</span>{children}</div>; }
function GrowingReflection({ value, onChange, onBlur }: { value: string; onChange: (value: string) => void; onBlur: () => void }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${Math.max(360, element.scrollHeight)}px`;
  }, [value]);
  return <label className="block"><span className="sr-only">Weekly reflection</span><textarea ref={ref} aria-label="Weekly reflection" className="input pcc-review-writing" value={value} onChange={event => onChange(event.target.value)} onBlur={onBlur} placeholder="Write your week…" /></label>;
}
