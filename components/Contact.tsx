"use client";
import { useState } from "react";
import { play } from "tonette";
import { contact, links } from "@/content/site";
import { Machine } from "./Machine";

export function Contact() {
  const [away, setAway] = useState(false);
  const up = () => {
    play("launch"); if (away) return; setAway(true);
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches; // the page follows the ball to the top
    setTimeout(() => { scrollTo({ top: 0, behavior: calm ? "instant" : "smooth" }); setAway(false); }, calm ? 0 : 420);
  };
  return (
    <section id="contact" className="room contact" data-room="contact">
      <h2 className="name">{contact.title}</h2>
      <div className="words">
        <p>{contact.text}</p>
        <p><a className="button" href={links.linkedin}>{contact.button}</a></p>
        <p className="more"><a className="go" href={links.contact}>Talk to AiStudio</a></p>
      </div>
      <div className="launcher"><Machine name="spring" sound="none" label="Launch the ball back to the top" onSay={(s) => s === "up" && up()} /><p className="how">{contact.how}</p></div>
    </section>
  );
}
