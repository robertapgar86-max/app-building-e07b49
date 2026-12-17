/**
 * Core studio logic shared by every screen. Ported from the original
 * `studio.py` pipeline so the UI builds exactly the prompts the render
 * backend expects.
 */

export type Mode = 'song' | 'create' | 'speech' | 'short'
export type PenAction = 'fix' | 'finish' | 'hook' | 'flow' | 'rhymes'
export type Format = 'vertical' | 'wide'

export interface SoundSettings {
  genres: string[]
  bpm: number
  key: string
  timeSig: string
  energy: number
  mood: string
  instruments: string
  vocals: string
  language: string
  era: string
  describe: string
}

export const DEFAULT_SOUND: SoundSettings = {
  genres: ['Southern Rock', 'Trap'],
  bpm: 92,
  key: 'D minor',
  timeSig: '4/4',
  energy: 68,
  mood: 'Defiant',
  instruments: 'slide guitar, 808s, strings',
  vocals: 'male',
  language: 'English',
  era: '',
  describe: '',
}

export const MODES: {
  id: Mode
  name: string
  tagline: string
  input: string
}[] = [
  {
    id: 'song',
    name: 'Song → Video',
    tagline: 'Upload your finished track. Get a music video cut to the beat.',
    input: 'Your MP3 (e.g. from Suno)',
  },
  {
    id: 'create',
    name: 'Create',
    tagline: 'Design a sound, add lyrics, get a brand-new song with vocals.',
    input: 'Sound Designer + lyrics',
  },
  {
    id: 'speech',
    name: 'Speech',
    tagline: 'Your script or ours, read by an AI voice over a music bed.',
    input: 'A script or an idea',
  },
  {
    id: 'short',
    name: 'Short',
    tagline: 'A 30-second hook video for TikTok and Reels.',
    input: 'One line',
  },
]

export const GENRES = [
  'Southern Rock',
  'Trap',
  'Orchestral',
  'Hip-Hop',
  'Synthwave',
  'Country',
  'Metal',
  'R&B',
  'Pop',
  'Drill',
  'Gospel',
  'Lo-fi',
  'EDM',
  'Afrobeats',
  'Blues',
  'Indie Folk',
  'Reggaeton',
  'Cinematic',
]
export const MOODS = [
  'Defiant',
  'Dark',
  'Euphoric',
  'Melancholy',
  'Triumphant',
  'Romantic',
  'Haunted',
  'Hopeful',
]
export const KEYS = [
  'C major',
  'A minor',
  'G major',
  'E minor',
  'D major',
  'D minor',
  'F major',
  'B♭ major',
  'G minor',
  'C minor',
  'E♭ major',
  'F♯ minor',
]
export const TIME_SIGS = ['4/4', '3/4', '6/8', '12/8', '5/4']
export const VOCALS = [
  'none',
  'male',
  'female',
  'duet',
  'choir',
  'rap',
  'auto-tuned',
]
export const LANGUAGES = [
  'English',
  'Spanish',
  'Portuguese',
  'French',
  'Korean',
  'Japanese',
]
export const ERAS = ['', '70s', '80s', '90s', '2000s', 'modern']
export const VOICES = ['onyx', 'nova', 'sage', 'ash', 'coral', 'verse']

const ENERGY_WORDS = ['very chill', 'laid-back', 'driving', 'intense', 'explosive']

export function energyWord(energy: number) {
  return ENERGY_WORDS[Math.min(4, Math.floor(energy / 21))]
}

/** Turns every Sound Designer setting into one precise music prompt. */
export function soundPrompt(s: SoundSettings, instrumental = false) {
  const parts: string[] = []
  const genres = s.genres.slice(0, 3)
  if (genres.length)
    parts.push(genres.join(' x ') + (genres.length > 1 ? ' fusion' : ''))
  if (s.mood) parts.push(`${s.mood.toLowerCase()} mood`)
  parts.push(`${energyWord(s.energy)} energy`)
  if (s.bpm) parts.push(`${s.bpm} BPM`)
  if (s.key) parts.push(`in ${s.key}`)
  if (s.timeSig && s.timeSig !== '4/4') parts.push(`${s.timeSig} time`)
  const inst = s.instruments
    .split(',')
    .map((i) => i.trim())
    .filter(Boolean)
  if (inst.length) parts.push('featuring ' + inst.join(', '))
  if (s.era) parts.push(`${s.era} production`)
  if (!instrumental && s.vocals && s.vocals !== 'none')
    parts.push(
      `${s.vocals} vocals` +
        (s.language && s.language !== 'English'
          ? ` sung in ${s.language}`
          : ''),
    )
  if (s.describe.trim()) parts.push(s.describe.trim())
  return parts.join(', ') || 'cinematic modern track'
}

/** Rough syllable count per line, same heuristic as the Pen's flow matcher. */
export function syllables(line: string) {
  const words = line.match(/[A-Za-z']+/g) ?? []
  return words.reduce(
    (n, w) => n + Math.max(1, (w.toLowerCase().match(/[aeiouy]+/g) ?? []).length),
    0,
  )
}

export function lyricLines(lyrics: string) {
  return lyrics
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('['))
}

/** Free rhyme finder (Datamuse, no AI cost). Runs straight from the browser. */
export async function findRhymes(word: string) {
  const q = encodeURIComponent(word.trim().toLowerCase())
  const [perfect, near] = await Promise.all([
    fetch(`https://api.datamuse.com/words?rel_rhy=${q}&max=30`),
    fetch(`https://api.datamuse.com/words?rel_nry=${q}&max=20`),
  ])
  if (!perfect.ok || !near.ok) throw new Error('Rhyme service unavailable')
  const p = (await perfect.json()) as { word: string }[]
  const n = (await near.json()) as { word: string }[]
  return { perfect: p.map((r) => r.word), near: n.map((r) => r.word) }
}

/** Netlify Image CDN URL for a file in /public/img. */
export function img(file: string, w: number) {
  return `/.netlify/images?url=/img/${file}&w=${w}&fm=webp`
}

export const RENDER_STAGES = [
  { step: '1/5', label: 'Audio', detail: 'Composing, voicing or trimming the track' },
  { step: '2/5', label: 'Listen', detail: 'Transcribing words, finding beats and the hook' },
  { step: '3/5', label: 'Direct', detail: 'Writing the shot list and character bible' },
  { step: '4/5', label: 'Shoot', detail: 'Generating keyframes and motion' },
  { step: '5/5', label: 'Cut', detail: 'Editing to the beat, captions, mastering' },
]
