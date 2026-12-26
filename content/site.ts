import type { MachineName } from "@/lib/machines";

/**
 * Every word on the site lives here. Change it here and nowhere else.
 * It is written about Sharad, not in the first person, so nothing here is a quote. Where each fact comes from is next to it.
 */

export const site = {
  url: "https://saitec.github.io/sharad-folio-2027",
  title: "Sharad Mirani",
  description: "Sharad Mirani is the co-founder of AiStudio, for AI and engineering. Before that came trading, at Tower Research Capital, Vegah Trading and Optiver.",
};

export const links = {
  linkedin: "https://www.linkedin.com/in/sharad157/",
  aistudio: "https://www.aistudio.ae/",
  contact: "https://www.aistudio.ae/contact",
  paper: "https://arxiv.org/abs/1605.02470",
  scholar: "https://scholar.google.com/citations?user=kLYjyQgAAAAJ",
};

export const hero = {
  line: "Most of it is noise.",
  text: "Sharad Mirani finds the part that isn't. First on trading desks, for years. Now at AiStudio, for companies with real work to get through.",
  hint: "There's one orange ball in there. Press a letter to move it, or scroll and follow it down.",
  typed: "That's the name. Well typed.",
};

export type Work = { id: string; machine: MachineName; name: string; role: string; when: string; text: string[]; how: string; link?: { href: string; label: string } };

/** Newest first. Roles and dates: alphaxiv.org/@sharad-mirani. */
export const work: Work[] = [
  {
    // aistudio.ae: the team section, and the document operations case study
    id: "aistudio", machine: "funnel", name: "AiStudio", role: "Co-founder, AI and engineering", when: "July 2025 to now",
    text: [
      "AiStudio builds AI into companies that were busy long before it came along. It goes where the work already is, and stays until it's used every day.",
      "At one industrial group, people were retyping delivery notes by hand. Now about 9 in 10 documents come through with every invoice field right, and seven plants run on it.",
    ],
    how: "Anything goes in at the top. It comes out one at a time.",
    link: { href: links.aistudio, label: "Visit AiStudio" },
  },
  {
    // aistudio.ae describes the trading years as a whole, so this does too
    id: "tower", machine: "tower", name: "Tower", role: "Quantitative trader, Tower Research Capital", when: "January 2024 to March 2025",
    text: ["Through the trading years, Sharad built machine learning for high-frequency trading and everything it runs on, from the backtest to going live. In that world, late is the same as wrong."],
    how: "Press to load the ball. When it drops, press again.",
  },
  {
    id: "vegah", machine: "galton", name: "Vegah", role: "Quantitative trader, Vegah Trading", when: "Amsterdam, February to December 2023",
    text: ["Nobody can tell you where one ball will land. Drop a hundred, and you can draw the answer before you start."],
    how: "Press it for two dozen at once.",
  },
  {
    id: "optiver", machine: "delta", name: "Optiver", role: "Delta One product trader, Optiver", when: "Amsterdam, February 2018 to January 2022",
    text: ["Delta one means one for one. The thing underneath moves by one, and yours does too. It sounds simple. Sharad spent four years on it."],
    how: "Move the top row. The steel one copies it.",
  },
  {
    id: "goldman", machine: "abacus", name: "Goldman", role: "Analyst, Goldman Sachs", when: "June 2017 to January 2018",
    text: ["Eight months, straight after IIT Bombay. Then it was off to Amsterdam."],
    how: "It's telling the time. Press it and it loses count.",
  },
];

/** What Tower says back. Most people react to something they see in about a quarter of a second. */
export const reaction = {
  idle: "How fast are you?", unit: "ms", wait: "Wait for it", soon: "Too soon", missed: "Gone", go: "Now",
  verdict: (n: number) => (n < 190 ? "Did you guess?" : n < 240 ? "That's fast." : n < 290 ? "About the same as everyone." : "The ball nearly made it."),
};

/** arxiv.org/abs/1605.02470. The tennis test is section 6.3. The remark about the order settling first is in the conclusions. */
export const paper = {
  title: "It started with this or that",
  text: "In 2016, at IIT Bombay, Sharad co-wrote a paper about a small question. If all you know is which of two things people prefer, can you rank everything? You can. The authors tried it on 154 tennis players who hadn't all played each other.",
  link: "Read the paper",
  ask: "Which one do you like more?",
  how: "This is the method from the paper, running on your choices. It picks a marble at random, nudges the scores until that one fits, and does it a few hundred times.",
  more: (n: number) => (n === 1 ? "One more and it'll have an opinion." : `${n} more and it'll have an opinion.`),
  done: (name: string) => `You're a ${name} person.`,
  after: "Keep going if you disagree.",
  again: "Start again",
};

/** Education: alphaxiv.org/@sharad-mirani. Co-founder and Dubai: aistudio.ae. Portrait: aistudio.ae. */
export const about = {
  title: "Meet Sharad",
  text: [
    "Electrical engineering at IIT Bombay, 2012 to 2017. Then trading, a lot of it in Amsterdam.",
    "These days it's Dubai, building AiStudio with Monish Pathare.",
  ],
};

export const contact = {
  title: "Say hello",
  text: "LinkedIn is the quickest way to reach Sharad.",
  button: "Message Sharad",
  how: "Hold the spring down, then let go.",
};

/** The button that mutes the page. */
export const sound = "Sound";

/** The page for a wrong address. */
export const lost = { title: "404", text: "The ball isn't here either.", back: "Back to the start" };
