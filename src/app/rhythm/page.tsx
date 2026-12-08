"use client";

import Link from "next/link";
import { workHref, type WorkSource } from "@/domain/work-links";
import { weeklyWorkKey } from "@/domain/planning-view";
import { useMemo, useState } from "react";
import {
  currentWeeklyFocus,
  focusMatches,
  getDatedRhythmWork,
  getRhythmPeriod,
  type WeeklyFocusSourceType,
} from "@/domain/weekly-rhythm";
import {
  getOpenProjectActions,
  isOpenTask,
  usePersonalData,
  useRhythmData,
} from "@/lib/personal-data";

type WorkCandidate = {
  key: string;
  sourceType: WeeklyFocusSourceType;
  sourceItemId: string;
  sourceActionId?: string;
  title: string;
  context: string;
};

function localDate(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(value: string, options: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) {
  return new Date(`${value}T12:00:00`).toLocaleDateString(undefined, options);
}

function formatPeriod(start: string, end: string) {
  return `${formatDate(start, { day: "numeric", month: "short" })} – ${formatDate(end, { day: "numeric", month: "short" })}`;
}

export default function RhythmPage() {
  const { items, toggleCompleted } = usePersonalData();
  const {
    weeklyFocuses,
    addWeeklyFocus,
    removeWeeklyFocus,
  } = useRhythmData();

  const period = useMemo(() => getRhythmPeriod(), []);
  const [addingWork, setAddingWork] = useState(false);
  const [selectedWork, setSelectedWork] = useState("");

  const datedWork = useMemo(() => getDatedRhythmWork(items, period), [items, period]);
  const focused = useMemo(
    () => currentWeeklyFocus(items, weeklyFocuses, new Date(`${period.start}T12:00:00`)),
    [items, period.start, weeklyFocuses],
  );

  const focusedKeys = new Set(focused.map(weeklyWorkKey));
  const otherDatedWork = datedWork.filter((entry) => !focusedKeys.has(weeklyWorkKey(entry)));

  const workCandidates = useMemo(() => {
    const candidates: WorkCandidate[] = [];
    for (const item of items) {
      if (isOpenTask(item)) {
        const alreadyFocused = weeklyFocuses.some((focus) => (
          focus.weekStart === period.start && focusMatches(focus, "task", item.id)
        ));
        if (!alreadyFocused) {
          candidates.push({
            key: `task|${item.id}|`,
            sourceType: "task",
            sourceItemId: item.id,
            title: item.title,
            context: "Task",
          });
        }
      }

      if (item.kind === "project" && !["completed", "archived"].includes(item.status)) {
        for (const action of getOpenProjectActions(item)) {
          const alreadyFocused = weeklyFocuses.some((focus) => (
            focus.weekStart === period.start && focusMatches(focus, "project-action", item.id, action.id)
          ));
          if (!alreadyFocused) {
            candidates.push({
              key: `project-action|${item.id}|${action.id}`,
              sourceType: "project-action",
              sourceItemId: item.id,
              sourceActionId: action.id,
              title: action.title,
              context: item.title,
            });
          }
        }
      }
    }
    return candidates.sort((left, right) => left.context.localeCompare(right.context) || left.title.localeCompare(right.title));
  }, [items, period.start, weeklyFocuses]);

  function addSelectedWork() {
    const candidate = workCandidates.find((entry) => entry.key === selectedWork);
    if (!candidate) return;
    addWeeklyFocus(candidate.sourceType, candidate.sourceItemId, candidate.sourceActionId);
    setSelectedWork("");
    setAddingWork(false);
  }

  return (
    <section className="pcc-week">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="mt-1 text-3xl font-semibold tracking-tight">This week</h2>
          <p className="pcc-context">{formatPeriod(period.start, period.end)} · Saturday–Friday</p>
        </div>
      </div>

      <div className="pcc-week-columns">
        <div className="min-w-0">
          <WeekSection
            title="Weekly focus"
            count={focused.length}
            action={(
              <button
                type="button"
                onClick={() => setAddingWork((value) => !value)}
                className="pcc-control"
              >
                {addingWork ? "Cancel" : "Add work"}
              </button>
            )}
          >
            {addingWork ? (
              <div className="mb-3 rounded-2xl border border-slate-200 bg-slate-50 p-3">
                {workCandidates.length ? (
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <select aria-label="Task or project action" className="input" value={selectedWork} onChange={(event) => setSelectedWork(event.target.value)}>
                      <option value="">Choose a Task or Project Action…</option>
                      {workCandidates.map((candidate) => (
                        <option key={candidate.key} value={candidate.key}>
                          {candidate.context}: {candidate.title}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!selectedWork}
                      onClick={addSelectedWork}
                      className="min-h-11 shrink-0 rounded-xl bg-slate-950 px-4 text-sm font-semibold text-white disabled:opacity-40"
                    >
                      Add
                    </button>
                  </div>
                ) : <p className="text-sm text-slate-500">No other open tasks or project actions to add.</p>}
              </div>
            ) : null}

            {focused.length ? (
              <div className="divide-y divide-slate-100">
                {focused.map((entry) => (
                  <div key={entry.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <WorkCompletion source={entry} title={entry.title} onComplete={() => toggleCompleted(entry.sourceItemId)} />
                    <Link
                      href={workHref(entry)}
                      className="min-w-0 flex-1"
                    >
                      <p className="pcc-record-title">{entry.title}</p>
                      <p className="pcc-record-meta">{entry.context}</p>
                      {entry.targetDate ? <WorkDate date={entry.targetDate} /> : null}
                    </Link>
                    <details className="pcc-row-menu">
                      <summary aria-label={`Options for ${entry.title}`}>⋯</summary>
                      <button type="button" onClick={() => removeWeeklyFocus(entry.id)}>Remove from this week</button>
                    </details>
                  </div>
                ))}
              </div>
            ) : <EmptyText>No work selected for this week.</EmptyText>}
          </WeekSection>
        </div>

        <div className="min-w-0">
          <WeekSection title="Other dated work" count={otherDatedWork.length}>
            {otherDatedWork.length ? (
              <div className="divide-y divide-slate-100">
                {otherDatedWork.map((entry) => (
                  <div key={entry.id} className="pcc-week-work-row">
                    <WorkCompletion source={entry} title={entry.title} onComplete={() => toggleCompleted(entry.sourceItemId)} />
                    <Link href={workHref(entry)} className="min-w-0 flex-1">
                      <p className="pcc-record-title">{entry.title}</p>
                      <p className="pcc-record-meta">{entry.context}</p>
                      <WorkDate date={entry.date} />
                    </Link>
                  </div>
                ))}
              </div>
            ) : <EmptyText>No other work dated this week.</EmptyText>}
          </WeekSection>
        </div>
      </div>
    </section>
  );
}

function WorkDate({ date }: { date: string }) {
  const overdue = date < localDate(new Date());
  return <p className={`pcc-record-meta ${overdue ? "pcc-overdue" : ""}`}>
    {overdue ? "Overdue · " : ""}{formatDate(date)}
  </p>;
}

function WorkCompletion({ source, title, onComplete }: { source: WorkSource; title: string; onComplete: () => void }) {
  return source.sourceType === "task"
    ? <input type="checkbox" checked={false} onChange={onComplete} className="pcc-task-check" aria-label={`Complete ${title}`} />
    : <Link href={workHref(source, true)} className="pcc-complete-action" aria-label={`Complete action: ${title}`} title="Complete action…"><span aria-hidden="true">✓</span></Link>;
}

function WeekSection({
  title,
  count,
  action,
  children,
}: {
  title: string;
  count: number;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section id={`week-${title.toLowerCase().replaceAll(" ", "-")}`} className="pcc-week-section" aria-label={title}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-baseline gap-2">
          <h3 className="pcc-section-title">{title}</h3>
          <span className="text-xs tabular-nums text-slate-400">{count}</span>
        </div>
        {action}
      </div>
      <div className="pcc-week-body">{children}</div>
    </section>
  );
}

function EmptyText({ children }: { children: React.ReactNode }) {
  return <p className="text-sm leading-6 text-slate-500">{children}</p>;
}
