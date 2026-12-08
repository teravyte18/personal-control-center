"use client";

import Link from "next/link";
import { useRhythmData } from "@/lib/personal-data";

export default function RhythmHistoryPage() {
  const { rhythmTemplates, rhythmCompletions } = useRhythmData();
  const byId = new Map(rhythmTemplates.map((template) => [template.id, template.title]));

  return (
    <section className="mx-auto max-w-3xl">
      <Link href="/review" className="pcc-control mb-4">Back to Review</Link>
      <h1 className="text-3xl font-semibold tracking-tight">Rhythm history</h1>
      {rhythmCompletions.length ? (
        <ul className="pcc-panel mt-5 divide-y divide-slate-100">
          {rhythmCompletions.map((entry) => (
            <li key={entry.id} className="py-3 first:pt-0 last:pb-0 [overflow-wrap:anywhere]">
              <p className="pcc-record-title">{byId.get(entry.templateId) ?? "Rhythm"}</p>
              <time className="pcc-record-meta" dateTime={entry.completedAt}>
                {new Date(entry.completedAt).toLocaleDateString(undefined, { dateStyle: "medium" })}
              </time>
              {entry.note ? <p className="mt-1 whitespace-pre-wrap text-sm">{entry.note}</p> : null}
            </li>
          ))}
        </ul>
      ) : <p className="mt-5 text-sm text-slate-500">No rhythm completions recorded.</p>}
    </section>
  );
}
