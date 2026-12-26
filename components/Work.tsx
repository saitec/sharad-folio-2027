"use client";
import { useState } from "react";
import { reaction, work, type Work as Job } from "@/content/site";
import { Machine } from "./Machine";
import type { Say } from "./rigs";

export const Work = () => <div id="work">{work.map((w) => (w.id === "tower" ? <Tower key={w.id} w={w} /> : <Room key={w.id} w={w} />))}</div>;

function Words({ w }: { w: Job }) {
  return (
    <div className="words">
      <p className="role">{w.role}<br /><span>{w.when}</span></p>
      {w.text.map((t) => <p key={t}>{t}</p>)}
      <p className="how">{w.how}</p>
      {w.link && <p><a className="go" href={w.link.href}>{w.link.label}</a></p>}
    </div>
  );
}
const labels: Record<string, string> = { funnel: "Shake the funnel", galton: "Drop two dozen balls", delta: "Pluck the top row", abacus: "Muddle the clock" };
const Room = ({ w }: { w: Job }) => (
  <section id={w.id} className="room job" data-room={w.id} data-at={w.id}>
    <h2 className="name" data-name={w.name}>{w.name}</h2>
    <Machine name={w.machine} label={labels[w.machine]} />
    <Words w={w} />
  </section>
);

/** This one keeps score. */
function Tower({ w }: { w: Job }) {
  const [n, setN] = useState(reaction.idle), [note, setNote] = useState(""), [busy, setBusy] = useState(false), num = /^\d+$/.test(n);
  const say: Say = (what, ms) => {
    setBusy(what === "wait" || what === "go");
    if (what === "caught") { setN(String(ms)); setNote(reaction.verdict(ms!)); }
    else if (what === "wait" || what === "go") { setN(reaction[what]); setNote(""); }
    else if (what === "soon" || what === "missed") { setN(reaction[what]); setNote(""); }
  };
  return (
    <section id={w.id} className="room job" data-room={w.id} data-at={w.id}>
      <h2 className="name" data-name={w.name}>{w.name}</h2>
      <Machine name="tower" sound={busy ? "catch" : "load"} label="Test your reactions" onSay={say} />
      <p className="score" data-num={num}><output aria-live="polite">{n}{num && <small>{reaction.unit}</small>}</output><span>{note}</span></p>
      <p className="how try">{w.how}</p>
      <Words w={w} />
    </section>
  );
}
