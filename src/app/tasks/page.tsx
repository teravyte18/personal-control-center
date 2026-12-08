"use client";

import { useMemo, useState } from "react";
import { compareWorkPriority, type WorkPriority } from "@/domain/work-priority";
import { PriorityField, PriorityBadge } from "@/components/work-priority";
import { WorkQuickAdd } from "@/components/work-quick-add";
import { WorkEditor } from "@/components/work-editor";
import { focusMatches, getRhythmPeriod } from "@/domain/weekly-rhythm";
import { useSourceRecord } from "@/hooks/use-source-record";
import {
  areaLabels,
  isOpenTask,
  isTaskDueToday,
  isTaskOverdue,
  type AreaId,
  type Item,
  usePersonalData,
  useRhythmData,
} from "@/lib/personal-data";

export default function TasksPage() {
  const { items, addItem, updateItem, toggleCompleted } = usePersonalData();
  const { weeklyFocuses, addWeeklyFocus, removeWeeklyFocus } = useRhythmData();
  const rhythmPeriod = useMemo(() => getRhythmPeriod(), []);
  const [view, setView] = useState<"open" | "completed">("open");
  const [sort, setSort] = useState("created");
  const sourceId = useSourceRecord("task");
  const [selectedOverride, setSelectedId] = useState<string | null>(null);
  const selectedId = selectedOverride ?? sourceId;
  const tasks = useMemo(() => items.filter(item => view === "open" ? isOpenTask(item) : item.kind === "task" && item.status === "completed").sort((a,b) => sort === "priority" ? compareWorkPriority(a,b) || compareTasks(a,b) : compareTasks(a,b)), [items, view, sort]);
  const selected = tasks.find(task => task.id === selectedId) ?? tasks[0];

  return (
    <section>
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-3xl font-semibold tracking-tight">Tasks</h2>
      </div>
      <div className="pcc-view-controls"><button className={`pcc-control ${view === "open" ? "is-selected" : ""}`} aria-pressed={view === "open"} onClick={() => {setView("open");setSelectedId("");}}>Open</button><button className={`pcc-control ${view === "completed" ? "is-selected" : ""}`} aria-pressed={view === "completed"} onClick={() => {setView("completed");setSelectedId("");}}>Completed</button></div>

      <label className="pcc-sort">Sort<select className="input" aria-label="Sort tasks" value={sort} onChange={event => setSort(event.target.value)}><option value="created">Added</option><option value="priority">Priority</option></select></label>
      <WorkQuickAdd label="Add a task" onAdd={title => Boolean(addItem(title, { kind: "task", status: "active", area: "uncategorized" }))} />

      {tasks.length === 0 ? (
        <div className="mt-6 rounded-[2rem] border border-dashed border-slate-300 bg-white p-8 text-center">
          <h3 className="text-lg font-semibold">No {view} tasks.</h3>
        </div>
      ) : (
        <div className="pcc-task-layout" data-detail-open={Boolean(selectedId)}>
          <div className="pcc-task-list" role="list" aria-label={`${view === "open" ? "Open" : "Completed"} tasks`}>
            {tasks.map(task => (
              <div key={task.id} className="pcc-task-row" role="listitem" data-selected={selected?.id === task.id}>
                <input type="checkbox" className="pcc-task-check" checked={task.status === "completed"} aria-label={`${task.status === "completed" ? "Reopen" : "Complete"} ${task.title}`} onChange={() => { toggleCompleted(task.id); setSelectedId(""); }} />
                <button className="pcc-record w-full" onClick={() => setSelectedId(task.id)} aria-label={`Edit ${task.title}`} aria-controls="task-details">
                  <p className="pcc-record-title">{task.title} <PriorityBadge value={task.priority} /></p>
                  <p className="pcc-record-meta">{task.area !== "uncategorized" ? areaLabels[task.area] : ""}{task.area !== "uncategorized" && task.checkInDate ? " · " : ""}<span className={isTaskOverdue(task) ? "pcc-overdue" : ""}>{task.checkInDate ? `${isTaskOverdue(task) ? "Overdue · " : isTaskDueToday(task) ? "Today · " : ""}${formatDate(task.checkInDate)}` : ""}</span></p>
                </button>
              </div>
            ))}
          </div>
          <div className="pcc-task-detail" id="task-details"><button className="pcc-task-back pcc-control mb-4" onClick={() => setSelectedId("")}>Back to tasks</button>
          {selected ? (
            <TaskCard
              key={selected.id}
              task={selected}
              weeklyFocusId={weeklyFocuses.find((focus) => (
                focus.weekStart === rhythmPeriod.start && focusMatches(focus, "task", selected.id)
              ))?.id}
              onUpdate={(updates) => updateItem(selected.id, updates)}
              onComplete={() => {toggleCompleted(selected.id);setSelectedId("");}}
              onToggleWeeklyFocus={(focusId) => {
                if (focusId) removeWeeklyFocus(focusId);
                else addWeeklyFocus("task", selected.id);
              }}
            />
          ) : null}
          </div>
        </div>
      )}
    </section>
  );
}

function TaskCard({
  task,
  onUpdate,
  weeklyFocusId,
  onComplete,
  onToggleWeeklyFocus,
}: {
  task: Item;
  weeklyFocusId?: string;
  onUpdate: (updates: Partial<Pick<Item, "title" | "description" | "checkInDate" | "area" | "priority">>) => void;
  onComplete: () => void;
  onToggleWeeklyFocus: (focusId?: string) => void;
}) {
  return <div className="pcc-panel">
    <WorkEditor title={task.title} notes={task.description} onSave={(title, description, form) => onUpdate({ title, description, checkInDate: String(form.get("date") ?? ""), area: form.get("area") as AreaId, priority: form.get("priority") as WorkPriority })}>
      <PriorityField value={task.priority} />
      <label>Check-in<input name="date" type="date" className="input" defaultValue={task.checkInDate ?? ""} /></label>
      <label>Area<select name="area" className="input" defaultValue={task.area}>{Object.entries(areaLabels).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
    </WorkEditor>
    <div className="mt-5 flex flex-wrap gap-2">
      <button type="button" className="pcc-control" onClick={() => onToggleWeeklyFocus(weeklyFocusId)}>{weeklyFocusId ? "Remove from this week" : "Add to this week"}</button>
      <button type="button" className="pcc-control" onClick={onComplete}>{task.status === "completed" ? "Reopen task" : "Complete task"}</button>
    </div>
  </div>;
}

function compareTasks(a: Item, b: Item) {
  return Date.parse(b.createdAt) - Date.parse(a.createdAt);
}

function formatDate(value: string) {
  return new Date(`${value}T12:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
