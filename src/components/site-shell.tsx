import { Link } from '@tanstack/react-router'
import { Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'

const NAV = [
  { to: '/studio', label: 'Studio' },
  { to: '/pen', label: 'Pen' },
  { to: '/library', label: 'Screening Room' },
] as const

export function Logo() {
  return (
    <Link to="/" className="group flex items-center gap-2.5">
      <span className="flex h-7 items-end gap-[3px]" aria-hidden>
        {[0.5, 1, 0.7, 0.35].map((h, i) => (
          <span
            key={i}
            className="eq-bar w-[3px] rounded-full bg-primary"
            style={{ height: `${h * 100}%`, animationDelay: `${i * 0.18}s` }}
          />
        ))}
      </span>
      <span className="font-display text-lg font-extrabold tracking-tight">
        D minor <span className="font-normal text-muted-foreground">Studio</span>
      </span>
    </Link>
  )
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-content items-center justify-between px-4 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              className="rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
              activeProps={{ className: 'text-foreground' }}
            >
              {n.label}
            </Link>
          ))}
          <Button asChild size="sm" className="ml-3">
            <Link to="/studio">Start a preview</Link>
          </Button>
        </nav>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu">
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-72 p-6">
            <SheetTitle className="font-display">D minor Studio</SheetTitle>
            <SheetDescription>Idea in, finished piece out.</SheetDescription>
            <nav className="mt-6 flex flex-col gap-1" aria-label="Mobile">
              {NAV.map((n) => (
                <Link key={n.to} to={n.to} className="rounded-md px-3 py-2 hover:bg-secondary">
                  {n.label}
                </Link>
              ))}
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border/60">
      <div className="mx-auto flex max-w-content flex-col gap-4 px-4 py-10 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Logo />
        <p className="font-mono-ui text-xs">
          Every render starts as a free 20–40 s preview.
        </p>
      </div>
    </footer>
  )
}

export function PageShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col">
      <div className="grain" aria-hidden />
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  )
}
