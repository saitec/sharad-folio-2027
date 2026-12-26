"use client";
import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark";
const read = (): Theme => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");
const subscribe = (f: () => void) => {
  const o = new MutationObserver(f);
  o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => o.disconnect();
};
export const useTheme = () => useSyncExternalStore<Theme>(subscribe, read, () => "light");
export const setTheme = (t: Theme) => {
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem("theme", t); } catch {}
};

const calmQuery = "(prefers-reduced-motion: reduce)";
export const useCalm = () => useSyncExternalStore(
  (f) => { const m = matchMedia(calmQuery); m.addEventListener("change", f); return () => m.removeEventListener("change", f); },
  () => matchMedia(calmQuery).matches,
  () => false,
);
