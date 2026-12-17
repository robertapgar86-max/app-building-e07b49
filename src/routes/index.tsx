import { createFileRoute, Link } from '@tanstack/react-router'
import {
  ArrowRight,
  AudioLines,
  Clapperboard,
  Feather,
  Mic2,
  Sparkles,
  Zap,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PageShell } from '@/components/site-shell'
import { RENDER_STAGES, img } from '@/lib/studio'

export const Route = createFileRoute('/')({
  component: Home,
})

const FEATURES = [
  {
    icon: Clapperboard,
    name: 'Song → Video',
    body: 'Drop in your finished track. We find the beats, hear the words and cut a music video where the biggest shots land on the hook.',
  },
  {
    icon: AudioLines,
    name: 'Create',
    body: 'Blend up to three genres, set BPM, key, energy and vocals in the Sound Designer, and get a brand-new song that is actually sung.',
  },
  {
    icon: Mic2,
    name: 'Speech',
    body: 'Paste a script or let us write one. A warm AI voice reads it over a music bed, with scenes and captions that follow every word.',
  },
  {
    icon: Zap,
    name: 'Short',
    body: 'A thirty-second, scroll-stopping hook video for TikTok and Reels. Announce a show, a drop, a moment.',
  },
  {
    icon: Feather,
    name: 'Pen',
    body: 'An AI lyric writer that keeps your voice: fix weak lines, finish the song, rewrite the hook, match a flow. Rhymes are free.',
  },
]

function Home() {
  return (
    <PageShell>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute -top-40 left-1/3 h-[38rem] w-[38rem] rounded-full bg-primary/20 blur-[140px]"
          aria-hidden
        />
        <div className="relative mx-auto grid max-w-content gap-12 px-4 pt-14 pb-20 sm:px-6 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:pt-20">
          <div>
            <p className="rise font-mono-ui text-xs tracking-[0.25em] text-accent uppercase">
              Idea in · finished piece out
            </p>
            <h1 className="rise mt-5 font-display text-5xl leading-[0.95] font-extrabold tracking-tight [animation-delay:80ms] sm:text-7xl lg:text-[5.5rem]">
              Write it at 3 a.m.
              <br />
              <span className="text-primary">Watch it by sunrise.</span>
            </h1>
            <p className="rise mt-6 max-w-xl text-lg text-muted-foreground [animation-delay:160ms]">
              D minor Studio turns one idea into a finished song, music video,
              speech or short. Design the sound, sharpen the lyrics, and hear
              and see a preview before you pay for the full render.
            </p>
            <div className="rise mt-9 flex flex-wrap gap-3 [animation-delay:240ms]">
              <Button asChild size="lg" className="h-12 px-6 text-base">
                <Link to="/studio">
                  Open the Studio <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 px-6 text-base">
                <Link to="/pen">
                  <Feather /> Try the Pen
                </Link>
              </Button>
            </div>
            <dl className="rise mt-12 grid max-w-md grid-cols-3 gap-6 border-t border-border/60 pt-6 [animation-delay:320ms]">
              {[
                ['5', 'modes'],
                ['20–40 s', 'free preview'],
                ['24', 'shots per video'],
              ].map(([v, l]) => (
                <div key={l}>
                  <dt className="font-display text-2xl font-bold">{v}</dt>
                  <dd className="text-xs text-muted-foreground">{l}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="rise relative mx-auto w-full max-w-sm [animation-delay:200ms] lg:max-w-none">
            <div className="relative aspect-[4/5] overflow-hidden rounded-2xl border border-border/70 shadow-2xl shadow-primary/10">
              <img
                src={img('hero.jpg', 900)}
                alt="A singer alone on a smoky stage under a red spotlight"
                className="h-full w-full object-cover"
                width={900}
                height={1125}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
              <p className="absolute bottom-16 left-0 right-0 text-center font-display text-xl font-extrabold tracking-wide drop-shadow-lg">
                I CAME BACK FROM THE FIRE
              </p>
            </div>
            <div className="absolute -bottom-6 -left-4 w-64 rounded-xl border border-border bg-card/95 p-4 shadow-xl backdrop-blur sm:-left-10">
              <div className="flex items-center justify-between font-mono-ui text-[11px] text-muted-foreground">
                <span>4/5 · Shoot</span>
                <span className="text-accent">PEAK</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                <div className="h-full w-4/5 rounded-full bg-primary" />
              </div>
              <p className="mt-3 text-sm font-medium">Back From the Fire</p>
              <p className="text-xs text-muted-foreground">
                Southern Rock × Trap · 92 BPM · D minor
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Modes */}
      <section className="border-t border-border/60">
        <div className="mx-auto max-w-content px-4 py-20 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
              One studio,
              <br />
              five ways in.
            </h2>
            <p className="max-w-sm text-muted-foreground">
              Start from a track, a feeling, a script or a single line. Every
              mode ends in something you can post.
            </p>
          </div>
          <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f, i) => (
              <article
                key={f.name}
                className={`group bg-card p-7 transition-colors hover:bg-secondary/60 ${i === 0 ? 'lg:row-span-2 lg:flex lg:flex-col lg:justify-between' : ''}`}
              >
                <div>
                  <f.icon className="size-6 text-primary transition-transform group-hover:-translate-y-0.5" />
                  <h3 className="mt-5 font-display text-2xl font-bold">{f.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {f.body}
                  </p>
                </div>
                {i === 0 && (
                  <div className="mt-8 hidden grid-cols-3 gap-2 lg:grid">
                    {['shot-1.jpg', 'shot-2.jpg', 'shot-3.jpg'].map((s) => (
                      <img
                        key={s}
                        src={img(s, 240)}
                        alt=""
                        className="aspect-[9/16] w-full rounded-md object-cover"
                        loading="lazy"
                      />
                    ))}
                  </div>
                )}
              </article>
            ))}
            <Link
              to="/studio"
              className="flex items-center justify-between bg-primary p-7 text-primary-foreground transition-opacity hover:opacity-90"
            >
              <span className="font-display text-2xl font-bold">Start with a preview</span>
              <ArrowRight className="size-6" />
            </Link>
          </div>
        </div>
      </section>

      {/* Pipeline */}
      <section className="border-t border-border/60 bg-card/40">
        <div className="mx-auto max-w-content px-4 py-20 sm:px-6">
          <p className="font-mono-ui text-xs tracking-[0.25em] text-accent uppercase">
            The pipeline
          </p>
          <h2 className="mt-3 max-w-2xl font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
            A director, an editor and a mixing engineer, in five steps.
          </h2>
          <ol className="mt-12 grid gap-6 md:grid-cols-5">
            {RENDER_STAGES.map((s) => (
              <li key={s.step} className="relative border-t-2 border-primary/70 pt-5">
                <span className="font-mono-ui text-xs text-muted-foreground">{s.step}</span>
                <h3 className="mt-1 font-display text-xl font-bold">{s.label}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{s.detail}</p>
              </li>
            ))}
          </ol>
          <div className="mt-14 grid gap-4 md:grid-cols-3">
            {[
              {
                t: 'Chorus-aware direction',
                b: 'The loudest stretch of your song gets the most spectacular images. Cuts speed up when the track hits.',
              },
              {
                t: 'Captions that read like lyrics',
                b: 'Lines break on natural pauses, not every four words, so captions breathe with the singer.',
              },
              {
                t: 'Lite or AI Motion',
                b: 'Lite turns each keyframe into a smooth camera move. AI Motion animates every shot.',
              },
            ].map((x) => (
              <div key={x.t} className="rounded-xl border border-border bg-background/60 p-6">
                <Sparkles className="size-5 text-accent" />
                <h3 className="mt-3 font-semibold">{x.t}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{x.b}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-border/60">
        <div className="mx-auto flex max-w-content flex-col items-start gap-8 px-4 py-24 sm:px-6 md:flex-row md:items-center md:justify-between">
          <h2 className="max-w-xl font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
            Hear it and see it <span className="text-primary">before you pay.</span>
          </h2>
          <Button asChild size="lg" className="h-12 px-6 text-base">
            <Link to="/studio">
              Make a free preview <ArrowRight />
            </Link>
          </Button>
        </div>
      </section>
    </PageShell>
  )
}
