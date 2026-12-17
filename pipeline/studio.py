#!/usr/bin/env python3
"""
D minor Studio v3: idea in, finished song, video, speech or lyrics out.

Modes
  song    your track (e.g. a Suno MP3) -> music video cut to the beat
  create  Sound Designer settings (+ optional lyrics) -> a NEW full song with vocals -> music video
  speech  your script or an AI-written one -> AI voice + music bed + scenes + captions
  short   ~30-second hook video for TikTok/Reels
  pen     AI lyric writer: fix | finish | hook | flow | rhymes (rhymes is free)

Every media mode takes --preview: a fast, cheap 20-40 s sample (3 keyframes, low res,
Lite motion) so people hear and see it before paying for the full render.

What's new in v3
  * Sound Designer: genre blends (up to 3), BPM, key, time signature, energy, mood,
    instruments, vocals, language, era, free text -> one precise music prompt
  * create mode: real songs with sung vocals through a swappable song model
  * Pen: lyric fixing, finishing, hook rewrites, flow matching, free rhyme finder
  * Preview mode for every feature
  * Lite (keyframe + camera move) vs AI Motion, watermark for free videos
  * Chorus-aware direction: the biggest visuals land on the hook
  * Smarter captions: lines break on pauses, not every 4 words
  * Parallel shots with a rate-limit-friendly pool, retries, resumable --work cache
  * Machine-readable progress lines ("1/5 ...") the server turns into live stages

Setup
  pip install openai replicate librosa numpy requests
  export OPENAI_API_KEY=...  REPLICATE_API_TOKEN=...
  ffmpeg 4.4+ (with libass and drawtext) on PATH

Examples
  python studio.py song   --idea "knight vs dragon, comeback" --audio divine_warrior.mp3
  python studio.py create --idea "rising from the ashes" --genres "Southern Rock,Trap" --bpm 92 \
                          --key "D minor" --vocals male --lyrics lyrics.txt --preview
  python studio.py speech --idea "never giving up" --script speech.txt --format wide
  python studio.py short  --idea "Live tonight 8 PM Central"
  python studio.py pen finish --lyrics lyrics.txt --genres Rock --mood Dark
  python studio.py pen rhymes --word fire

IMPORTANT before charging money: check the license of every model you swap in.
Meta's MusicGen weights are non-commercial (CC-BY-NC). Use a commercially licensed
music/song model for paid customers.
"""
import argparse, base64, json, os, re, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

LLM = os.getenv("STUDIO_LLM", "gpt-4.1")
TTS = os.getenv("STUDIO_TTS", "gpt-4o-mini-tts")
STT = os.getenv("STUDIO_STT", "whisper-1")
IMAGE = os.getenv("STUDIO_IMAGE", "gpt-image-1")
MUSIC = os.getenv("STUDIO_MUSIC", "meta/musicgen")          # instrumental beds (check license)
SONG = os.getenv("STUDIO_SONG", "minimax/music-1.5")        # full songs with vocals (verify inputs)
VIDEO = os.getenv("STUDIO_VIDEO", "minimax/video-01")
LITE = os.getenv("STUDIO_LITE", "1") == "1"
WATERMARK = os.getenv("STUDIO_WATERMARK")
WORKERS = int(os.getenv("STUDIO_WORKERS", "4"))
FORMATS = {
    "vertical": {"size": (1080, 1920), "image": "1024x1536", "preview": (540, 960)},
    "wide": {"size": (1920, 1080), "image": "1536x1024", "preview": (960, 540)},
}
PREVIEW_SECONDS = {"song": 30, "create": 30, "speech": 30, "short": 20}

_client = None


def client():
    global _client
    if _client is None:
        from openai import OpenAI
        _client = OpenAI()
    return _client


# ---------- helpers ----------
def progress(step, msg):
    print(f"{step} {msg}", flush=True)   # app.py reads these for the live stages


def sh(*args):
    r = subprocess.run([str(a) for a in args], capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError(f"{args[0]} failed: {r.stderr[-800:]}")


def retry(fn, *args, tries=3, **kw):
    for i in range(tries):
        try:
            return fn(*args, **kw)
        except Exception as e:
            if i == tries - 1:
                raise
            wait = 5 * (i + 1) * (3 if "rate" in str(e).lower() else 1)
            print(f"  retry {i + 1} in {wait}s: {e}", file=sys.stderr)
            time.sleep(wait)


def done(path):
    p = Path(path)
    return p.exists() and p.stat().st_size > 0


def duration(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                        "-of", "csv=p=0", str(path)], capture_output=True, text=True, check=True)
    return float(r.stdout.strip())


def save(output, path):
    import requests
    if isinstance(output, list):
        output = output[0]
    if isinstance(output, str):                      # some models return a URL
        Path(path).write_bytes(requests.get(output, timeout=300).content)
    else:
        Path(path).write_bytes(output.read())
    return Path(path)


def llm_json(prompt, temperature=0.9):
    r = client().chat.completions.create(
        model=LLM, response_format={"type": "json_object"}, temperature=temperature,
        messages=[{"role": "user", "content": prompt}])
    return json.loads(r.choices[0].message.content)


def cache_json(path, make):
    p = Path(path)
    if done(p):
        return json.loads(p.read_text())
    data = make()
    p.write_text(json.dumps(data, indent=2))
    return data


# ---------- Sound Designer ----------
def sound_prompt(a, instrumental=False):
    """Turns every Sound Designer setting into one precise music prompt."""
    parts = []
    genres = [g.strip() for g in (a.genres or "").split(",") if g.strip()][:3]
    if genres:
        parts.append(" x ".join(genres) + (" fusion" if len(genres) > 1 else ""))
    if a.mood:
        parts.append(f"{a.mood.lower()} mood")
    if a.energy is not None:
        parts.append(["very chill", "laid-back", "driving", "intense", "explosive"][min(4, a.energy // 21)] + " energy")
    if a.bpm:
        parts.append(f"{a.bpm} BPM")
    if a.key:
        parts.append(f"in {a.key}")
    if a.time_sig and a.time_sig != "4/4":
        parts.append(f"{a.time_sig} time")
    if a.instruments:
        parts.append("featuring " + ", ".join(i.strip() for i in a.instruments.split(",")))
    if a.era:
        parts.append(f"{a.era} production")
    if not instrumental and a.vocals and a.vocals != "none":
        parts.append(f"{a.vocals} vocals" + (f" sung in {a.language}" if a.language and a.language != "English" else ""))
    if a.describe:
        parts.append(a.describe)
    return ", ".join(parts) or "cinematic modern track"


# ---------- Pen: AI lyric writer ----------
PEN_RULES = ("Keep the writer's voice, story and best lines. Never pad with cliches "
             "(no 'fire/desire', 'heart/apart', 'rise up' unless they used it). Keep section tags like [Chorus].")


def pen(action, lyrics="", genre="", mood="", word="", flow_ref=""):
    style = f"Genre: {genre or 'any'}. Mood: {mood or 'any'}."
    if action == "rhymes":                     # free: Datamuse, no AI cost
        import requests
        rows = requests.get("https://api.datamuse.com/words",
                            params={"rel_rhy": word, "max": 30}, timeout=20).json()
        near = requests.get("https://api.datamuse.com/words",
                            params={"rel_nry": word, "max": 20}, timeout=20).json()
        return {"word": word, "perfect": [r["word"] for r in rows], "near": [r["word"] for r in near]}
    if action == "fix":
        return llm_json(f"""You are a hit songwriter and editor. {style} {PEN_RULES}
Fix weak rhymes, clumsy grammar, uneven meter and vague images in these lyrics. Change as little as needed.
Return JSON {{"lyrics": full fixed lyrics, "changes": [{{"before": line, "after": line, "why": short reason}}]}}
LYRICS:
{lyrics}""", 0.6)
    if action == "finish":
        return llm_json(f"""You are a hit songwriter. {style} {PEN_RULES}
Finish this song: write every empty or missing section ([Verse 2], [Bridge], final [Chorus], etc.)
so it has a full arc, matching the existing rhyme scheme and syllable counts.
Return JSON {{"lyrics": the complete song, "added": [section names you wrote]}}
LYRICS:
{lyrics}""")
    if action == "hook":
        return llm_json(f"""You are the best topline writer alive. {style} {PEN_RULES}
Write 3 alternative choruses for this song, each more singable and memorable than the original,
with a short repeatable title phrase. Return JSON {{"choruses": [{{"title_phrase": ..., "lyrics": ...}}]}}
LYRICS:
{lyrics}""")
    if action == "flow":
        def syl(line):
            return sum(max(1, len(re.findall(r"[aeiouy]+", w.lower()))) for w in re.findall(r"[A-Za-z']+", line))
        target = [syl(l) for l in (flow_ref or lyrics).splitlines() if l.strip() and not l.startswith("[")]
        out = llm_json(f"""You are a songwriter. {style} {PEN_RULES}
Rewrite these lyrics so each line matches this syllable pattern as closely as possible: {target}.
Keep stresses landing on strong beats. Return JSON {{"lyrics": rewritten lyrics}}
LYRICS:
{lyrics}""", 0.6)
        out["syllables_before"] = [syl(l) for l in lyrics.splitlines() if l.strip() and not l.startswith("[")]
        out["syllables_after"] = [syl(l) for l in out["lyrics"].splitlines() if l.strip() and not l.startswith("[")]
        out["target"] = target
        return out
    raise ValueError("pen action must be fix, finish, hook, flow or rhymes")


# ---------- words ----------
def write_script(idea, mode):
    length = "about 75 words with a scroll-stopping first line" if mode == "short" else "a complete, moving speech"
    return llm_json(f"""Write {length} about: {idea}.
Return JSON {{"script": paragraphs separated by newlines,
"music_prompt": one line for an instrumental bed (genre, mood, tempo, instruments)}}""")


def write_lyrics(idea, a):
    return llm_json(f"""You are a hit songwriter. Write a complete song about: {idea}.
Style: {sound_prompt(a)}. {PEN_RULES}
Use tags [Verse 1] [Chorus] [Verse 2] [Bridge] [Chorus]. Return JSON {{"title": ..., "lyrics": ...}}""")["lyrics"]


# ---------- audio ----------
def speak(text, voice, out, work):
    if done(out):
        return
    chunks, buf = [], ""
    for para in text.split("\n"):
        if buf and len(buf) + len(para) > 3500:
            chunks.append(buf)
            buf = ""
        buf += para + "\n"
    if buf.strip():
        chunks.append(buf)

    def one(i, chunk):
        p = work / f"voice_{i}.mp3"
        if done(p):
            return p
        with client().audio.speech.with_streaming_response.create(
            model=TTS, voice=voice, input=chunk,
            instructions="Warm, confident, unhurried. Build intensity toward the big moments. A live speaker who means every word.",
        ) as r:
            r.stream_to_file(p)
        return p

    with ThreadPoolExecutor(max_workers=WORKERS) as ex:
        parts = list(ex.map(lambda x: retry(one, *x), enumerate(chunks)))
    lst = work / "voice.txt"
    lst.write_text("".join(f"file '{p.resolve()}'\n" for p in parts))
    sh("ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", out)


def compose_bed(prompt, out, seconds=30):
    import replicate
    if not done(out):
        save(replicate.run(MUSIC, input={
            "prompt": prompt, "duration": seconds,
            "model_version": "stereo-melody-large", "output_format": "mp3"}), out)
    return out


def compose_song(prompt, lyrics, out):
    """Full song with sung vocals. Input names differ per model: check the model page."""
    import replicate
    if not done(out):
        save(replicate.run(SONG, input={"prompt": prompt, "lyrics": lyrics}), out)
    return out


def trim(audio, seconds, out, start=None):
    """Preview clip. Starts on the loudest stretch (usually the chorus) unless told otherwise."""
    if done(out):
        return out
    if start is None:
        start = loudest_window(audio, seconds)
    sh("ffmpeg", "-y", "-ss", f"{start:.2f}", "-i", audio, "-t", str(seconds),
       "-af", f"afade=t=in:d=0.5,afade=t=out:st={seconds - 1.5}:d=1.5", out)
    return out


def loudest_window(audio, seconds):
    import librosa, numpy as np
    y, sr = librosa.load(str(audio), sr=11025, mono=True)
    if len(y) / sr <= seconds:
        return 0.0
    rms = librosa.feature.rms(y=y, hop_length=512)[0]
    win = int(seconds * sr / 512)
    smooth = np.convolve(rms, np.ones(win), "valid")
    return float(np.argmax(smooth) * 512 / sr)


def mix(voice, bed, out):
    if not done(out):
        sh("ffmpeg", "-y", "-i", voice, "-stream_loop", "-1", "-i", bed, "-filter_complex",
           "[1:a]volume=0.12[b];[0:a][b]amix=inputs=2:duration=first:normalize=0[a]",
           "-map", "[a]", "-c:a", "libmp3lame", "-q:a", "2", out)


def transcribe(audio, work):
    parts_dir = work / "stt"
    parts_dir.mkdir(exist_ok=True)
    sh("ffmpeg", "-y", "-i", audio, "-ac", "1", "-ar", "16000", "-b:a", "48k",
       "-f", "segment", "-segment_time", "600", parts_dir / "part_%03d.mp3")

    def one(part):
        with open(part, "rb") as f:
            return client().audio.transcriptions.create(
                model=STT, file=f, response_format="verbose_json", timestamp_granularities=["word"])

    words, offset = [], 0.0
    for part in sorted(parts_dir.glob("part_*.mp3")):
        r = retry(one, part)
        for w in (r.words or []):
            words.append([w.word.strip(), w.start + offset, w.end + offset])
        offset += duration(part)
    return words


# ---------- timing ----------
def song_cuts(audio):
    import librosa, numpy as np
    y, sr = librosa.load(str(audio), sr=22050, mono=True)
    dur = len(y) / sr
    _, beats = librosa.beat.beat_track(y=y, sr=sr)
    times = librosa.frames_to_time(beats, sr=sr)
    rms = librosa.feature.rms(y=y)[0]
    energy = rms[np.minimum(beats, len(rms) - 1)] if len(beats) else np.array([])
    loud = float(np.median(energy)) if len(energy) else 0.0
    cuts, i = [0.0], 0
    while i < len(times):
        i += 4 if energy[i] > loud else 8           # cut faster when it hits
        if i < len(times) and times[i] - cuts[-1] >= 1.5:
            cuts.append(float(times[i]))
    if len(cuts) > 1 and dur - cuts[-1] < 1.5:
        cuts.pop()
    cuts.append(dur)
    if len(cuts) < 4:
        n = max(1, int(dur // 6))
        cuts = [dur * k / n for k in range(n + 1)]
    peaks = [bool(energy[min(len(energy) - 1, int(np.searchsorted(times, c)))] > loud * 1.25)
             if len(energy) else False for c in cuts[:-1]]
    return cuts, peaks


def even_cuts(audio, seconds_per_shot):
    dur = duration(audio)
    n = max(1, round(dur / seconds_per_shot))
    return [dur * k / n for k in range(n + 1)], [False] * n


# ---------- direction ----------
def plan(idea, mode, heard, hot):
    n = len(heard)
    beats = "\n".join(f"{i + 1}.{' [PEAK]' if hot[i] else ''} [{t[:400]}]" for i, t in enumerate(heard))
    draft = llm_json(f"""You are an award-winning music-video director. Mode: {mode}. Idea: {idea}.
The piece has {n} shots. What is heard during each shot (empty = instrumental, PEAK = loudest moments / chorus):
{beats}
Return JSON:
 "title": short title,
 "bible": one paragraph fixing the main character's exact face, hair, wardrobe, plus palette, lighting and lens,
 "shots": exactly {n} objects {{"image": a concrete keyframe description, "motion": camera and subject movement}},
 each shot visualizing what is heard in it; the most spectacular images go on PEAK shots; one story, clear arc, climax.""")
    better = llm_json(f"""You are a ruthless creative director. Improve this plan: every shot specific, visual and filmable,
no cliches or repeats, character consistent with the bible, varied shot sizes, PEAK shots the most striking,
exactly {n} shots, same JSON keys. Return the improved JSON only.
{json.dumps(draft)}""", 0.7)
    return better if len(better.get("shots", [])) == n else draft


# ---------- visuals ----------
def keyframe(prompt, size, out, quality="high"):
    if not done(out):
        r = client().images.generate(model=IMAGE, prompt=prompt, size=size, quality=quality)
        Path(out).write_bytes(base64.b64decode(r.data[0].b64_json))
    return out


def kenburns(image, size, out, i=0, seconds=6, fps=30):
    """Lite motion: one keyframe -> smooth 6 s camera move, no extra AI cost."""
    if done(out):
        return out
    w, h = size
    frames = seconds * fps
    zoom = "min(zoom+0.0012,1.2)" if i % 2 == 0 else "if(eq(on,1),1.2,max(zoom-0.0012,1.0))"
    sh("ffmpeg", "-y", "-loop", "1", "-i", image, "-vf",
       f"scale={w * 2}:{h * 2}:force_original_aspect_ratio=increase,crop={w * 2}:{h * 2},"
       f"zoompan=z='{zoom}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s={w}x{h}:fps={fps}",
       "-t", str(seconds), "-c:v", "libx264", "-pix_fmt", "yuv420p", out)
    return out


def animate(image, motion, out):
    import replicate
    if not done(out):
        with open(image, "rb") as f:
            save(replicate.run(VIDEO, input={"prompt": motion, "first_frame_image": f, "prompt_optimizer": True}), out)
    return out


def make_shot(i, shot, bible, fmt, work, lite, preview):
    q = "low" if preview else "high"
    img = retry(keyframe, f"{bible}\nShot: {shot['image']}\nCinematic film still, shallow depth of field, no text.",
                FORMATS[fmt]["image"], work / f"key_{i}.png", q)
    size = FORMATS[fmt]["preview" if preview else "size"]
    if lite or (preview and i > 0):     # Screening Room preview: only the hero shot gets AI motion
        return retry(kenburns, img, size, work / f"clip_{i}.mp4", i)
    return retry(animate, img, f"{shot['motion']}. {shot['image']}", work / f"clip_{i}.mp4")


def thumbnail(title, bible, fmt, out):
    if not done(out):
        r = client().images.generate(model=IMAGE, size=FORMATS[fmt]["image"], prompt=(
            f"{bible}\nA bold, high-contrast video thumbnail with large, perfectly spelled title text: \"{title}\". "
            "Dramatic lighting, one clear focal point, readable on a phone."))
        Path(out).write_bytes(base64.b64decode(r.data[0].b64_json))


# ---------- captions + edit ----------
def captions(words, path, max_words=6, gap=0.45):
    """Lines break on natural pauses (or at 6 words), so captions read like lyrics."""
    def ts(t):
        return f"{int(t // 3600):02}:{int(t % 3600 // 60):02}:{t % 60:06.3f}".replace(".", ",")
    lines, cur = [], []
    for w in words:
        if cur and (len(cur) >= max_words or w[1] - cur[-1][2] > gap):
            lines.append(cur)
            cur = []
        cur.append(w)
    if cur:
        lines.append(cur)
    Path(path).write_text("\n".join(
        f"{k + 1}\n{ts(l[0][1])} --> {ts(l[-1][2])}\n{' '.join(x[0] for x in l).upper()}\n"
        for k, l in enumerate(lines)))


def edit(clips, cuts, shot_of, audio, fmt, srt, out, work, preview):
    w, h = FORMATS[fmt]["preview" if preview else "size"]
    lengths = [duration(c) for c in clips]
    segs, shot_start = [], {}
    for j in range(len(cuts) - 1):
        k = shot_of[j]
        shot_start.setdefault(k, cuts[j])
        offset = (cuts[j] - shot_start[k]) % lengths[k]
        seg = work / f"seg_{j}.mp4"
        sh("ffmpeg", "-y", "-stream_loop", "-1", "-i", clips[k], "-ss", f"{offset:.3f}",
           "-t", f"{cuts[j + 1] - cuts[j]:.3f}",
           "-vf", f"scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h},fps=30,format=yuv420p",
           "-an", "-c:v", "libx264", "-preset", "veryfast" if preview else "fast", "-crf", "16", seg)
        segs.append(seg)
    lst = work / "segs.txt"
    lst.write_text("".join(f"file '{s.resolve()}'\n" for s in segs))
    picture = work / "picture.mp4"
    sh("ffmpeg", "-y", "-f", "concat", "-safe", "0", "-i", lst, "-c", "copy", picture)

    cmd = ["ffmpeg", "-y", "-i", picture, "-i", audio, "-map", "0:v", "-map", "1:a"]
    vf = []
    if srt:
        vf.append(f"subtitles={srt}:force_style='Alignment=2,MarginV=40,Fontsize=14,Bold=1,Outline=3,Shadow=0'")
    mark = WATERMARK or ("PREVIEW" if preview else None)
    if mark:
        vf.append(f"drawtext=text='{mark}':x=w-tw-30:y=30:fontsize=h/30:fontcolor=white@0.6")
    if vf:
        cmd += ["-vf", ",".join(vf), "-c:v", "libx264", "-preset", "veryfast" if preview else "slow", "-crf", "18"]
    else:
        cmd += ["-c:v", "copy"]
    cmd += ["-af", "loudnorm=I=-14:TP=-1:LRA=11", "-c:a", "aac", "-b:a", "192k",
            "-shortest", "-movflags", "+faststart", out]
    sh(*cmd)


# ---------- pipeline ----------
def render(a):
    work = Path(a.work)
    work.mkdir(parents=True, exist_ok=True)
    preview = a.preview

    # 1. Audio
    if a.mode == "song":
        audio = Path(a.audio)
    elif a.mode == "create":
        lyrics = Path(a.lyrics).read_text() if a.lyrics else ""
        if a.vocals != "none" and not lyrics:
            lyrics = cache_json(work / "lyrics.json", lambda: {"l": write_lyrics(a.idea, a)})["l"]
        prompt = sound_prompt(a)
        audio = work / "song.mp3"
        if a.vocals == "none":
            compose_bed(prompt, audio, 30 if preview else min(190, a.seconds))
        else:
            compose_song(prompt, lyrics, audio)
    else:
        s = cache_json(work / "script.json", lambda: write_script(a.idea, a.mode))
        if a.script:
            s["script"] = Path(a.script).read_text()
        if preview:                                  # rehearse the opening only
            s["script"] = " ".join(s["script"].split()[:75])
        voice = work / "voice.mp3"
        speak(s["script"], a.voice, voice, work)
        bed_prompt = sound_prompt(a, instrumental=True) if a.genres else s["music_prompt"]
        bed = compose_bed(bed_prompt, work / "bed.mp3")
        audio = work / "mix.mp3"
        mix(voice, bed, audio)
    if preview and a.mode in ("song", "create"):
        audio = trim(audio, PREVIEW_SECONDS[a.mode], work / "preview.mp3")
    progress("1/5", "audio ready")

    # 2. Listen
    words = cache_json(work / "words.json", lambda: transcribe(audio, work))
    if a.mode in ("song", "create"):
        cuts, peaks = song_cuts(audio)
    else:
        cuts, peaks = even_cuts(audio, 4 if a.mode == "short" else 8)
    n_seg = len(cuts) - 1
    n_shots = min(n_seg, 3 if preview else a.max_shots)
    shot_of = [j * n_shots // n_seg for j in range(n_seg)]
    heard, hot = [""] * n_shots, [False] * n_shots
    for j in range(n_seg):
        hot[shot_of[j]] |= peaks[j]
    for w, start, _ in words:
        for j in range(n_seg):
            if cuts[j] <= start < cuts[j + 1]:
                heard[shot_of[j]] += w + " "
                break
    progress("2/5", f"heard {len(words)} words, {n_seg} cuts, {n_shots} shots")

    # 3. Direct
    p = cache_json(work / "plan.json", lambda: plan(a.idea, a.mode, heard, hot))
    progress("3/5", f"directing: {p['title']}")

    # 4. Shoot
    with ThreadPoolExecutor(max_workers=WORKERS) as ex:
        clips = list(ex.map(lambda s: make_shot(s[0], s[1], p["bible"], a.format, work, a.lite, preview),
                            enumerate(p["shots"])))
    progress("4/5", "shots ready")

    # 5. Cut, caption, master, thumbnail
    srt = None
    if words and not a.no_captions:
        srt = work / "captions.srt"
        captions(words, srt)
    edit(clips, cuts, shot_of, audio, a.format, srt, a.out, work, preview)
    thumb = Path(a.out).with_suffix(".thumb.png")
    if not preview:
        thumbnail(p["title"], p["bible"], a.format, thumb)
    progress("5/5", f"done: {a.out}")
    print(json.dumps({"out": str(a.out), "title": p["title"], "preview": preview,
                      "thumbnail": None if preview else str(thumb)}))


def main():
    ap = argparse.ArgumentParser(description="D minor Studio: idea in, finished piece out.")
    ap.add_argument("mode", choices=["song", "create", "speech", "short", "pen"])
    ap.add_argument("action", nargs="?", help="pen: fix | finish | hook | flow | rhymes")
    ap.add_argument("--idea", default="")
    ap.add_argument("--audio", help="song mode: your finished track")
    ap.add_argument("--script", help="speech mode: text file to read")
    ap.add_argument("--lyrics", help="create/pen: lyrics text file")
    ap.add_argument("--word", help="pen rhymes: the word to rhyme")
    ap.add_argument("--flow-ref", help="pen flow: file whose syllable pattern to match")
    ap.add_argument("--voice", default="onyx")
    ap.add_argument("--format", choices=list(FORMATS), default="vertical")
    ap.add_argument("--max-shots", type=int, default=24)
    ap.add_argument("--seconds", type=int, default=150, help="create, instrumental: length")
    ap.add_argument("--preview", action="store_true", help="fast cheap sample before the full render")
    ap.add_argument("--lite", type=int, default=int(LITE), help="1 = keyframe + camera move, 0 = AI motion")
    ap.add_argument("--no-captions", action="store_true")
    # Sound Designer
    ap.add_argument("--genres", help="up to 3, comma separated: 'Southern Rock,Trap,Orchestral'")
    ap.add_argument("--bpm", type=int)
    ap.add_argument("--key", default="D minor")
    ap.add_argument("--time-sig", default="4/4")
    ap.add_argument("--energy", type=int, help="0 chill .. 100 explosive")
    ap.add_argument("--mood")
    ap.add_argument("--instruments")
    ap.add_argument("--vocals", default="male", help="none | male | female | duet | choir | rap | auto-tuned")
    ap.add_argument("--language", default="English")
    ap.add_argument("--era")
    ap.add_argument("--describe", help="anything else: 'sad cowboy synthwave at 3am in the rain'")
    ap.add_argument("--work", default="studio_work", help="rerun with the same folder to resume")
    ap.add_argument("--out", default="out.mp4")
    a = ap.parse_args()
    a.lite = bool(a.lite)

    if a.mode == "pen":
        lyrics = Path(a.lyrics).read_text() if a.lyrics else ""
        ref = Path(a.flow_ref).read_text() if a.flow_ref else ""
        if a.action == "rhymes" and not a.word:
            ap.error("pen rhymes needs --word")
        if a.action != "rhymes" and not lyrics:
            ap.error("pen needs --lyrics")
        print(json.dumps(pen(a.action, lyrics, a.genres or "", a.mood or "", a.word or "", ref), indent=2))
        return
    if a.mode == "song" and not a.audio:
        ap.error("song mode needs --audio")
    if a.mode != "song" and not a.idea and not (a.lyrics or a.script):
        ap.error("give --idea (or --lyrics / --script)")
    render(a)


if __name__ == "__main__":
    main()
