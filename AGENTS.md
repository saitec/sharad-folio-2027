# For agents

Sharad Mirani's personal site. Next.js, exported as plain files. No server, no database, no keys. This version of Next.js may differ from what you remember: read `node_modules/next/dist/docs/` first.

## Before you say it's done

```bash
npm run build && npm run check
```

Then look at pictures of what you changed, in light and dark, on a laptop and a phone. They land in `shots/`:

```bash
node tools/shots.mjs phone dark "#tower"
```

## Where things are

- Words: `content/site.ts`. All of them, with sources. Looks: `app/globals.css`. One file.
- The orange ball: `components/ball.ts` decides which machine has it and flies it between them. `components/Ball.tsx` is the ball in the air, and `Stop`, the full stop it rests on where there is no machine.
- A machine: `components/Machine.tsx` loads its pictures, draws them on a canvas, and tells its rig about the pointer, the scroll and the light. `components/rigs.ts` is how each one moves. A rig that can hold the ball has `spot()`, and usually `take()` and `drop()`.
- Balls loose in a glass shape: `components/tub.ts`. The shape comes from `info.room` in `lib/toys.json`.
- The paper's method: `lib/rank.ts`. The game round it: `components/Paper.tsx`.
- Sounds: `lib/sounds.ts` has ours, the rest are Tonette's. A machine plays the sound with its own name.
- Pictures: `public/toys/`, with sizes in `lib/toys.json`. The oven writes both, so never edit them by hand. Designs are in `tools/oven/toys.py`. `python bake.py --draft <name>` is a quick look, `python bake.py <name>` is the real thing, then `python stills.py`. It needs Python with `bpy`.
- Going live: `.github/workflows/deploy.yml`, `tools/deploy.sh`, `tools/verify-live.mjs`. Don't edit `gh-pages` by hand.
- After a visible change, `node tools/pictures.mjs` retakes the pictures in `docs/` and the share picture.

## Rules

1. **Never invent anything about Sharad.** Every fact in `content/site.ts` has its source beside it. No quotes. No pronouns, because Sharad hasn't stated any.
2. There is one orange ball. Never two, and nothing else on the page is orange until the last room, where the machine is too.
3. Each machine is thick see-through plastic in its own room's colour, so its shadow is coloured too. Never grey, no gears, nothing empty. Each one does something true about the job it stands for.
4. Balls are drawn top left first. Otherwise one ball's shadow turns the next one grey.
5. Light is the default, whatever the computer prefers.
6. Every file path in code goes through `asset()`, so the site works from a sub-folder.
7. Plain words. No long dashes. If you would not say it out loud, rewrite it.
8. Everything you can press works from the keyboard, and holds still for people who ask for less motion (`World.calm`).
9. One press, one sound. Silent on load, on scrolling, and when a machine shows itself off.
