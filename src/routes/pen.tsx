import { useMemo, useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowRight, Check, Loader2, Search, Wand2 } from 'lucide-react'
import { toast } from 'sonner'
import { PageShell } from '@/components/site-shell'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { GENRES, MOODS, findRhymes, lyricLines, syllables, type PenAction } from '@/lib/studio'
import { ACTION_LABELS, PEN_STUBS, SAMPLE_LYRICS } from '@/lib/fixtures'

export const Route = createFileRoute('/pen')({
  head: () => ({ meta: [{ title: 'Pen · D minor Studio' }] }),
  component: Pen,
})

const ACTIONS: PenAction[] = ['fix', 'finish', 'hook', 'flow', 'rhymes']

type Outcome =
  | { state: 'idle' }
  | { state: 'loading' }
  | { state: 'error'; message: string }
  | { state: 'rhymes'; word: string; perfect: string[]; near: string[] }
  | { state: 'stub'; action: Exclude<PenAction, 'rhymes'> }

function Pen() {
  const [lyrics, setLyrics] = useState(SAMPLE_LYRICS)
  const [genre, setGenre] = useState('Southern Rock')
  const [mood, setMood] = useState('Defiant')
  const [action, setAction] = useState<PenAction>('finish')
  const [word, setWord] = useState('fire')
  const [out, setOut] = useState<Outcome>({ state: 'idle' })

  const lines = useMemo(() => lyrics.split('\n'), [lyrics])
  const sung = lyricLines(lyrics)
  const emptySections = lines.filter(
    (l, i) => l.trim().startsWith('[') && (!lines[i + 1] || !lines[i + 1].trim() || lines[i + 1].trim().startsWith('[')),
  ).length

  async function run() {
    if (action === 'rhymes') {
      if (!word.trim()) {
        setOut({ state: 'error', message: 'Type a word to rhyme.' })
        return
      }
      setOut({ state: 'loading' })
      try {
        const r = await findRhymes(word)
        setOut({ state: 'rhymes', word: word.trim(), ...r })
      } catch {
        setOut({ state: 'error', message: 'The rhyme finder is not answering. Try again in a moment.' })
      }
      return
    }
    if (!sung.length) {
      setOut({ state: 'error', message: 'Paste some lyrics first. The Pen works from your words.' })
      return
    }
    setOut({ state: 'loading' })
    window.setTimeout(() => setOut({ state: 'stub', action }), 1200)
  }

  function insertWord(w: string) {
    void navigator.clipboard?.writeText(w)
    toast.success(`“${w}” copied`)
  }

  return (
    <PageShell>
      <div className="mx-auto max-w-content px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono-ui text-xs tracking-[0.25em] text-accent uppercase">Pen</p>
            <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
              Your words, <span className="text-primary">sharper.</span>
            </h1>
          </div>
          <p className="max-w-sm text-sm text-muted-foreground">
            Keeps your voice, your story and your best lines. Never pads with clichés.
          </p>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_26rem]">
          {/* Editor */}
          <section className="rounded-xl border border-border bg-card/60">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
              <h2 className="font-display text-lg font-bold">Lyrics</h2>
              <div className="flex gap-4 font-mono-ui text-xs text-muted-foreground">
                <span>{sung.length} lines</span>
                <span>{sung.reduce((n, l) => n + syllables(l), 0)} syllables</span>
                {emptySections > 0 && <span className="text-accent">{emptySections} empty sections</span>}
              </div>
            </div>
            <div className="grid grid-cols-[3rem_1fr]">
              <div aria-hidden className="border-r border-border py-4 text-right font-mono-ui text-sm leading-7 text-muted-foreground/70">
                {lines.map((l, i) => (
                  <div key={i} className="pr-3">
                    {l.trim() && !l.trim().startsWith('[') ? syllables(l) : ''}
                  </div>
                ))}
              </div>
              <Textarea
                value={lyrics}
                onChange={(e) => setLyrics(e.target.value)}
                aria-label="Lyrics"
                wrap="off"
                className="min-h-[32rem] resize-none overflow-x-auto rounded-none border-0 bg-transparent px-4 py-4 font-mono-ui text-sm leading-7 shadow-none focus-visible:ring-0 dark:bg-transparent"
                style={{ height: `${Math.max(32, lines.length * 1.75 + 2)}rem` }}
              />
            </div>
          </section>

          {/* Actions */}
          <aside className="space-y-6 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-xl border border-border bg-card p-5">
              <div className="grid grid-cols-5 gap-1 rounded-lg bg-secondary p-1" role="tablist" aria-label="Pen action">
                {ACTIONS.map((a) => (
                  <button
                    key={a}
                    role="tab"
                    aria-selected={action === a}
                    onClick={() => {
                      setAction(a)
                      setOut({ state: 'idle' })
                    }}
                    className={cn(
                      'rounded-md py-2 text-sm font-medium transition-colors',
                      action === a ? 'bg-background text-foreground shadow' : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {ACTION_LABELS[a].name}
                  </button>
                ))}
              </div>
              <div className="mt-4 flex items-start justify-between gap-3">
                <p className="text-sm text-muted-foreground">{ACTION_LABELS[action].blurb}</p>
                <Badge variant={action === 'rhymes' ? 'default' : 'secondary'} className="shrink-0">
                  {ACTION_LABELS[action].cost}
                </Badge>
              </div>

              {action === 'rhymes' ? (
                <form
                  className="mt-4 flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault()
                    void run()
                  }}
                >
                  <Label htmlFor="word" className="sr-only">Word to rhyme</Label>
                  <Input id="word" value={word} onChange={(e) => setWord(e.target.value)} placeholder="fire" />
                  <Button type="submit" disabled={out.state === 'loading'}>
                    {out.state === 'loading' ? <Loader2 className="animate-spin" /> : <Search />} Find
                  </Button>
                </form>
              ) : (
                <>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <Pick label="Genre" value={genre} options={GENRES} onChange={setGenre} />
                    <Pick label="Mood" value={mood} options={MOODS} onChange={setMood} />
                  </div>
                  <Button className="mt-4 h-11 w-full" onClick={() => void run()} disabled={out.state === 'loading'}>
                    {out.state === 'loading' ? <Loader2 className="animate-spin" /> : <Wand2 />}
                    {ACTION_LABELS[action].name} my lyrics
                  </Button>
                </>
              )}
            </div>

            <Result out={out} current={lyrics} onApply={(l) => { setLyrics(l); setOut({ state: 'idle' }); toast.success('Applied to your lyrics') }} onWord={insertWord} />

            <Button asChild variant="outline" className="w-full">
              <Link to="/studio">
                Turn these lyrics into a song <ArrowRight />
              </Link>
            </Button>
          </aside>
        </div>
      </div>
    </PageShell>
  )
}

function Pick({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger className="w-full" aria-label={label}><SelectValue /></SelectTrigger>
        <SelectContent>
          {options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  )
}

function Result({
  out,
  current,
  onApply,
  onWord,
}: {
  out: Outcome
  current: string
  onApply: (lyrics: string) => void
  onWord: (w: string) => void
}) {
  if (out.state === 'idle') return null
  if (out.state === 'loading')
    return (
      <div className="space-y-3 rounded-xl border border-border bg-card p-5" aria-busy>
        <Skeleton className="h-4 w-1/3" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-5/6" />
        <Skeleton className="h-3 w-2/3" />
      </div>
    )
  if (out.state === 'error')
    return <p className="rounded-xl border border-destructive/50 bg-destructive/10 p-4 text-sm" role="alert">{out.message}</p>

  if (out.state === 'rhymes')
    return (
      <div className="rounded-xl border border-border bg-card p-5">
        <h3 className="font-display text-lg font-bold">Rhymes for “{out.word}”</h3>
        {out.perfect.length + out.near.length === 0 && (
          <p className="mt-2 text-sm text-muted-foreground">No rhymes found. Try a simpler form of the word.</p>
        )}
        {[['Perfect', out.perfect], ['Near', out.near]].map(([label, words]) =>
          (words as string[]).length ? (
            <div key={label as string} className="mt-4">
              <p className="mb-2 font-mono-ui text-xs text-muted-foreground uppercase">{label as string}</p>
              <div className="flex flex-wrap gap-1.5">
                {(words as string[]).map((w) => (
                  <button
                    key={w}
                    onClick={() => onWord(w)}
                    className={cn(
                      'rounded-md border px-2 py-1 text-sm transition-colors hover:border-primary',
                      label === 'Perfect' ? 'border-border' : 'border-dashed border-border text-muted-foreground',
                    )}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>
          ) : null,
        )}
      </div>
    )

  const stub = PEN_STUBS[out.action]
  if (stub.kind === 'hooks')
    return (
      <div className="space-y-3">
        {stub.choruses.map((c) => (
          <div key={c.title} className="rounded-xl border border-border bg-card p-5">
            <p className="font-display text-lg font-bold">“{c.title}”</p>
            <pre className="mt-2 font-mono-ui text-sm leading-6 whitespace-pre-wrap text-muted-foreground">{c.lyrics}</pre>
            <Button
              size="sm"
              variant="secondary"
              className="mt-3"
              onClick={() => onApply(current.replace(/\[Chorus\]\n(?:(?!\n\n|\n\[)[\s\S])*/, `[Chorus]\n${c.lyrics}`))}
            >
              <Check /> Use this chorus
            </Button>
          </div>
        ))}
      </div>
    )

  const before = lyricLines(current).slice(0, 4).map(syllables)
  const after = lyricLines(stub.lyrics).slice(0, 4).map(syllables)
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <h3 className="font-display text-lg font-bold">
        {out.action === 'fix' ? 'Fixed' : out.action === 'finish' ? 'Finished' : 'Flow matched'}
      </h3>
      {out.action === 'flow' && (
        <p className="mt-2 font-mono-ui text-xs text-muted-foreground">
          syllables {before.join(' · ')} → <span className="text-accent">{after.join(' · ')}</span>
        </p>
      )}
      <ul className="mt-3 space-y-3">
        {stub.notes.map((n) => (
          <li key={n.before} className="text-sm">
            {n.after === 'Written' ? (
              <p><span className="font-mono-ui text-accent">{n.before}</span> written</p>
            ) : n.before === '—' ? (
              <p>Added <span className="font-mono-ui text-accent">{n.after}</span></p>
            ) : (
              <>
                <p className="text-muted-foreground line-through decoration-primary/70">{n.before}</p>
                <p>{n.after}</p>
              </>
            )}
            <p className="text-xs text-muted-foreground">{n.why}</p>
          </li>
        ))}
      </ul>
      <Button className="mt-4 w-full" variant="secondary" onClick={() => onApply(stub.lyrics)}>
        <Check /> Apply to lyrics
      </Button>
    </div>
  )
}
