"use client";
import { useEffect, useRef, useState } from "react";
import { play } from "tonette";
import { site } from "@/content/site";
import { setTheme, useTheme } from "@/lib/theme";
import { Machine } from "./Machine";
import { SoundSwitch } from "./Sound";

export function Header() {
  const theme = useTheme(), bar = useRef<HTMLElement>(null), [away, setAway] = useState(false), [low, setLow] = useState(false);
  useEffect(() => { // away going down, back when you scroll up, and always in the ink of the room it is over
    let last = scrollY; const rooms = [...document.querySelectorAll<HTMLElement>("[data-room]")];
    const on = () => {
      const y = scrollY, here = rooms.findLast((r) => r.getBoundingClientRect().top <= 42) ?? rooms[0]; if (here) bar.current!.dataset.over = here.dataset.room;
      setLow(y > 60);
      if (Math.abs(y - last) > 6) { setAway(y > last && y > 200); last = y; }
    };
    on(); addEventListener("scroll", on, { passive: true }); return () => removeEventListener("scroll", on);
  }, []);

  /** The new light spreads out from the switch. */
  const swap = ({ x, y }: { x: number; y: number }) => {
    const next = theme === "dark" ? "light" : "dark", click = () => play("toggle", next === "light" ? { transpose: -5 } : {});
    if (navigator.userActivation?.isActive === false) addEventListener("pointerup", click, { once: true, capture: true }); else click(); // no sound is allowed until a finger lets go
    const go = document.startViewTransition;
    if (!go || matchMedia("(prefers-reduced-motion: reduce)").matches) return setTheme(next);
    go.call(document, () => setTheme(next)).ready.then(() => {
      const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] }, { duration: 700, easing: "cubic-bezier(.6,0,.2,1)", pseudoElement: "::view-transition-new(root)" });
    }, () => {});
  };
  return (
    <header ref={bar} className="top" data-away={away} data-low={low} data-over="top">
      <a href="#top" className="me">{site.title}</a>
      <nav aria-label="Main"><a href="#work">Work</a><a href="#paper">Paper</a><a href="#about">About</a><a href="#contact">Contact</a></nav>
      <SoundSwitch />
      <Machine name="toggle" sound="none" eager on={theme === "dark"} onPress={swap} label="Dark mode" className="switch" />
    </header>
  );
}
