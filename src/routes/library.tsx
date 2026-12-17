import { createFileRoute, Link } from '@tanstack/react-router'
import { Download, Play, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { PageShell } from '@/components/site-shell'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { RECENT_RENDERS } from '@/lib/fixtures'
import { img } from '@/lib/studio'

export const Route = createFileRoute('/library')({
  head: () => ({ meta: [{ title: 'Screening Room · D minor Studio' }] }),
  component: Library,
})

function Library() {
  return (
    <PageShell>
      <div className="mx-auto max-w-content px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono-ui text-xs tracking-[0.25em] text-accent uppercase">Screening Room</p>
            <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">Your renders</h1>
            <p className="mt-2 text-sm text-muted-foreground">Previews and full renders, ready to watch, download and post.</p>
          </div>
          <Button asChild>
            <Link to="/studio"><Plus /> New render</Link>
          </Button>
        </div>

        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {RECENT_RENDERS.map((r, i) => (
            <li key={r.title} className="rise group" style={{ animationDelay: `${i * 70}ms` }}>
              <div className="relative aspect-[9/16] overflow-hidden rounded-xl border border-border">
                <img
                  src={img(r.file, 480)}
                  alt={`Still from ${r.title}`}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105 motion-reduce:transition-none"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent" />
                <Badge
                  variant={r.status === 'Preview' ? 'secondary' : 'default'}
                  className="absolute top-3 left-3"
                >
                  {r.status}
                </Badge>
                <span className="absolute top-3 right-3 font-mono-ui text-xs text-white/80">{r.length}</span>
                <button
                  onClick={() => toast('Playback opens once renders are stored.', { description: r.title })}
                  aria-label={`Play ${r.title}`}
                  className="absolute inset-0 m-auto flex size-14 items-center justify-center rounded-full bg-primary/90 text-primary-foreground opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                >
                  <Play className="size-6 translate-x-0.5" />
                </button>
                <div className="absolute right-0 bottom-0 left-0 p-4">
                  <p className="font-mono-ui text-[11px] text-white/70 uppercase">{r.mode}</p>
                  <h2 className="font-display text-xl font-bold text-white">{r.title}</h2>
                  <p className="text-xs text-white/70">{r.meta}</p>
                </div>
              </div>
              <div className="mt-3 flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => toast('Downloads open with full renders.')}
                >
                  <Download /> MP4
                </Button>
                {r.status === 'Preview' && (
                  <Button size="sm" className="flex-1" asChild>
                    <Link to="/studio">Full render</Link>
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </PageShell>
  )
}
