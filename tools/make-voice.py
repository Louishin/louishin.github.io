#!/usr/bin/env python3
"""Turn recordings into the spoken lines of the website.

    python3 tools/make-voice.py FOLDER

FOLDER holds one recording per line, named after it: welcome.mp3, ruby.mp3, topaz.mp3 ... (wav and m4a work too).
For each one this evens out the loudness, writes voice/<name>.mp3, and measures how open and how wide the mouth is
25 times a second, so that the figure's lips follow the voice. Needs ffmpeg and numpy.

A new recording has its own timing: set the start of each caption below (seconds into the recording).
"""
import json, os, re, subprocess, sys
import numpy as np

CAPTIONS = {
    'welcome': [(0, 'Hi, I’m Manik. Welcome to my website!'), (3.33, 'Every island here is a project I worked on.'), (5.89, 'Pick one from the list, or click an island,'), (8.17, 'and I’ll come along and tell you about it.')],
    'ruby': [(0, 'This is the center, and this is me.'), (3.1, 'Manik means ruby in Hindi, so I gave myself the biggest one.'), (7.22, 'I graduated from UMass Boston in August 2026,'), (10.54, 'in computer science and physics, summa cum laude.'), (13.58, 'The island below is my campus, built from its real footprints.'), (17.22, 'Right now I’m looking for my first full-time software role,'), (20.18, 'in Boston or anywhere in the US.')],
    'topaz': [(0, 'This is PuranPaper, the animation project I founded.'), (3.68, 'It retells Hindu scripture as short animated films,'), (6.76, 'and I direct every episode: the stories, the look, the edit, and the final yes.'), (12.32, 'In its first 30 days it reached 30 million views'), (15.24, 'and 30,000 followers.'), (17.76, 'This scene is the Samudra Manthan, the churning of the ocean.'), (21.52, 'Go on, pull the serpent.')],
    'emerald': [(0, 'Rizz the Grid forecasts how dirty the electricity will be,'), (3.41, 'state by state, fourteen days ahead.'), (6.13, 'I built it with my team at HackHarvard 2025,'), (9.13, 'on seven years of US energy data.'), (11.57, 'Our forecast was 50% more accurate than the baseline tool we were given.'), (15.89, 'Every tower here is a prediction.'), (18.13, 'The taller it is, the more fossil power we expect in that state.')],
    'diamond': [(0, 'This one is my physics research.'), (2.17, 'I trained a neural network on a model of tiny magnets,'), (4.99, 'and asked it one question.'), (6.77, 'At exactly what temperature does their order break?'), (9.69, 'It said between 2.25 and 2.27.'), (13.13, 'The true answer is 2.269.'), (15.97, 'Drag the slider from cold to hot, and watch it happen.')],
    'pearl': [(0, 'Hear Me Out takes your story and writes you a song.'), (3.16, 'Behind it is a five-stage Claude pipeline'), (5.36, 'that finds the feeling, picks the tempo and the key,'), (8.32, 'writes the words, and has ElevenLabs sing them.'), (11.12, 'My team built it for HackHealth 2026, and we took second place.'), (15.12, 'Pick a mood, and listen to the sea.')],
    'coral': [(0, 'TronBlazer is a racing game I built for my computer graphics course,'), (3.6, 'and then I just kept going.'), (5.44, 'It has my own neon shaders, nitro, AI riders, and a ghost of your best lap.'), (10.88, 'This is a small arena in its honor.'), (12.96, 'Press Ride, and try not to hit the walls!')],
    'hessonite': [(0, 'Skin models fail most often on dark skin,'), (2.91, 'because dark skin is missing from the data.'), (5.31, 'As an MIT Break Through Tech AI fellow,'), (8.03, 'I led our team to first place, out of more than 240 teams.'), (12.51, 'We moved to vision transformers, and ran over 200 sweeps to get there.'), (17.07, 'Slide the training bar, and watch the pieces come together.')],
    'sapphire': [(0, 'JobOps reads the job market for me every morning.'), (3.21, 'It checks more than a hundred sources, removes the duplicates,'), (6.45, 'ranks what is left, and fills in the form.'), (9.01, 'On a typical day, that is 23,000 postings.'), (12.69, 'But it never presses submit. A person does that.')],
    'cat': [(0, 'At MIT’s quantum hackathon, my team took third place in the D-Wave challenge.'), (4.92, 'We modeled how to move supplies, and ran it on a quantum annealer.'), (8.52, 'The answers were about 50% better than the classical solvers we compared them with.'), (13.08, 'Drop both, and you’ll see why that can work.')],
    'end': [(0, 'And that is everything. Thank you for looking around.'), (3.16, 'If you think we could work together, write to me.'), (5.64, 'I read every letter.')],
}
RATE, FPS = 16000, 25
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def loudness(src):
    out = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', src, '-af', 'highpass=f=70,loudnorm=I=-17:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
    m = json.loads(re.findall(r'\{[^{}]*\}', out)[-1])
    return f"highpass=f=70,loudnorm=I=-17:TP=-1.5:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true"


def mouth(mp3):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', mp3, '-ac', '1', '-ar', str(RATE), '-f', 's16le', '-'], capture_output=True).stdout
    x = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    hop, win = RATE // FPS, RATE // 20
    n = len(x) // hop + 1
    x = np.pad(x, (win // 2, win + hop))
    frames = np.stack([x[i * hop:i * hop + win] for i in range(n)]) * np.hanning(win)
    p = np.abs(np.fft.rfft(frames, axis=1)) ** 2 + 1e-9
    f = np.fft.rfftfreq(win, 1 / RATE)
    band = lambda a, b: p[:, (f >= a) & (f < b)].sum(1)
    voiced, db = band(120, 3600), 10 * np.log10(band(120, 3600))
    loud = np.clip((db - (np.percentile(db, 95) - 27)) / 27, 0, 1)
    open_ = band(550, 1300) / (band(200, 550) + band(550, 1300))                      # "ah" against "ee" and "oo"
    wide = np.log10(band(1700, 3600) / band(450, 1300))                                # "ee" against "oh"
    lo, hi = np.percentile(wide[loud > .4], [8, 92])
    jaw = loud ** 1.25 * (.42 + .58 * np.clip(open_ * 1.35, 0, 1))
    jaw = np.convolve(np.pad(jaw, 1, mode='edge'), [.22, .56, .22], 'valid')
    jaw /= max(np.percentile(jaw, 97), .01)
    lips = np.convolve(np.pad(np.clip((wide - lo) / (hi - lo), 0, 1), 1, mode='edge'), [.25, .5, .25], 'valid')
    digits = lambda a: ''.join(str(int(round(v * 9))) for v in np.clip(a, 0, 1))
    return digits(jaw), digits(lips)


def main(folder):
    lines = {}
    for name, caps in CAPTIONS.items():
        src = next((f'{folder}/{name}{e}' for e in ('.wav', '.mp3', '.m4a', '.src.mp3') if os.path.exists(f'{folder}/{name}{e}')), None)
        if not src:
            sys.exit(f'No recording called {name} in {folder}.')
        out = f'{HERE}/voice/{name}.mp3'
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', src, '-map_metadata', '-1', '-af', loudness(src), '-ar', '44100', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '64k', '-id3v2_version', '0', out], check=True)
        secs = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out], capture_output=True, text=True).stdout)
        jaw, lips = mouth(out)
        lines[name] = {'t': round(secs, 2), 'c': [list(c) for c in caps], 'j': jaw, 'w': lips}
        print(f'{name:10} {secs:5.1f} s  {os.path.getsize(out) // 1024:4} KB')
    lines['hello'] = {**lines['welcome'], 'f': 'welcome', 't': 3.35, 'c': lines['welcome']['c'][:1], 'j': lines['welcome']['j'][:84], 'w': lines['welcome']['w'][:84]}
    json.dump(lines, open(f'{HERE}/voice/lines.json', 'w'), ensure_ascii=False, separators=(',', ':'))


main(sys.argv[1]) if len(sys.argv) == 2 else sys.exit(__doc__)
