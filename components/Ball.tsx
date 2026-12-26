"use client";
import { useEffect, useRef, type CSSProperties } from "react";
import { asset } from "@/lib/asset";
import { sheet } from "@/lib/machines";
import { join, run } from "./ball";

/** The orange ball while it is between two places. When a machine has it, the machine draws it. */
export function Ball() {
  const el = useRef<HTMLDivElement>(null), { w, h } = sheet.big.orange;
  useEffect(() => run(el.current!), []);
  return (
    <div ref={el} className="ball" aria-hidden>
      <img src={asset("/toys/big-orange.webp")} width={w} height={h} alt="" />
      <img className="glow" src={asset("/toys/big-orange-glow.webp")} width={w} height={h} alt="" />
    </div>
  );
}

/** A full stop at the end of a heading, which is where the ball rests when there is no machine. */
export function Stop({ row }: { row?: string }) {
  const el = useRef<HTMLSpanElement>(null), { w } = sheet.big.orange;
  useEffect(() => {
    const e = el.current!;
    return join({
      el: e,
      spot: () => { const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, r: b.width / 2 }; },
      take: () => { e.dataset.on = ""; }, drop: () => { delete e.dataset.on; },
    });
  }, []);
  return (
    <span ref={el} className="stop" data-row={row} style={{ "--over": w / 120 } as CSSProperties} aria-hidden>
      <img src={asset("/toys/big-orange.webp")} alt="" /><img className="glow" src={asset("/toys/big-orange-glow.webp")} alt="" />
    </span>
  );
}
