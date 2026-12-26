import { Ball } from "@/components/Ball";
import { Contact } from "@/components/Contact";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { Machine } from "@/components/Machine";
import { Paper } from "@/components/Paper";
import { Work } from "@/components/Work";
import { about } from "@/content/site";
import { asset } from "@/lib/asset";

export default function Page() {
  return (
    <>
      <Header />
      <main>
        <Hero />
        <Work />
        <Paper />
        <section id="about" className="room about" data-room="about">
          <h2 className="name">{about.title}</h2>
          <img className="face" src={asset("/me/sharad.webp")} width={700} height={700} alt="Sharad Mirani, smiling, in a navy blazer and a light blue shirt" loading="lazy" />
          <div className="words">{about.text.map((t) => <p key={t}>{t}</p>)}</div>
          <Machine name="pit" label="Shake the tank of balls" />
        </section>
        <Contact />
      </main>
      <Ball />
    </>
  );
}
