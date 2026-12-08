import type { WorkPriority } from "@/domain/work-priority";
export function PriorityField({ value }: { value?: WorkPriority }) {
  return <label>Priority<select name="priority" className="input" defaultValue={value ?? ""}><option value="">Unset</option><option value="high">High</option><option value="medium">Medium</option><option value="low">Low</option></select></label>;
}
export function PriorityBadge({ value }: { value?: WorkPriority }) {
  return value ? <span className="pcc-priority">{value[0].toUpperCase() + value.slice(1)}</span> : null;
}
