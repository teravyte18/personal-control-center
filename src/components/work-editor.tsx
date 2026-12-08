"use client";
import { useState, type ReactNode } from "react";
import { useDataConnection } from "@/lib/personal-data";

export function WorkEditor({ title, notes, children, onSave }: {
  title: string; notes: string; children?: ReactNode;
  onSave: (title: string, notes: string, form: FormData) => void;
}) {
  const [heading, setHeading] = useState(title);
  const [text, setText] = useState(notes);
  const [submitted, setSubmitted] = useState(false);
  const { syncing, syncError, dataMode } = useDataConnection();
  const localDevelopment = process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_PCC_LOCAL_DEV_MODE === "1";
  return <form className="pcc-work-editor" onChange={() => setSubmitted(false)} onSubmit={event => {
    event.preventDefault();
    if (!heading.trim()) return;
    onSave(heading.trim(), text, new FormData(event.currentTarget));
    setSubmitted(true);
  }}>
    <label><span className="sr-only">Title</span><input className="input pcc-work-heading" aria-label="Title" value={heading} onChange={event => setHeading(event.target.value)} required /></label>
    <label><span className="sr-only">Notes</span><textarea className="input pcc-work-notes" aria-label="Notes" placeholder="Add notes…" value={text} onChange={event => setText(event.target.value)} /></label>
    <div className="pcc-work-properties">{children}</div>
    <div className="mt-4 flex items-center gap-3"><button className="pcc-control theme-home-button" type="submit">Save changes</button>
      <p className="pcc-record-meta" role="status">{syncError && !localDevelopment ? "Save failed. Check the connection message." : syncing ? "Saving…" : submitted ? dataMode === "server" ? "Saved." : "Saved on this browser." : ""}</p>
    </div>
  </form>;
}
