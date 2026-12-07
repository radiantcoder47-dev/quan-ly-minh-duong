"use client";

import { useCallback, useEffect, useState } from "react";

export type CustomSubjectMode = "note_study" | "topic_study" | "fixed";

export interface CustomSubjectItem {
  name: string;
  mode: CustomSubjectMode;
}

const STORAGE_KEY = "md_custom_subjects_v1";
const CHANGE_EVENT = "md-custom-subjects-changed";

export function loadCustomSubjects(): CustomSubjectItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CustomSubjectItem =>
        Boolean(item) &&
        typeof item.name === "string" &&
        item.name.trim().length > 0 &&
        (item.mode === "note_study" ||
          item.mode === "topic_study" ||
          item.mode === "fixed")
    );
  } catch {
    return [];
  }
}

export function saveCustomSubject(
  item: CustomSubjectItem
): CustomSubjectItem[] {
  const cleanName = item.name.trim();
  const existing = loadCustomSubjects().filter(
    (s) => s.name.toLowerCase() !== cleanName.toLowerCase()
  );
  const next: CustomSubjectItem[] = [
    ...existing,
    { name: cleanName, mode: item.mode },
  ];
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }
  return next;
}

export function mergeSubjectOptions(
  baseOptions: string[],
  customItems: CustomSubjectItem[],
  extraNames: Array<string | null | undefined> = [],
  options?: { excludeFixedCustom?: boolean }
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  const pushUnique = (raw: string | null | undefined) => {
    const val = (raw ?? "").trim();
    if (!val) return;
    const key = val.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    result.push(val);
  };

  for (const b of baseOptions) pushUnique(b);
  for (const c of customItems) {
    if (options?.excludeFixedCustom && c.mode === "fixed") continue;
    pushUnique(c.name);
  }
  for (const e of extraNames) pushUnique(e);

  return result;
}

export function getCustomSubjectConfig(
  name: string,
  customItems: CustomSubjectItem[]
): CustomSubjectItem | null {
  const key = name.trim().toLowerCase();
  return customItems.find((c) => c.name.toLowerCase() === key) ?? null;
}

export function useCustomSubjects() {
  const [customSubjects, setCustomSubjects] = useState<CustomSubjectItem[]>(
    () => loadCustomSubjects()
  );

  useEffect(() => {
    const sync = () => setCustomSubjects(loadCustomSubjects());
    sync();
    window.addEventListener(CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const addSubject = useCallback((item: CustomSubjectItem) => {
    const updated = saveCustomSubject(item);
    setCustomSubjects(updated);
    return updated;
  }, []);

  return { customSubjects, addSubject };
}
