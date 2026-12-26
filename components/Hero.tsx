"use client";
import { useEffect, useRef, useState } from "react";
import { play } from "tonette";
import { hero, site } from "@/content/site";
import type { MachineName } from "@/lib/machines";
import { Machine, type MachineHandle } from "./Machine";

const NAME = [["s", "S"], ["h", "H"], ["a", "A"], ["r", "R"], ["a2", "A"], ["d", "D"]] as const;
const HOME = 2; // the letter the orange ball starts in

export function Hero() {
  const letters = useRef<(MachineHandle | null)[]>([]), at = useRef(0), [typed, setTyped] = useState(false);
  /** The orange ball goes to the letter you pressed. Press all six in order and the page says so. */
  const hit = (i: number) => {
    letters.current[i]?.fetch(); at.current = i === at.current ? i + 1 : i === 0 ? 1 : 0;
    if (at.current < NAME.length) return;
    at.current = 0; setTyped(true); NAME.forEach((_, k) => setTimeout(() => letters.current[k]?.tap(), 300 + k * 90)); setTimeout(() => play("unlock"), 320);
  };
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || scrollY > innerHeight) return;
      const c = e.key.toUpperCase(), i = NAME[at.current]?.[1] === c ? at.current : NAME.findIndex((n) => n[1] === c); if (i < 0) return;
      letters.current[i]?.tap(); play(NAME[i][0]); hit(i);
    };
    addEventListener("keydown", down); return () => removeEventListener("keydown", down);
  }, []);
  return (
    <section id="top" className="room hero" data-room="top">
      <h1 className="sr">{site.title}</h1>
      <div className="letters" role="group" aria-label="Six glass letters that spell Sharad">
        {NAME.map(([key, c], i) => (
          <Machine key={key} ref={(h) => { letters.current[i] = h; }} name={`letter-${c.toLowerCase()}` as MachineName} sound={key} row="hero" shy={i !== HOME} eager label={`Shake the ${c}`} onPress={() => hit(i)} />
        ))}
      </div>
      <p className="line">{hero.line}</p>
      <div className="words"><p>{hero.text}</p><p className="how" aria-live="polite">{typed ? hero.typed : hero.hint}</p></div>
    </section>
  );
}
