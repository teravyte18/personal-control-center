export const workPriorities = ["high", "medium", "low"] as const;
export type WorkPriority = "" | (typeof workPriorities)[number];
export function isWorkPriority(value: unknown): value is WorkPriority {
  return value === "" || workPriorities.includes(value as typeof workPriorities[number]);
}
export function normalizeWorkPriority(value: unknown): WorkPriority | undefined {
  return isWorkPriority(value) && value ? value : undefined;
}
export function compareWorkPriority(a: { priority?: WorkPriority }, b: { priority?: WorkPriority }) {
  const rank = { high: 0, medium: 1, low: 2, "": 3 };
  return rank[a.priority ?? ""] - rank[b.priority ?? ""];
}
