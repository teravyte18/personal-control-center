"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRef } from "react";
import { compareWorkPriority, type WorkPriority } from "@/domain/work-priority";
import { PriorityField, PriorityBadge } from "@/components/work-priority";
import { WorkQuickAdd } from "@/components/work-quick-add";
import { WorkEditor } from "@/components/work-editor";
import { isProjectActionPastCheckIn } from "@/domain/project-dates";
import { focusMatches, getRhythmPeriod } from "@/domain/weekly-rhythm";
import {
  areaLabels,
  getCompletedProjectActions,
  getOpenProjectActions,
  type AreaId,
  type Item,
  type ItemStatus,
  type ProjectAction,
  usePersonalData,
  useRhythmData,
} from "@/lib/personal-data";

const projectStatuses: Array<{ value: ItemStatus; label: string }> = [
  { value: "active", label: "Active" },
  { value: "in-progress", label: "In progress" },
  { value: "waiting", label: "Waiting" },
  { value: "incubating", label: "Incubating" },
];

type ProjectActionEdit = Pick<ProjectAction, "title" | "targetDate" | "details" | "priority"> & {
  rescheduleNote?: string;
};

export function ExpandButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-600">
      <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="1.8">
        <path d="M8 3H3v5M16 3h5v5M8 21H3v-5M21 16v5h-5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

export function ProjectDetail({ project, onClose, accomplishment = false, archived = false, initialActionId = "", completeAction = false }: { project: Item; onClose: () => void; accomplishment?: boolean; archived?: boolean; initialActionId?: string; completeAction?: boolean }) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const { updateItem, addProjectAction, updateProjectAction, completeProjectAction, toggleCompleted, archiveItem, restoreArchivedItem } = usePersonalData();
  const { weeklyFocuses, addWeeklyFocus, removeWeeklyFocus } = useRhythmData();
  const rhythmPeriod = getRhythmPeriod();
  const [editingProject, setEditingProject] = useState(false);
  const [completingActionId, setCompletingActionId] = useState<string | null>(() => completeAction && getOpenProjectActions(project).some(action => action.id === initialActionId) ? initialActionId : null);
  const [editingActionId, setEditingActionId] = useState<string | null>(completeAction ? null : initialActionId || getOpenProjectActions(project)[0]?.id || null);
  const [completingProject, setCompletingProject] = useState(false);
  const [sort, setSort] = useState("added");
  const [showFullHistory, setShowFullHistory] = useState(false);
  // Keep the list stable as fields change; priority ordering is explicitly selected.
  const [initialOrder] = useState(() => getOpenProjectActions(project).map(action => action.id));
  const stableOrder = [...initialOrder, ...project.actions.map(action => action.id).filter(id => !initialOrder.includes(id))];
  const nextId = stableOrder.find(id => project.actions.some(action => action.id === id && !action.completedAt));
  const openActions = project.actions.filter(action => !action.completedAt).sort((a,b) => a.id === nextId ? -1 : b.id === nextId ? 1 : sort === "priority" ? compareWorkPriority(a,b) || stableOrder.indexOf(a.id)-stableOrder.indexOf(b.id) : stableOrder.indexOf(a.id)-stableOrder.indexOf(b.id));
  const completingAction = openActions.find((action) => action.id === completingActionId);
  const editingAction = openActions.find((action) => action.id === editingActionId);
  const statusLabel = projectStatuses.find((option) => option.value === project.status)?.label ?? project.status;
  const readOnly = archived || accomplishment;

  function selectAction(id: string, completing = false) {
    setEditingActionId(completing ? null : id);
    setCompletingActionId(completing ? id : null);
    setCompletingProject(false);
    if (window.location.pathname === "/projects") {
      const url = new URL(window.location.href);
      url.searchParams.set("action", id);
      if (completing) url.searchParams.set("complete", "1");
      else url.searchParams.delete("complete");
      window.history.replaceState(null, "", url);
      window.dispatchEvent(new PopStateEvent("popstate"));
    }
  }

  useEffect(() => {
    if (!initialActionId) return;
    const target = dialogRef.current?.querySelector<HTMLElement>(completeAction ? "[data-action-completion]" : "[data-selected-action='true']");
    target?.scrollIntoView({ block: "center" });
    target?.focus({ preventScroll: true });
  }, [initialActionId, completeAction, dialogRef]);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [onClose]);

  return (
    <div ref={dialogRef} role="region" aria-label={project.title} tabIndex={-1} className="pcc-project-workspace">
      <header className=" border-b border-slate-200 bg-slate-50/95 px-4 py-3 backdrop-blur sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <button type="button" onClick={onClose} className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700" aria-label="Close project">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="1.8"><path d="m15 18-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          {!archived && !accomplishment ? <button type="button" onClick={() => setEditingProject((value) => !value)} className="min-h-10 rounded-xl px-3 text-xs font-semibold text-slate-500">{editingProject ? "Cancel" : "Edit project"}</button> : <span />}
        </div>
      </header>

      <div className="pt-6 pb-8">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">
          <span>{areaLabels[project.area]}</span><span aria-hidden="true">·</span><span>{archived ? "Archived" : accomplishment ? "Completed" : statusLabel}</span>
        </div>
        <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">{project.title}</h2>
        {project.description ? <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-slate-600">{project.description}</p> : null}

        {project.projectTakeaways ? (
          <section className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-700">Project takeaways</p>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-emerald-950">{project.projectTakeaways}</p>
          </section>
        ) : null}

        {editingProject && !readOnly ? <ProjectEditForm project={project} updateItem={updateItem} onSaved={() => setEditingProject(false)} /> : null}

        <section className="mt-8 pcc-project-actions-grid">
          <div className="pcc-project-actions-list">
          <div className="flex items-end justify-between gap-4">
            <div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">Next steps</p><h3 className="mt-1 text-xl font-semibold text-slate-950">{accomplishment ? "Unfinished actions" : "Open actions"}</h3></div>
            <span className="text-xs text-slate-400">{openActions.length} open</span>
          </div>

          <label className="pcc-sort">Sort<select className="input" aria-label="Sort actions" value={sort} onChange={event => setSort(event.target.value)}><option value="added">Added</option><option value="priority">Priority (Later)</option></select></label>
          {openActions.length ? (
            <div className="mt-5 space-y-3">
              {openActions.map((action) => (
                <div key={action.id} tabIndex={-1} data-selected-action={action.id === editingActionId} className="pcc-project-action-target">
                <OpenActionCard
                  key={action.id}
                  action={action}
                  primary={action.id === nextId}
                  readOnly={readOnly}
                  weeklyFocusId={weeklyFocuses.find((focus) => (
                    focus.weekStart === rhythmPeriod.start
                    && focusMatches(focus, "project-action", project.id, action.id)
                  ))?.id}
                  onToggleWeeklyFocus={(focusId) => {
                    if (focusId) removeWeeklyFocus(focusId);
                    else addWeeklyFocus("project-action", project.id, action.id);
                  }}
                  onComplete={() => selectAction(action.id, true)}
                  onEdit={() => selectAction(action.id)}
                />
                </div>
              ))}
            </div>
          ) : <p className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500">{project.status === "waiting" ? "Waiting · No open actions." : "No open actions."}</p>}

          {!readOnly ? <WorkQuickAdd label="Add an action" onAdd={title => { addProjectAction(project.id, title, "", ""); return true; }} /> : null}
          </div><div className="pcc-project-selected" aria-label="Selected action">
          {editingAction && !readOnly ? <EditActionForm action={editingAction} onCancel={() => setEditingActionId(null)} onSave={(title, date, details, note, priority) => { const updates: ProjectActionEdit = { title, targetDate: date, details, rescheduleNote: note, priority }; updateProjectAction(project.id, editingAction.id, updates); }} /> : null}
          {completingAction && !readOnly ? <div tabIndex={-1} data-action-completion><CompleteActionForm action={completingAction} hasOtherOpenActions={openActions.length > 1} onCancel={() => setCompletingActionId(null)} onComplete={(note, nextTitle, nextDate, nextDetails) => { const resolution = nextTitle.trim() ? "next-action" : openActions.length > 1 ? "keep-active" : "waiting"; completeProjectAction(project.id, completingAction.id, note, resolution, nextTitle, nextDate, nextDetails); setCompletingActionId(null); }} /></div> : null}
          </div>
        </section>

        <details className="mt-10 border-t border-slate-200 pt-5">
          <summary className="pcc-control">Done · {getCompletedProjectActions(project).length}</summary>
          <div className="flex items-end justify-between gap-4">
            <div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-400">Progress</p><h3 className="mt-1 text-xl font-semibold text-slate-950">Completed action history</h3></div>
            <span className="text-xs text-slate-400">{getCompletedProjectActions(project).length} completed</span>
          </div>
          <CompletedTimeline project={project} showAll={showFullHistory} />
          {getCompletedProjectActions(project).length > 3 ? <button type="button" onClick={() => setShowFullHistory((value) => !value)} className="mt-3 min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700">{showFullHistory ? "Show recent history" : "View full history"}</button> : null}
        </details>

        {!archived && !accomplishment ? (
          <section className="mt-10 border-t border-slate-200 pt-8">
            <h3 className="text-lg font-semibold text-slate-950">Project outcome</h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">Finish the project when the outcome is achieved.</p>
            <button type="button" onClick={() => { setCompletingProject((value) => !value); setCompletingActionId(null); setEditingActionId(null); }} className="mt-4 min-h-11 rounded-xl bg-emerald-900 px-4 text-sm font-semibold text-white">
              {completingProject ? "Cancel completion" : "Complete project"}
            </button>
            {completingProject ? <CompleteProjectForm openActionCount={openActions.length} onCancel={() => setCompletingProject(false)} onComplete={(takeaways) => { updateItem(project.id, { projectTakeaways: takeaways }); toggleCompleted(project.id); }} /> : null}
          </section>
        ) : null}

        <div className="mt-8 flex flex-wrap gap-2 border-t border-slate-200 pt-6">
          {archived ? <button type="button" onClick={() => restoreArchivedItem(project.id)} className="min-h-11 rounded-xl bg-slate-950 px-4 text-sm font-semibold text-white">Restore project</button> : (
            <>
              {accomplishment ? <button type="button" onClick={() => toggleCompleted(project.id)} className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700">Reopen project</button> : null}
              <button type="button" onClick={() => archiveItem(project.id)} className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-500">Archive project</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function OpenActionCard({
  action,
  primary,
  readOnly,
  weeklyFocusId,
  onToggleWeeklyFocus,
  onComplete,
  onEdit,
}: {
  action: ProjectAction;
  primary: boolean;
  readOnly: boolean;
  weeklyFocusId?: string;
  onToggleWeeklyFocus: (focusId?: string) => void;
  onComplete: () => void;
  onEdit: () => void;
}) {
  const overdue = isProjectActionPastCheckIn(action);
  return <article className="pcc-task-row">
    {!readOnly ? <button type="button" className="pcc-control m-2" aria-label={`Complete ${action.title}`} onClick={onComplete}>✓</button> : null}
    <button type="button" className="pcc-record min-w-0 grow text-left" aria-label={`Edit ${action.title}`} onClick={onEdit} disabled={readOnly}>
      <p className="pcc-record-meta">{primary ? "Next action" : "Later"}</p>
      <p className="pcc-record-title">{action.title} <PriorityBadge value={action.priority} /></p>
      {action.targetDate ? <p className={`pcc-record-meta ${overdue ? "pcc-overdue" : ""}`}>Check-in {formatDateOnly(action.targetDate)}</p> : null}
      {readOnly && action.details ? <p className="whitespace-pre-wrap">{action.details}</p> : null}
    </button>
    {!readOnly ? <button type="button" onClick={() => onToggleWeeklyFocus(weeklyFocusId)} className="pcc-control m-2" aria-label={`${weeklyFocusId ? "Remove" : "Add"} ${action.title} ${weeklyFocusId ? "from" : "to"} this week`}>{weeklyFocusId ? "This week ✓" : "This week"}</button> : null}
  </article>;
}

function ProjectEditForm({ project, updateItem, onSaved }: { project: Item; updateItem: ReturnType<typeof usePersonalData>["updateItem"]; onSaved: () => void }) {
  const [title, setTitle] = useState(project.title);
  const [description, setDescription] = useState(project.description);
  const [area, setArea] = useState<AreaId>(project.area);
  function saveProject(event: FormEvent<HTMLFormElement>) { event.preventDefault(); const trimmedTitle = title.trim(); if (!trimmedTitle) return; updateItem(project.id, { title: trimmedTitle, description: description.trim(), area }); onSaved(); }
  return <form className="mt-6 rounded-2xl border border-slate-200 bg-white p-4" onSubmit={saveProject}>
    <label className="block text-sm font-medium text-slate-700">Project title<input className="input mt-2" value={title} onChange={(event) => setTitle(event.target.value)} required /></label>
    <label className="mt-4 block text-sm font-medium text-slate-700">Outcome or context<textarea className="input mt-2 min-h-24 resize-y" value={description} onChange={(event) => setDescription(event.target.value)} /></label>
    <label className="mt-4 block text-sm font-medium text-slate-700">Area<select className="input mt-2" value={area} onChange={(event) => setArea(event.target.value as AreaId)}>{Object.entries(areaLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
    <p className="mt-3 text-xs leading-5 text-slate-500">Status is automatic: projects with open actions are Active; projects without open actions are Waiting.</p>
    <div className="mt-4 flex justify-end"><button type="submit" className="min-h-10 rounded-xl bg-slate-950 px-4 text-sm font-semibold text-white">Save project</button></div>
  </form>;
}

function CompletedTimeline({ project, showAll }: { project: Item; showAll: boolean }) {
  const completed = getCompletedProjectActions(project);
  const visible = showAll ? completed : completed.slice(0, 3);
  if (!visible.length) return <p className="mt-5 text-sm text-slate-500">No completed actions yet.</p>;
  return <div className="mt-6">{visible.map((action, index) => <TimelinePoint key={action.id} action={action} detailed={showAll} last={index === visible.length - 1} />)}</div>;
}

function TimelinePoint({ action, detailed, last }: { action: ProjectAction; detailed: boolean; last: boolean }) {
  return <div className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3"><div className="flex flex-col items-center"><span className="mt-1 h-3.5 w-3.5 shrink-0 rounded-full border-2 border-emerald-600 bg-white" />{!last ? <span className="my-1 min-h-10 flex-1 border-l-2 border-dotted border-slate-300" /> : null}</div><div className={last ? "" : "pb-5"}><p className="text-sm font-semibold leading-6 text-slate-900">{action.title}</p><p className="mt-1 text-xs text-slate-500">Completed {action.completedAt ? formatTimestamp(action.completedAt) : "without a recorded date"}</p>{detailed ? <div className="mt-2 text-xs leading-5 text-slate-500">{action.details ? <p className="mb-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{action.details}</p> : null}<p>Opened {formatTimestamp(action.openedAt)}</p><p>{action.targetDate ? `Final check-in date ${formatDateOnly(action.targetDate)}` : "No final check-in date"}</p><RescheduleHistory action={action} />{action.completionNote ? <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{action.completionNote}</p> : null}</div> : null}</div></div>;
}

function RescheduleHistory({ action, compact = false }: { action: ProjectAction; compact?: boolean }) {
  const entries = action.reschedules ?? [];
  if (!entries.length) return null;
  const visible = compact ? entries.slice(-1) : entries;
  return <div className={compact ? "mt-3 border-t border-slate-100 pt-3" : "mt-2"}>{visible.map((entry, index) => <div key={`${entry.changedAt}-${index}`} className="text-xs leading-5 text-slate-500"><p>{formatReschedule(entry.previousTargetDate, entry.targetDate)} on {formatTimestamp(entry.changedAt)}</p>{entry.note ? <p className="whitespace-pre-wrap text-slate-600">{entry.note}</p> : null}</div>)}</div>;
}

function EditActionForm({ action, onSave, onCancel }: { action: ProjectAction; onSave: (title: string, date: string, details: string, note: string, priority: WorkPriority) => void; onCancel: () => void }) {
  return <div className="mt-4 pcc-panel"><WorkEditor key={action.id} title={action.title} notes={action.details ?? ""} onSave={(title, details, form) => onSave(title, String(form.get("date") ?? ""), details, String(form.get("rescheduleNote") ?? ""), form.get("priority") as WorkPriority)}>
    <PriorityField value={action.priority} />
    <label>Check-in<input name="date" type="date" className="input" defaultValue={action.targetDate} /></label>
    <label>Reschedule note<input name="rescheduleNote" className="input" placeholder="Optional" /></label>
  </WorkEditor><RescheduleHistory action={action} /><button className="pcc-control mt-3" onClick={onCancel}>Close details</button></div>;
}

function CompleteActionForm({ action, hasOtherOpenActions, onCancel, onComplete }: { action: ProjectAction; hasOtherOpenActions: boolean; onCancel: () => void; onComplete: (note: string, nextTitle: string, nextDate: string, nextDetails: string) => void }) {
  const [note, setNote] = useState("");
  const [nextTitle, setNextTitle] = useState(""); const [nextDate, setNextDate] = useState(""); const [nextDetails, setNextDetails] = useState("");
  return <form className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4" onSubmit={(event) => { event.preventDefault(); onComplete(note, nextTitle, nextDate, nextDetails); }}><p className="text-sm font-semibold text-emerald-950">Complete: {action.title}</p><label className="mt-3 block text-sm font-medium text-emerald-950">What happened?<textarea className="input mt-2 min-h-24 resize-y bg-white" value={note} onChange={(event) => setNote(event.target.value)} required /></label><div className="mt-3 grid gap-3 sm:grid-cols-[1fr_11rem]"><label className="block text-sm font-medium text-emerald-950">Add a next action<input className="input mt-2 bg-white" value={nextTitle} onChange={(event) => setNextTitle(event.target.value)} placeholder="Optional" /></label><label className="block text-sm font-medium text-emerald-950">Check-in date<input type="date" className="input mt-2 bg-white" value={nextDate} onChange={(event) => setNextDate(event.target.value)} disabled={!nextTitle.trim()} /><span className="mt-2 block text-xs font-normal text-emerald-800">Optional.</span></label></div><label className="mt-3 block text-sm font-medium text-emerald-950">Next action details<textarea className="input mt-2 min-h-24 resize-y bg-white" value={nextDetails} onChange={(event) => setNextDetails(event.target.value)} placeholder="Optional context, setup steps, bullets, or notes" disabled={!nextTitle.trim()} /></label><p className="mt-3 text-xs leading-5 text-emerald-800">{hasOtherOpenActions ? "Leave the next action blank to continue with the other open actions." : "Leave the next action blank to move the project to Waiting automatically."}</p><div className="mt-4 flex justify-end gap-2"><button type="button" onClick={onCancel} className="min-h-10 rounded-xl px-3 text-sm font-semibold text-emerald-900">Cancel</button><button type="submit" className="min-h-10 rounded-xl bg-emerald-900 px-4 text-sm font-semibold text-white">Save completion</button></div></form>;
}

function CompleteProjectForm({ openActionCount, onCancel, onComplete }: { openActionCount: number; onCancel: () => void; onComplete: (takeaways: string) => void }) {
  const [takeaways, setTakeaways] = useState("");
  return <form className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4" onSubmit={(event) => { event.preventDefault(); onComplete(takeaways.trim()); }}><p className="text-sm font-semibold text-emerald-950">Complete this project</p><label className="mt-3 block text-sm font-medium text-emerald-950">Project takeaways<textarea className="input mt-2 min-h-32 resize-y bg-white" value={takeaways} onChange={(event) => setTakeaways(event.target.value)} placeholder="What went well? What was difficult? What did you learn?" required /></label>{openActionCount > 0 ? <p className="mt-3 text-xs leading-5 text-amber-800">{openActionCount} still-open {openActionCount === 1 ? "action will" : "actions will"} remain visible as unfinished history, but will stop creating reminders and Calendar events.</p> : null}<div className="mt-4 flex justify-end gap-2"><button type="button" onClick={onCancel} className="min-h-10 rounded-xl px-3 text-sm font-semibold text-emerald-900">Cancel</button><button type="submit" className="min-h-10 rounded-xl bg-emerald-900 px-4 text-sm font-semibold text-white">Complete project</button></div></form>;
}

function formatReschedule(previousDate: string, nextDate: string) {
  if (!previousDate && nextDate) return `Date set to ${formatDateOnly(nextDate)}`;
  if (previousDate && !nextDate) return `Date removed (was ${formatDateOnly(previousDate)})`;
  return `Moved from ${formatDateOnly(previousDate)} to ${formatDateOnly(nextDate)}`;
}

export function formatDateOnly(value: string) { return value ? new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { dateStyle: "medium" }) : "No date"; }
export function formatTimestamp(value: string) { return new Date(value).toLocaleDateString(undefined, { dateStyle: "medium" }); }
