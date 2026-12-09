"use client";
import { useSyncExternalStore } from "react";
const KEY = "pcc-library-layout-v1";
const EVENT = "pcc-library-layout-change";
function read() { try { return localStorage.getItem(KEY) === "list"; } catch { return false; } }
function subscribe(listener: () => void) {
  window.addEventListener("storage", listener); window.addEventListener(EVENT, listener);
  return () => { window.removeEventListener("storage",listener); window.removeEventListener(EVENT,listener); };
}
export function useLibraryLayout() {
  const listView = useSyncExternalStore(subscribe,read,()=>false);
  const toggle = () => { try { localStorage.setItem(KEY,listView ? "grid" : "list"); } catch { return; } window.dispatchEvent(new Event(EVENT)); };
  return {listView,toggle};
}
export function LibraryLayoutControl({ listView, onToggle }: {listView:boolean;onToggle:()=>void}) {
  return <button type="button" className="pcc-control pcc-library-view" aria-label={listView ? "Use grid layout" : "Use list layout"} onClick={onToggle}>{listView ? "Grid" : "List"}</button>;
}
export function LibrarySortControl({ value, onChange, options, disabled = false }: {value:string;onChange:(value:string)=>void;options:Array<{value:string;label:string}>;disabled?:boolean}) {
  return <label className="pcc-library-sort">Sort<select aria-label="Sort library" value={value} onChange={event => onChange(event.target.value)} disabled={disabled}>{options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}</select>{disabled ? <span>Manual queue order</span> : null}</label>;
}
