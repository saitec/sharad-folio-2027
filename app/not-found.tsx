import { Machine } from "@/components/Machine";
import { lost } from "@/content/site";
import { asset } from "@/lib/asset";

export default function NotFound() {
  return (
    <main className="room lost" data-room="top">
      <h1 className="name">{lost.title}</h1>
      <Machine name="funnel" label="Shake the funnel" />
      <div className="words"><p>{lost.text}</p><p><a className="button" href={asset("/")}>{lost.back}</a></p></div>
    </main>
  );
}
