"use client";

import { useEffect, useId } from "react";

// Marks the current page as having unsaved edits. While marked: closing or
// reloading the tab shows the browser's own warning, and the side menu asks
// before leaving (see NavLinks).
const dirty = new Set<string>();

export function hasUnsaved() {
  return dirty.size > 0;
}

export function useUnsavedGuard(isDirty: boolean) {
  const id = useId();
  useEffect(() => {
    if (!isDirty) return;
    dirty.add(id);
    const onUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onUnload);
    return () => {
      dirty.delete(id);
      window.removeEventListener("beforeunload", onUnload);
    };
  }, [isDirty, id]);
}
