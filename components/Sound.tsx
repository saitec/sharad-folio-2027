"use client";
import { Sounds, useMuted } from "tonette";
import { sound } from "@/content/site";
import { sounds } from "@/lib/sounds";

/** Buttons sound by themselves. Anything else says so with data-sound or play(). */
export const Sound = () => <Sounds sounds={sounds} />;
/** The way out. The word is crossed out while it's quiet, and the browser remembers. */
export function SoundSwitch() {
  const [muted, setMuted] = useMuted();
  return <button type="button" className="hush" aria-pressed={!muted} onClick={() => setMuted(!muted)}>{sound}</button>;
}
