# Tone Bench

An editor and tone coach for the Line 6 POD Go. It runs in the browser, and can be installed as an app.

**Open it:** https://luke-tones.github.io/Tone-Bench/ in Chrome or Edge on a computer, or Chrome on Android.

**Install it:** open that address in Chrome and press **Install as an app**. It gets its own icon and window, and opens without the internet. It still runs on Chrome, so keep Chrome installed. New versions arrive by themselves when you open it online.

> **Not yet tested on a real POD Go.** It has only run against a simulated pedal. Press **Back up** before changing anything.

## What it does

- Live control of presets, amps, effects, snapshots and the noise gate
- 19 ready-made tones
- Tone coach: say "less harsh, more sustain" and it makes the changes
- Per-snapshot knobs: send any change to all snapshots or only one, see what differs, or let it tailor each snapshot for its job
- Match a whole set to a preset of your own: every song takes its amp, cab, drive, compressor and EQ, and keeps its own delay, reverb, tempo and snapshots
- Move the song list between a computer and a phone with a scan code or a link. The list travels inside the link, after the #, so it is not sent to the web server
- Custom pedals: seven built-in pedals where each knob moves several settings, plus a maker for your own
- Voice control: press Talk and say "turn on the delay" or "go to lead". Chrome's speech service may process the audio online
- Undo and before/after compare
- Song list, one-press set building and a large-button Stage view
- Note Fixer, an experiment that moves wrong notes into key (also at `note-fixer.html`)

## Connecting

1. Connect the POD Go by USB and switch it on. On a phone, use a USB-C adapter.
2. Close POD Go Edit. On Windows, Line 6's POD Go driver must be installed.
3. Press **Connect pedal** and choose the POD Go.

## Good to know

- Backups and safety copies keep effects, knobs, snapshots and footswitches, but not custom footswitch names and colours. Export anything precious from POD Go Edit as well.
- On the pedal, **Global Settings > Preferences > Snapshot Edits** must be on **Recall**, or changes to the other snapshots are thrown away as they are made.
- If something goes wrong, **Save problem log** is at the bottom of the page under "About and troubleshooting".

## Files

- `index.html`: the whole program
- `manifest.webmanifest`, `sw.js`, `icons/`: what makes it installable and keeps an offline copy
- `presets/`: every tone as a `.pgp` file for POD Go Edit (firmware 2.50)
- `source/`: source code. `python3 source/build.py` rebuilds `index.html`; `cd source && node test.js` runs the tests

## Credits

USB notes and model data come from [openpodgo](https://github.com/agarat/openpodgo) and [open-podgoedit](https://github.com/Ultchad/open-podgoedit). Preset format work is from [pod-go-presets](https://github.com/fargraph/pod-go-presets). All are MIT licensed; see `licenses/`.

Independent project, not made or supported by Line 6.
