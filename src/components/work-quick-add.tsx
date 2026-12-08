"use client";
import { useState } from "react";

export function WorkQuickAdd({ label, onAdd }: { label: string; onAdd: (title: string) => boolean }) {
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  return <form className="pcc-quick-add" onSubmit={event => {
    event.preventDefault();
    const value = title.trim();
    if (!value || !onAdd(value)) return;
    setTitle(""); setMessage(`Added: ${value}`);
  }}>
    <label className="grow"><span className="sr-only">{label}</span><input className="input" placeholder={label} value={title} onChange={event => { setTitle(event.target.value); setMessage(""); }} required /></label>
    <button className="pcc-control" type="submit" disabled={!title.trim()}>Add</button>
    <p className="pcc-record-meta basis-full" role="status">{message}</p>
  </form>;
}
