import { useEffect, useMemo, useRef, useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import {
  Check,
  Copy,
  Feather,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Upload,
} from 'lucide-react'
import { toast } from 'sonner'
import { PageShell } from '@/components/site-shell'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import {
  DEFAULT_SOUND,
  ERAS,
  GENRES,
  KEYS,
  LANGUAGES,
  MODES,
  MOODS,
  RENDER_STAGES,
  TIME_SIGS,
  VOCALS,
  VOICES,
  energyWord,
  img,
  soundPrompt,
  type Format,
  type Mode,
  type SoundSettings,
} from '@/lib/studio'
import { SAMPLE_LYRICS, STUB_RENDER, type RenderResult } from '@/lib/fixtures'

export const Route = createFileRoute('/studio')({
  head: () => ({ meta: [{ title: 'Studio · D minor Studio' }] }),
  component: Studio,
})

type Phase = 'idle' | 'rendering' | 'done'

function Studio() {
  const [mode, setMode] = useState<Mode>('create')
  const [idea, setIdea] = useState('rising from the ashes, a knight who refuses to stay down')
  const [sound, setSound] = useState<SoundSettings>(DEFAULT_SOUND)
  const [lyrics, setLyrics] = useState(SAMPLE_LYRICS)
  const [script, setScript] = useState('')
  const [voice, setVoice] = useState('onyx')
  const [track, setTrack] = useState<string | null>(null)
  const [format, setFormat] = useState<Format>('vertical')
  const [lite, setLite] = useState(true)
  const [captions, setCaptions] = useState(true)
  const [phase, setPhase] = useState<Phase>('idle')
  const [stage, setStage] = useState(0)
  const [result, setResult] = useState<RenderResult | null>(null)
  const timers = useRef<number[]>([])

  const prompt = useMemo(
    () => soundPrompt(sound, mode === 'speech' || mode === 'short'),
    [sound, mode],
  )
  const set = <K extends keyof SoundSettings>(k: K, v: SoundSettings[K]) =>
    setSound((s) => ({ ...s, [k]: v }))

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const missing =
    mode === 'song' && !track
      ? 'Add your track to cut a video to it.'
      : !idea.trim() && !(mode === 'speech' && script.trim())
        ? 'Give the studio an idea to work from.'
        : null

  function startPreview() {
    if (missing) {
      toast.error(missing)
      return
    }
    timers.current.forEach(clearTimeout)
    setPhase('rendering')
    setStage(0)
    setResult(null)
    RENDER_STAGES.forEach((_, i) => {
      timers.current.push(window.setTimeout(() => setStage(i + 1), 900 * (i + 1)))
    })
    timers.current.push(
      window.setTimeout(() => {
        setResult({ ...STUB_RENDER, mode })
        setPhase('done')
      }, 900 * RENDER_STAGES.length + 300),
    )
  }

  return (
    <PageShell>
      <div className="mx-auto max-w-content px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono-ui text-xs tracking-[0.25em] text-accent uppercase">Studio</p>
            <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
              What are we making?
            </h1>
          </div>
          <p className="max-w-sm text-sm text-muted-foreground">
            Every render starts as a fast preview: 3 keyframes, low res, Lite motion.
          </p>
        </div>

        {/* Mode picker */}
        <div role="radiogroup" aria-label="Mode" className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {MODES.map((m) => (
            <button
              key={m.id}
              role="radio"
              aria-checked={mode === m.id}
              onClick={() => setMode(m.id)}
              className={cn(
                'rounded-xl border p-4 text-left transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                mode === m.id
                  ? 'border-primary bg-primary/10'
                  : 'border-border bg-card hover:border-muted-foreground/50',
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-lg font-bold">{m.name}</span>
                {mode === m.id && <Check className="size-4 text-primary" />}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{m.tagline}</p>
            </button>
          ))}
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_24rem]">
          {/* Left: inputs */}
          <div className="space-y-8">
            <Panel title="The idea">
              <Label htmlFor="idea" className="sr-only">Idea</Label>
              <Input
                id="idea"
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                placeholder={mode === 'short' ? 'Live tonight 8 PM Central' : 'knight vs dragon, comeback'}
                className="h-12 text-base"
              />
            </Panel>

            {mode === 'song' && (
              <Panel title="Your track" hint="MP3 or WAV. Suno exports work great.">
                <label className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-border bg-background/50 px-6 py-10 text-center transition-colors hover:border-primary/60">
                  <Upload className="size-7 text-primary" />
                  {track ? (
                    <span className="font-medium">{track}</span>
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      Drop your song here or <span className="text-foreground underline">browse</span>
                    </span>
                  )}
                  <input
                    type="file"
                    accept="audio/*"
                    className="sr-only"
                    onChange={(e) => setTrack(e.target.files?.[0]?.name ?? null)}
                  />
                </label>
              </Panel>
            )}

            {(mode === 'create' || mode === 'speech' || mode === 'short') && (
              <SoundDesigner sound={sound} set={set} instrumental={mode !== 'create'} />
            )}

            {mode === 'create' && sound.vocals !== 'none' && (
              <Panel
                title="Lyrics"
                hint="Leave empty and the studio writes them."
                action={
                  <Button asChild variant="ghost" size="sm">
                    <Link to="/pen"><Feather /> Polish in Pen</Link>
                  </Button>
                }
              >
                <Textarea
                  value={lyrics}
                  onChange={(e) => setLyrics(e.target.value)}
                  rows={10}
                  className="font-mono-ui text-sm leading-relaxed"
                  aria-label="Lyrics"
                />
              </Panel>
            )}

            {mode === 'speech' && (
              <Panel title="Script" hint="Leave empty and we write a complete, moving speech.">
                <Textarea
                  value={script}
                  onChange={(e) => setScript(e.target.value)}
                  rows={7}
                  placeholder="Paste your speech, one paragraph per line…"
                  aria-label="Script"
                />
                <div className="mt-4 max-w-xs space-y-1.5">
                  <Label>Voice</Label>
                  <Select value={voice} onValueChange={setVoice}>
                    <SelectTrigger className="w-full capitalize"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {VOICES.map((v) => (
                        <SelectItem key={v} value={v} className="capitalize">{v}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </Panel>
            )}

            <Panel title="Output">
              <div className="grid gap-6 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label>Format</Label>
                  <div className="flex gap-2">
                    {(['vertical', 'wide'] as const).map((f) => (
                      <button
                        key={f}
                        onClick={() => setFormat(f)}
                        aria-pressed={format === f}
                        className={cn(
                          'flex flex-1 flex-col items-center gap-1.5 rounded-lg border py-3 text-xs capitalize transition-colors',
                          format === f ? 'border-primary bg-primary/10' : 'border-border hover:border-muted-foreground/50',
                        )}
                      >
                        <span
                          className={cn('rounded-sm border-2 border-current', f === 'vertical' ? 'h-6 w-3.5' : 'h-3.5 w-6')}
                          aria-hidden
                        />
                        {f === 'vertical' ? 'Vertical 9:16' : 'Wide 16:9'}
                      </button>
                    ))}
                  </div>
                </div>
                <ToggleRow
                  id="motion"
                  label={lite ? 'Lite motion' : 'AI Motion'}
                  hint={lite ? 'Keyframe + camera move' : 'Every shot animated'}
                  checked={!lite}
                  onChange={(v) => setLite(!v)}
                />
                <ToggleRow
                  id="captions"
                  label="Captions"
                  hint="Break on natural pauses"
                  checked={captions}
                  onChange={setCaptions}
                />
              </div>
            </Panel>
          </div>

          {/* Right: render */}
          <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-mono-ui text-xs tracking-widest text-muted-foreground uppercase">
                  {mode === 'create' ? 'Music prompt' : 'Music bed'}
                </h2>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Copy prompt"
                  onClick={() => {
                    void navigator.clipboard?.writeText(prompt)
                    toast.success('Prompt copied')
                  }}
                >
                  <Copy />
                </Button>
              </div>
              <p className="mt-2 font-mono-ui text-sm leading-relaxed text-accent">{prompt}</p>
            </div>

            <RenderPanel phase={phase} stage={stage} result={result} format={format} captions={captions} />

            <div className="flex flex-col gap-2">
              <Button size="lg" className="h-12 text-base" onClick={startPreview} disabled={phase === 'rendering'}>
                {phase === 'rendering' ? <Loader2 className="animate-spin" /> : <Sparkles />}
                {phase === 'done' ? 'Render another preview' : 'Render free preview'}
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-12"
                disabled={phase !== 'done'}
                onClick={() => toast('Full renders open with accounts and billing.', { description: 'Your preview settings are kept.' })}
              >
                Full render · {lite ? 'Lite' : 'AI Motion'}
              </Button>
              {missing && phase === 'idle' && (
                <p className="text-center text-xs text-muted-foreground">{missing}</p>
              )}
            </div>
          </aside>
        </div>
      </div>
    </PageShell>
  )
}

function Panel({
  title,
  hint,
  action,
  children,
}: {
  title: string
  hint?: string
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="rounded-xl border border-border bg-card/60 p-5 sm:p-6">
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold">{title}</h2>
          {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

function ToggleRow({
  id,
  label,
  hint,
  checked,
  onChange,
}: {
  id: string
  label: string
  hint: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg border border-border p-3">
      <div>
        <Label htmlFor={id}>{label}</Label>
        <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  )
}

function SoundDesigner({
  sound,
  set,
  instrumental,
}: {
  sound: SoundSettings
  set: <K extends keyof SoundSettings>(k: K, v: SoundSettings[K]) => void
  instrumental: boolean
}) {
  const toggleGenre = (g: string) => {
    if (sound.genres.includes(g)) set('genres', sound.genres.filter((x) => x !== g))
    else if (sound.genres.length < 3) set('genres', [...sound.genres, g])
    else toast('Blend up to 3 genres', { description: 'Remove one to add another.' })
  }
  return (
    <Panel
      title="Sound Designer"
      hint={instrumental ? 'Shapes the instrumental bed under the voice.' : 'Every setting becomes one precise music prompt.'}
    >
      <div className="space-y-6">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <Label>Genre blend</Label>
            <span className="font-mono-ui text-xs text-muted-foreground">{sound.genres.length}/3</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {GENRES.map((g) => {
              const on = sound.genres.includes(g)
              return (
                <button
                  key={g}
                  onClick={() => toggleGenre(g)}
                  aria-pressed={on}
                  className={cn(
                    'rounded-full border px-3 py-1.5 text-sm transition-colors',
                    on ? 'border-primary bg-primary text-primary-foreground' : 'border-border hover:border-muted-foreground/60',
                  )}
                >
                  {g}
                </button>
              )
            })}
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <Range label="Tempo" value={sound.bpm} min={60} max={180} suffix=" BPM" onChange={(v) => set('bpm', v)} />
          <Range
            label="Energy"
            value={sound.energy}
            min={0}
            max={100}
            display={energyWord(sound.energy)}
            onChange={(v) => set('energy', v)}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Pick label="Key" value={sound.key} options={KEYS} onChange={(v) => set('key', v)} />
          <Pick label="Time" value={sound.timeSig} options={TIME_SIGS} onChange={(v) => set('timeSig', v)} />
          <Pick
            label="Era"
            value={sound.era || 'any'}
            options={ERAS.map((e) => e || 'any')}
            onChange={(v) => set('era', v === 'any' ? '' : v)}
          />
        </div>

        <div>
          <Label className="mb-2">Mood</Label>
          <div className="flex flex-wrap gap-2">
            {MOODS.map((m) => (
              <button
                key={m}
                onClick={() => set('mood', sound.mood === m ? '' : m)}
                aria-pressed={sound.mood === m}
                className={cn(
                  'rounded-md border px-3 py-1.5 text-sm transition-colors',
                  sound.mood === m ? 'border-accent bg-accent text-accent-foreground' : 'border-border hover:border-muted-foreground/60',
                )}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="instruments">Instruments</Label>
            <Input
              id="instruments"
              value={sound.instruments}
              onChange={(e) => set('instruments', e.target.value)}
              placeholder="slide guitar, 808s, strings"
            />
          </div>
          {!instrumental && (
            <div className="grid grid-cols-2 gap-4">
              <Pick label="Vocals" value={sound.vocals} options={VOCALS} onChange={(v) => set('vocals', v)} />
              <Pick label="Language" value={sound.language} options={LANGUAGES} onChange={(v) => set('language', v)} />
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="describe">Anything else</Label>
          <Input
            id="describe"
            value={sound.describe}
            onChange={(e) => set('describe', e.target.value)}
            placeholder="sad cowboy synthwave at 3am in the rain"
          />
        </div>
      </div>
    </Panel>
  )
}

function Range({
  label,
  value,
  min,
  max,
  suffix = '',
  display,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  suffix?: string
  display?: string
  onChange: (v: number) => void
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <Label>{label}</Label>
        <span className="font-mono-ui text-sm text-accent">{display ?? `${value}${suffix}`}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        aria-label={label}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-[var(--primary)]"
      />
    </div>
  )
}

function Pick({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: string
  options: string[]
  onChange: (v: string) => void
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-full capitalize" aria-label={label}><SelectValue /></SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o} value={o} className="capitalize">{o}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function RenderPanel({
  phase,
  stage,
  result,
  format,
  captions,
}: {
  phase: Phase
  stage: number
  result: RenderResult | null
  format: Format
  captions: boolean
}) {
  if (phase === 'idle')
    return (
      <div className="flex flex-col items-center rounded-xl border border-dashed border-border px-6 py-10 text-center">
        <div className="flex h-10 items-end gap-1" aria-hidden>
          {[0.3, 0.6, 1, 0.5, 0.8, 0.4].map((h, i) => (
            <span key={i} className="w-1.5 rounded-full bg-muted-foreground/40" style={{ height: `${h * 100}%` }} />
          ))}
        </div>
        <p className="mt-4 font-medium">Your preview plays here</p>
        <p className="mt-1 text-sm text-muted-foreground">About 30 seconds, watermarked, free.</p>
      </div>
    )

  if (phase === 'rendering')
    return (
      <div className="rounded-xl border border-border bg-card p-5" aria-live="polite">
        <ol className="space-y-3">
          {RENDER_STAGES.map((s, i) => {
            const state = i < stage ? 'done' : i === stage ? 'active' : 'todo'
            return (
              <li key={s.step} className="flex items-start gap-3">
                <span
                  className={cn(
                    'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border text-[10px]',
                    state === 'done' && 'border-primary bg-primary text-primary-foreground',
                    state === 'active' && 'border-accent text-accent',
                    state === 'todo' && 'border-border text-muted-foreground',
                  )}
                >
                  {state === 'done' ? <Check className="size-3" /> : state === 'active' ? <Loader2 className="size-3 animate-spin" /> : i + 1}
                </span>
                <div>
                  <p className={cn('text-sm font-medium', state === 'todo' && 'text-muted-foreground')}>
                    <span className="font-mono-ui text-xs text-muted-foreground">{s.step}</span> {s.label}
                  </p>
                  {state === 'active' && <p className="text-xs text-muted-foreground">{s.detail}</p>}
                </div>
              </li>
            )
          })}
        </ol>
      </div>
    )

  return result ? <Player result={result} format={format} captions={captions} /> : null
}

function Player({ result, format, captions }: { result: RenderResult; format: Format; captions: boolean }) {
  const [t, setT] = useState(0)
  const [playing, setPlaying] = useState(true)

  useEffect(() => {
    if (!playing) return
    const id = window.setInterval(() => {
      setT((x) => {
        const next = x + 0.1
        if (next >= result.duration) {
          setPlaying(false)
          return result.duration
        }
        return next
      })
    }, 100)
    return () => clearInterval(id)
  }, [playing, result.duration])

  const shotIndex = Math.max(0, result.shots.findIndex((s) => t >= s.start && t < s.end))
  const shot = result.shots[t >= result.duration ? result.shots.length - 1 : shotIndex]
  const caption = [...result.captions].reverse().find((c) => t >= c.t)
  const fmt = (s: number) => `0:${String(Math.floor(s)).padStart(2, '0')}`

  return (
    <div className="space-y-4">
      <div
        className={cn(
          'relative mx-auto overflow-hidden rounded-xl border border-border bg-black',
          format === 'vertical' ? 'aspect-[9/16] max-h-[30rem]' : 'aspect-video w-full',
        )}
      >
        {result.shots.map((s) => (
          <img
            key={s.file}
            src={img(s.file, 640)}
            alt={s.image}
            className={cn(
              'absolute inset-0 h-full w-full object-cover transition-opacity duration-500',
              s === shot ? 'opacity-100' : 'opacity-0',
            )}
            style={s === shot ? { transform: `scale(${1 + ((t - s.start) / (s.end - s.start)) * 0.12})` } : undefined}
          />
        ))}
        <span className="absolute top-3 right-3 font-mono-ui text-xs tracking-widest text-white/60">PREVIEW</span>
        {shot.peak && (
          <Badge className="absolute top-3 left-3 bg-accent text-accent-foreground">PEAK · hook</Badge>
        )}
        {captions && caption && (
          <p className="absolute right-4 bottom-8 left-4 text-center font-display text-lg font-extrabold text-white [text-shadow:0_2px_0_#000,0_0_12px_#000]">
            {caption.text}
          </p>
        )}
      </div>

      <div className="flex items-center gap-3">
        <Button
          size="icon"
          variant="secondary"
          aria-label={playing ? 'Pause' : 'Play'}
          onClick={() => {
            if (t >= result.duration) setT(0)
            setPlaying((p) => !p)
          }}
        >
          {t >= result.duration ? <RotateCcw /> : playing ? <Pause /> : <Play />}
        </Button>
        <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
          {result.shots.map((s) => (
            <span
              key={s.file}
              className={cn('absolute top-0 h-full', s.peak ? 'bg-accent/30' : '')}
              style={{ left: `${(s.start / result.duration) * 100}%`, width: `${((s.end - s.start) / result.duration) * 100}%` }}
            />
          ))}
          <span className="absolute top-0 left-0 h-full bg-primary" style={{ width: `${(t / result.duration) * 100}%` }} />
        </div>
        <span className="font-mono-ui text-xs text-muted-foreground">{fmt(t)} / {fmt(result.duration)}</span>
      </div>

      <div className="rounded-xl border border-border bg-card p-5">
        <p className="font-mono-ui text-xs text-muted-foreground">Directed</p>
        <h3 className="font-display text-2xl font-bold">{result.title}</h3>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{result.bible}</p>
        <ol className="mt-4 space-y-3">
          {result.shots.map((s, i) => (
            <li key={s.file} className={cn('flex gap-3 rounded-lg p-2 transition-colors', s === shot && 'bg-secondary')}>
              <img src={img(s.file, 120)} alt="" className="h-16 w-9 shrink-0 rounded object-cover" />
              <div className="min-w-0">
                <p className="text-xs font-medium">
                  Shot {i + 1} {s.peak && <span className="text-accent">· PEAK</span>}
                </p>
                <p className="text-xs text-muted-foreground">{s.image}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
