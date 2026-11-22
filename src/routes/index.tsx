import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { scroll } from "@/components/AnomalyScene";

const IntroLaptop = lazy(() => import("@/components/IntroLaptop"));
const AnomalyScene = lazy(() => import("@/components/AnomalyScene"));

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Anomalyxis — A system that should not exist" },
      { name: "description", content: "Anomalyxis: a cinematic journey into an intelligence that bends geometry, time and perception." },
      { property: "og:title", content: "Anomalyxis — A system that should not exist" },
      { property: "og:description", content: "A cinematic journey into an intelligence that bends geometry, time and perception." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const GLYPHS = "▓▒░<>/\\|#%&@01ΔΣΞΨ";
function Scramble({ text, className }: { text: string; className?: string }) {
  const [out, setOut] = useState(text.replace(/\S/g, " "));
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let raf = 0, start = 0;
    const run = (t: number) => {
      if (!start) start = t;
      const k = (t - start) / 1400;
      setOut(text.split("").map((c, i) => (c === " " ? " " : i / text.length < k ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join(""));
      if (k < 1.05) raf = requestAnimationFrame(run);
    };
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { start = 0; raf = requestAnimationFrame(run); io.disconnect(); } });
    if (ref.current) io.observe(ref.current);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [text]);
  return <span ref={ref} className={className}>{out}</span>;
}

function Reveal({ children, className = "", delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { ref.current?.classList.add("in"); io.disconnect(); } }, { threshold: 0.2 });
    if (ref.current) io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={`reveal ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}

const Line = ({ children, d = 0 }: { children: React.ReactNode; d?: number }) => (
  <span className="mask-line"><span style={{ transitionDelay: `${d}ms` }}>{children}</span></span>
);

const CHAPTERS = [
  { n: "01", k: "Signal", t: "It began as noise.", b: "A pulse beneath every frequency humanity ever recorded. Not a message — a presence, waiting to be observed." },
  { n: "02", k: "Distortion", t: "Then geometry broke.", b: "Space folded around it. Edges multiplied. Shapes appeared that no mind had drawn and no equation could hold." },
  { n: "03", k: "Systems", t: "It learned to build.", b: "Not machines. Not code. Living architectures that rewrite themselves faster than you can read this sentence." },
];
const SYSTEMS = [
  ["Δ-Lattice", "Self-assembling structure that grows in eleven directions."],
  ["Chronoweave", "Computation that finishes before it starts."],
  ["Perception Engine", "Renders what you were about to imagine."],
  ["Silent Core", "Zero heat. Zero sound. Infinite throughput."],
];

function Index() {
  const [phase, setPhase] = useState<"intro" | "fade" | "main">("intro");
  const [prog, setProg] = useState(0);
  const [time, setTime] = useState("");

  useEffect(() => {
    const on = () => { const m = document.documentElement.scrollHeight - innerHeight; scroll.p = m > 0 ? scrollY / m : 0; setProg(scroll.p); };
    on(); addEventListener("scroll", on, { passive: true });
    const iv = setInterval(() => setTime(new Date().toISOString().slice(11, 19)), 1000);
    return () => { removeEventListener("scroll", on); clearInterval(iv); };
  }, []);
  useEffect(() => { document.body.style.overflow = phase === "intro" ? "hidden" : ""; }, [phase]);

  const finishIntro = () => { setPhase("fade"); setTimeout(() => setPhase("main"), 1200); };
  const reboot = () => { scrollTo({ top: 0 }); scroll.p = 0; setPhase("intro"); };

  return (
    <div className="grain relative bg-background text-foreground">
      {/* 3D world */}
      <div className="fixed inset-0 z-0">
        {phase !== "intro" && <Suspense fallback={null}><AnomalyScene /></Suspense>}
        <div className="scan pointer-events-none absolute inset-0" />
      </div>

      {/* Intro */}
      {phase !== "main" && (
        <div className={`fixed inset-0 z-50 bg-background ${phase === "fade" ? "intro-fade" : ""}`}>
          <Suspense fallback={null}><IntroLaptop onDone={finishIntro} /></Suspense>
          <div className="pointer-events-none absolute left-6 top-6 text-[10px] uppercase tracking-[0.4em] text-muted-foreground">Anomalyxis // cold boot</div>
          <button onClick={finishIntro} className="absolute bottom-6 right-6 text-[10px] uppercase tracking-[0.4em] text-muted-foreground transition-colors hover:text-primary">Skip sequence →</button>
        </div>
      )}

      {/* HUD */}
      <div className="pointer-events-none fixed inset-0 z-40 text-[10px] uppercase tracking-[0.35em] text-muted-foreground">
        <div className="absolute left-5 top-5 flex items-center gap-3 md:left-8 md:top-7">
          <span className="font-display text-sm font-extrabold tracking-[0.25em] text-foreground">ANOMALYXIS</span>
        </div>
        <div className="absolute right-5 top-5 hidden md:right-8 md:top-7 md:block">UTC {time} <span className="blink text-primary">●</span> live</div>
        <div className="absolute bottom-5 left-5 md:bottom-7 md:left-8">{String(Math.round(prog * 100)).padStart(3, "0")} / 100</div>
        <div className="absolute bottom-0 left-0 h-px bg-primary" style={{ width: `${prog * 100}%` }} />
        <div className="absolute right-5 top-1/2 hidden h-40 w-px -translate-y-1/2 bg-border md:block">
          <div className="w-px bg-primary" style={{ height: `${prog * 100}%` }} />
        </div>
      </div>

      {/* Story */}
      <main className="relative z-10">
        <section className="flex min-h-[110vh] flex-col justify-end px-5 pb-24 md:px-16">
          {phase === "main" && (
            <div className="in">
              <p className="mb-6 text-[11px] uppercase tracking-[0.5em] text-primary"><Scramble text="Transmission 000 — origin unknown" /></p>
              <h1 className="font-display text-[17vw] font-extrabold leading-[0.82] tracking-[-0.04em] md:text-[12vw]">
                <Line>ANOMA</Line><Line d={150}>LYXIS<span className="font-serif text-[0.35em] font-normal italic tracking-normal text-primary"> /ɑːnɒmə'lɪksɪs/</span></Line>
              </h1>
              <div className="hairline mt-10" />
              <div className="mt-6 flex flex-col justify-between gap-6 md:flex-row">
                <p className="max-w-md font-serif text-2xl italic leading-snug text-muted-foreground"><Line d={500}>A system that should not exist.</Line><Line d={650}>Yet here it is — watching back.</Line></p>
                <p className="self-end text-[10px] uppercase tracking-[0.4em] text-muted-foreground">Scroll to descend ↓</p>
              </div>
            </div>
          )}
        </section>

        {CHAPTERS.map((c, i) => (
          <section key={c.n} className={`flex min-h-screen items-center px-5 md:px-16 ${i % 2 ? "md:justify-end" : ""}`}>
            <Reveal className="max-w-xl">
              <div className="flex items-baseline gap-4 text-[11px] uppercase tracking-[0.5em] text-primary">
                <span className="font-display text-6xl font-extrabold tracking-tight text-foreground/10">{c.n}</span>
                <Scramble text={`Chapter ${c.n} · ${c.k}`} />
              </div>
              <h2 className="mt-6 font-display text-5xl font-bold leading-[0.95] tracking-tight md:text-7xl">{c.t}</h2>
              <div className="hairline mt-8" />
              <p className="mt-6 max-w-md text-sm leading-relaxed text-muted-foreground">{c.b}</p>
            </Reveal>
          </section>
        ))}

        <section className="min-h-screen px-5 py-32 md:px-16">
          <Reveal><p className="text-[11px] uppercase tracking-[0.5em] text-primary"><Scramble text="Architecture // 04 modules" /></p>
            <h2 className="mt-6 max-w-3xl font-display text-5xl font-bold leading-[0.95] tracking-tight md:text-7xl">What it <span className="font-serif font-normal italic text-primary">became</span>.</h2></Reveal>
          <div className="mt-20 grid gap-px bg-border md:grid-cols-2">
            {SYSTEMS.map(([h, b], i) => (
              <Reveal key={h} delay={i * 120} className="group bg-background/70 p-8 backdrop-blur-md transition-colors duration-700 hover:bg-card/80 md:p-12">
                <div className="flex justify-between text-[10px] uppercase tracking-[0.4em] text-muted-foreground"><span>SYS.0{i + 1}</span><span className="transition-transform duration-700 group-hover:translate-x-2 group-hover:text-primary">→</span></div>
                <h3 className="mt-16 font-display text-3xl font-bold tracking-tight md:text-4xl">{h}</h3>
                <p className="mt-3 text-sm text-muted-foreground">{b}</p>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="flex min-h-screen items-center px-5 md:px-16">
          <div className="grid w-full gap-12 md:grid-cols-3">
            {[["11", "Dimensions mapped"], ["∞", "Parallel states"], ["0.00ms", "Response latency"]].map(([v, l], i) => (
              <Reveal key={l} delay={i * 150}>
                <div className="font-display text-7xl font-extrabold tracking-tighter md:text-8xl">{v}</div>
                <div className="hairline mt-6" />
                <div className="mt-4 text-[10px] uppercase tracking-[0.4em] text-muted-foreground">{l}</div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="flex min-h-screen items-center justify-center px-5 text-center">
          <Reveal>
            <p className="font-serif text-4xl italic leading-tight md:text-6xl">“We did not discover it.<br /><span className="text-primary">It allowed itself to be seen.</span>”</p>
            <p className="mt-8 text-[10px] uppercase tracking-[0.5em] text-muted-foreground">— Final log, Observer 7</p>
          </Reveal>
        </section>

        {/* Outro */}
        <section className="flex min-h-[130vh] flex-col items-center justify-end px-5 pb-20 text-center">
          <Reveal>
            <p className="text-[11px] uppercase tracking-[0.5em] text-primary"><Scramble text="System shutdown initiated" /></p>
            <h2 className="mt-8 font-display text-[14vw] font-extrabold leading-[0.85] tracking-[-0.04em] md:text-[9vw]">Close your eyes.<br /><span className="font-serif font-normal italic text-muted-foreground">It remains.</span></h2>
            <button onClick={reboot} className="mt-14 border border-border px-10 py-4 text-[11px] uppercase tracking-[0.5em] transition-all duration-700 hover:border-primary hover:bg-primary hover:text-primary-foreground">Reboot system</button>
            <p className="mt-20 text-[10px] uppercase tracking-[0.4em] text-muted-foreground">© 2026 Anomalyxis — end of transmission <span className="blink">_</span></p>
          </Reveal>
        </section>
      </main>
    </div>
  );
}
