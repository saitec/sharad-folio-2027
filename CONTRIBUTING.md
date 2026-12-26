# Changing the site

## The smallest job: fix a sentence

Open `content/site.ts` on GitHub, press the pencil, change the words, and open a pull request. You don't need anything installed.

## Anything bigger

You need Node 22 or newer.

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:3000. Edit, save, and the page updates. Before you push:

```bash
npm run build && npm run check
```

The check needs Playwright once: `npm install --no-save playwright && npx playwright install chromium`.

## Common jobs

- **Add a job.** Add it to `work` in `content/site.ts`, pick a machine, give its room a colour (`[data-room="..."]`) and a layout (`[data-at="..."]`) in `app/globals.css`.
- **Change the photo.** Replace `public/me/sharad.webp`. It's cut out, with nothing behind it.
- **Change how a machine moves.** `components/rigs.ts`. No baking needed.

## What gets a yes, and what gets a no

Yes: a wrong fact put right, with its link. Something that runs better on an old phone. No: anything about Sharad without a source, a second orange ball, trackers or cookies.
