/**
 * Stubbed data for the product surface. Everything the render backend and
 * the AI lyric writer will return later lives here, so swapping in real
 * API calls only touches this module and its call sites.
 */
import type { Mode, PenAction } from './studio'

export interface Shot {
  image: string
  motion: string
  peak: boolean
  start: number
  end: number
  file: string
}

export interface RenderResult {
  title: string
  mode: Mode
  preview: boolean
  duration: number
  bible: string
  shots: Shot[]
  captions: { t: number; text: string }[]
}

export const SAMPLE_LYRICS = `[Verse 1]
Woke up in the ashes with the smoke still in my lungs
Every bell in this old town was ringing for someone
They said the fire took the best of me, I let them talk
Now I'm walking out the wreckage and I'm learning how to walk

[Chorus]
I came back from the fire
Iron in my blood
Every scar a reason
Every fall was not enough

[Verse 2]

[Bridge]
`

export const STUB_RENDER: RenderResult = {
  title: 'Back From the Fire',
  mode: 'create',
  preview: true,
  duration: 30,
  bible:
    'A weathered knight in his late thirties: soot-streaked face, short dark hair, a scar through the left eyebrow, dented black plate armor over a red tabard. Palette of oxblood, ember orange and ink black. Low-key light from fire sources, anamorphic 40mm, heavy haze and drifting embers.',
  shots: [
    {
      image: 'Close-up: the knight kneels in ash, eyes closed, breath visible.',
      motion: 'Slow push-in; embers drift upward across the frame.',
      peak: false,
      start: 0,
      end: 9.4,
      file: 'shot-1.jpg',
    },
    {
      image:
        'Wide: a colossal dragon rises behind a burning ridge, the knight tiny on the cliff edge.',
      motion: 'Crane down from the dragon to the knight; wings unfurl.',
      peak: false,
      start: 9.4,
      end: 18.1,
      file: 'shot-2.jpg',
    },
    {
      image:
        'Low angle: the knight lifts a glowing sword as fire explodes behind him.',
      motion: 'Whip tilt up on the downbeat; flames burst out of frame.',
      peak: true,
      start: 18.1,
      end: 30,
      file: 'shot-3.jpg',
    },
  ],
  captions: [
    { t: 0.8, text: 'WOKE UP IN THE ASHES' },
    { t: 3.2, text: 'WITH THE SMOKE STILL IN MY LUNGS' },
    { t: 9.6, text: 'THEY SAID THE FIRE TOOK THE BEST OF ME' },
    { t: 18.2, text: 'I CAME BACK FROM THE FIRE' },
    { t: 22.0, text: 'IRON IN MY BLOOD' },
    { t: 25.4, text: 'EVERY SCAR A REASON' },
  ],
}

export const RECENT_RENDERS = [
  {
    title: 'Back From the Fire',
    mode: 'Create',
    meta: 'Southern Rock × Trap · 92 BPM · D minor',
    length: '3:12',
    file: 'shot-3.jpg',
    status: 'Full render',
  },
  {
    title: 'Divine Warrior',
    mode: 'Song → Video',
    meta: '24 shots · cut on the beat',
    length: '2:48',
    file: 'shot-2.jpg',
    status: 'Full render',
  },
  {
    title: 'Never Giving Up',
    mode: 'Speech',
    meta: 'Voice: onyx · cinematic bed',
    length: '0:30',
    file: 'shot-4.jpg',
    status: 'Preview',
  },
  {
    title: 'Ashes, Kneeling',
    mode: 'Short',
    meta: 'Hook video · vertical',
    length: '0:20',
    file: 'shot-1.jpg',
    status: 'Preview',
  },
]

type PenStub =
  | { kind: 'lyrics'; lyrics: string; notes: { before: string; after: string; why: string }[] }
  | { kind: 'hooks'; choruses: { title: string; lyrics: string }[] }

export const PEN_STUBS: Record<Exclude<PenAction, 'rhymes'>, PenStub> = {
  fix: {
    kind: 'lyrics',
    lyrics: SAMPLE_LYRICS.replace(
      'Every bell in this old town was ringing for someone',
      'Every bell in this old town was ringing like a drum',
    ).replace(
      "Now I'm walking out the wreckage and I'm learning how to walk",
      "Now I'm walking from the wreckage, and the wreckage learned to talk",
    ),
    notes: [
      {
        before: 'Every bell in this old town was ringing for someone',
        after: 'Every bell in this old town was ringing like a drum',
        why: 'Tighter rhyme with "lungs" and a sharper image.',
      },
      {
        before: "Now I'm walking out the wreckage and I'm learning how to walk",
        after: "Now I'm walking from the wreckage, and the wreckage learned to talk",
        why: 'Fixes the repeated "walk" and turns the line back on the doubters.',
      },
    ],
  },
  finish: {
    kind: 'lyrics',
    lyrics: SAMPLE_LYRICS.replace(
      '[Verse 2]\n',
      `[Verse 2]
Found my father's sword still buried where the river bends
Rust along the edges but the steel was never bent
Every name they called me I wrote down inside my hand
Now I'm reading them like scripture as I'm learning how to stand
`,
    ).replace(
      '[Bridge]\n',
      `[Bridge]
Let it burn, let it burn
Every bridge I couldn't cross
Let it burn, let it burn
I was never what I lost

[Chorus]
I came back from the fire
Iron in my blood
Every scar a reason
Every fall was not enough
`,
    ),
    notes: [
      { before: '[Verse 2]', after: 'Written', why: 'Matches Verse 1 rhyme scheme (AABB) and 13–14 syllables.' },
      { before: '[Bridge]', after: 'Written', why: 'Drops to a chant before the final chorus lift.' },
      { before: '—', after: 'Final [Chorus]', why: 'Added so the song closes on the hook.' },
    ],
  },
  hook: {
    kind: 'hooks',
    choruses: [
      {
        title: 'Back from the fire',
        lyrics: "Back from the fire\nBack with the flame\nYou can burn down the city\nBut you can't burn my name",
      },
      {
        title: 'Iron in my blood',
        lyrics: "Iron in my blood\nSmoke in my lungs\nI'm the last one standing\nWhen the bell gets rung",
      },
      {
        title: 'Not enough',
        lyrics: "Fall a hundred times\nIt was not enough\nTo keep me in the ashes\nI keep getting up",
      },
    ],
  },
  flow: {
    kind: 'lyrics',
    lyrics: `[Verse 1]
Woke up in the ashes, smoke still in my lungs
Every bell in this town rang out for someone
Said the fire took my best, so let them talk
Now I walk out of the wreck and learn to walk`,
    notes: [],
  },
}

export const ACTION_LABELS: Record<PenAction, { name: string; blurb: string; cost: string }> = {
  fix: { name: 'Fix', blurb: 'Weak rhymes, clumsy grammar, uneven meter. Changes as little as needed.', cost: '1 credit' },
  finish: { name: 'Finish', blurb: 'Writes every empty section so the song has a full arc.', cost: '1 credit' },
  hook: { name: 'Hook', blurb: 'Three more singable choruses with a repeatable title phrase.', cost: '1 credit' },
  flow: { name: 'Flow', blurb: 'Rewrites lines to match a syllable pattern so stresses land on the beat.', cost: '1 credit' },
  rhymes: { name: 'Rhymes', blurb: 'Perfect and near rhymes for any word.', cost: 'Free' },
}
