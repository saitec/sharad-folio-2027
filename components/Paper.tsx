"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { links, paper } from "@/content/site";
import { asset } from "@/lib/asset";
import { sheet, toys } from "@/lib/machines";
import { next, step, system, type Pick } from "@/lib/rank";
import { Stop } from "./Ball";

/** Each marble, and the colour it paints the room when it wins. */
const MARBLES = [["lemon", "#FFE45C"], ["cobalt", "#6E8BFF"], ["pink", "#FF9ACB"], ["lime", "#C3EE5A"], ["violet", "#B79BFF"], ["teal", "#5FD6CF"], ["sky", "#8AD0FF"], ["jade", "#6BE0A0"]] as const;
const N = MARBLES.length, NEED = N - 1, FEW = 40;
const { cups, post } = toys.scales.info, B = sheet.scales.beam, P = sheet.scales.post, R = sheet.rail.body, W = 780;
const pc = (n: number, of = W) => `${(n / of) * 100}%`;

function Marble({ i, className = "", style }: { i: number; className?: string; style?: CSSProperties }) {
  const n = MARBLES[i][0], l = sheet.marbles[n];
  return <span className={`marble ${className}`} style={{ "--over": l.w / 122, ...style } as CSSProperties}><img src={asset(`/toys/marbles-${n}.webp`)} alt="" loading="lazy" /><img className="glow" src={asset(`/toys/marbles-${n}-glow.webp`)} alt="" loading="lazy" /></span>;
}

export function Paper() {
  const [picks, setPicks] = useState<Pick[]>([]), [pair, setPair] = useState<[number, number]>([0, 1]), [order, setOrder] = useState(() => MARBLES.map((_, i) => i)), [lean, setLean] = useState(0), [gone, setGone] = useState<-1 | 0 | 1>(0);
  const x = useRef<number[]>(new Array(N).fill(0)), timer = useRef(0), known = picks.length >= NEED;

  useEffect(() => { // run the method on every choice so far, a few steps a frame, so you can watch the order settle
    if (!picks.length) return;
    const s = system(N, picks), calm = matchMedia("(prefers-reduced-motion: reduce)").matches; let done = 0, raf = 0;
    const go = () => { for (let k = calm ? 1200 : 5; k--;) step(s, x.current); setOrder(MARBLES.map((_, i) => i).sort((a, b) => x.current[b] - x.current[a] || a - b)); if (!calm && (done += 5) < FEW * 10) raf = requestAnimationFrame(go); };
    raf = requestAnimationFrame(go); return () => cancelAnimationFrame(raf);
  }, [picks]);
  useEffect(() => { const d = document.documentElement.style; if (known) d.setProperty("--win", MARBLES[order[0]][1]); else d.removeProperty("--win"); }, [known, order]); // on the page, so the menu can match
  useEffect(() => () => clearTimeout(timer.current), []);

  const pick = (side: 0 | 1) => {
    if (gone) return; const now: Pick[] = [...picks, [pair[side], pair[1 - side]]]; setGone(side ? 1 : -1); setLean(side ? 1 : -1); setPicks(now);
    timer.current = window.setTimeout(() => { setPair(next(N, now, x.current)); setGone(0); setLean(0); }, 620);
  };
  const again = () => { x.current.fill(0); setPicks([]); setOrder(MARBLES.map((_, i) => i)); setPair([0, 1]); };
  const top = MARBLES[order[0]], seen = new Set(picks.flat());

  return (
    <section id="paper" className="room paper" data-room="paper" data-known={known}>
      <h2 className="big">{paper.title}<Stop /></h2>
      <div className="words"><p>{paper.text}</p><p><a className="go" href={links.paper}>{paper.link}</a></p></div>
      <div className="game">
        <p className="ask" id="ask">{paper.ask}</p>
        <div className="scales" role="group" aria-labelledby="ask">
          <img className="post" src={asset("/toys/scales-post.webp")} alt="" style={{ width: pc(P.w), top: "50%", translate: `-50% calc(-50% + ${(-post / W) * 100}cqw)` }} />
          <img className="post glow" src={asset("/toys/scales-post-glow.webp")} alt="" style={{ width: pc(P.w), top: "50%", translate: `-50% calc(-50% + ${(-post / W) * 100}cqw)` }} />
          <div className="beam" style={{ rotate: `${lean * 7}deg` }}>
            <img src={asset("/toys/scales-beam.webp")} alt="" style={{ width: pc(B.w) }} /><img className="glow" src={asset("/toys/scales-beam-glow.webp")} alt="" style={{ width: pc(B.w) }} />
            {([0, 1] as const).map((s) => (
              <button key={s} type="button" data-sound="pick" aria-label={MARBLES[pair[s]][0]} disabled={!!gone} data-out={gone !== 0 && (gone > 0) === (s === 0)} data-won={gone !== 0 && (gone > 0) === (s === 1)}
                style={{ left: `calc(50% + ${pc((s ? 1 : -1) * cups[0])})`, top: `calc(50% - ${(cups[1] / W) * 100}cqw)` }} onClick={() => pick(s)}
                onPointerEnter={(e) => { if (!gone && e.pointerType !== "touch") setLean(s ? 0.4 : -0.4); }} onPointerLeave={() => { if (!gone) setLean(0); }}>
                <Marble key={`${picks.length}-${s}`} i={pair[s]} className="new" />
              </button>
            ))}
          </div>
        </div>
        <div className="rail" role="img" aria-label={known ? `Your order: ${order.map((i) => MARBLES[i][0]).join(", ")}` : "A rail, with the marbles in order so far"}>
          <img src={asset("/toys/rail-body.webp")} alt="" style={{ width: pc(R.w, 860) }} /><img className="glow" src={asset("/toys/rail-body-glow.webp")} alt="" style={{ width: pc(R.w, 860) }} />
          {MARBLES.map((m, i) => <Marble key={m[0]} i={i} style={{ left: `${((order.indexOf(i) + 0.5) / N) * 92 + 4}%`, scale: seen.has(i) ? 1 : 0.8 }} />)}
        </div>
        <p className="verdict" aria-live="polite">{known ? <><strong>{paper.done(top[0])}</strong> {paper.after} <button type="button" className="go" onClick={again}>{paper.again}</button></> : paper.more(NEED - picks.length)}</p>
        <p className="how">{paper.how}</p>
      </div>
    </section>
  );
}
