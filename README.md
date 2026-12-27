# Sharad Mirani

A personal site for Sharad Mirani, co-founder of AiStudio.

**Hosted version: [saitec.github.io/sharad-folio-2027](https://saitec.github.io/sharad-folio-2027/)**

Hundreds of balls, and one of them is orange. It starts in Sharad's name, and as you scroll it goes down the page with you, from one see-through machine to the next. The white ones are noise. The orange one is the thing worth finding. That was the job on trading desks, and it's the job now.

![The top of the page: six glass letters that spell Sharad, full of white balls and one orange one](docs/top-light.jpg)

## What's on the page

1. **Six glass letters.** They're half full, and the balls are loose. Stir them with the mouse, press a letter, or type "sharad" on your keyboard. The orange ball goes where you press.
2. **AiStudio, a funnel.** Anything goes in at the top. It comes out one at a time.
3. **Tower, a reaction test.** Press, wait for the drop, press again. It falls the way things really fall, so the place you catch it is how long you took.
4. **Vegah, a board of pins.** Each ball goes left or right ten times. Nobody decides, and it still makes the same curve every time.
5. **Optiver, delta one.** White balls on top, steel ones underneath. The bottom row copies the top row, one for one.
6. **Goldman, an abacus.** It's telling the time. The last wire is seconds.
7. **The paper.** Pick the marble you like more, seven times. The page then runs the method from Sharad's 2016 paper on your choices and ranks all eight. The room turns the colour of the winner.
8. **About**, and **a spring** that shoots the ball back to the top.

The switch at the top turns the lights off.

![The same page at night](docs/top-dark.jpg)

There's a picture of every part, in light, dark and on a phone, in [the gallery](docs/gallery.md).

## Run it

You need [Node](https://nodejs.org) 22 or newer. No accounts, no keys.

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:3000. To make the finished site, a folder of plain files called `out`:

```bash
npm run build
```

## Change the words

They're all in [`content/site.ts`](content/site.ts), each next to a note that says where the fact came from.

## Put it live

The repo carries its own publishing steps. Push to `main` on GitHub, and it builds, runs the checks, hands the result to GitHub Pages, and compares every live file with what was built. In the repo's settings, under Pages, the source must be GitHub Actions. That's already done here. For your own domain, put its name in `public/CNAME`.

## Things to know

- The facts come from aistudio.ae, from the paper, and from Sharad's alphaXiv profile, which marks its job dates as unverified. If one is wrong, change it in `content/site.ts`.
- The site is written about Sharad, not as Sharad. Nothing on it is a quote.
- The portrait comes from aistudio.ae.
- What other people made, and their licences, is in [THIRD-PARTY.md](THIRD-PARTY.md).
