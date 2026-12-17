# Master ad v7 (17 Dec 2026)

The 2-minute master ad, rebuilt from James's notes on v6: devices were cut off by the screen edges, the sung "Own it!"
felt random, the grey sub-line was hard to read, the end jingle was not premium, the receipt named apps nobody rents
together, and he wanted realistic devices and music with some soul.

Same voice take, script, timings and length as v6 (`vo.mp3`, `words_b.json`, `plan.json`; 136.6 s, 1080x1920, 30 fps).
Everything else is new.

## What changed
- **The stage** (`master7.html`) replaces v6's three.js scene. It is a flat page: a photoreal laptop and phone
  (straight on, never tilted), white headlines, one blaze-orange accent word, electric-blue kickers, navy background.
  Brand colours only. No white flashes, no shakes.
- **Devices are always whole.** The laptop sits at x 44..1036, the phone at x 676..1032; `rend7.mjs` checks every frame
  that each device and picture card has at least 40 px to every edge, and that no text overlaps a device's screen or runs
  off the frame. It stops if a device comes closer than 40 px.
- **Every screen recording was filmed again** in the shape of the device it plays in (laptop 1440x828, phone 390x759),
  on a weekday morning, Chicago time, in US dollars (`film7.mjs`, `film-site.mjs`, `builder-film.mjs`, the `j7_*.json` jobs).
  A new recording fades in over the one before it.
- **The receipt is now a card statement**, as large as the frame allows: five charges with the plan named on each
  (Kajabi Growth $249.00, WebinarJam Starter $49.00, Shopify Basic $39.00, Zoom Workplace Pro $16.99, Calendly Standard
  $10.00 = $363.99 a month; nothing Kajabi Growth already includes is listed twice), then February, March, April,
  "That's $4,367.88 a year." and "Every month. Forever." Prices are from each company's own pricing page, checked 17 Dec 2026.
- **Sound** (`mix7.py`): James at one fixed gain; ONE score (`score.mp3`, instrumental) as a low bed for the whole film,
  let up a little in the opening, at the reveal and on the end card. No singing, no jingle, no sound effects.

## Make it again
```
W=<a work folder>            # holds takes/, gen/, assets/, and a link v7 -> this folder
node film7.mjs <example or order.json> <jobs.json>      # TAKES=$W/takes; MODULES=... as in each job file's scene
node film-site.mjs w_goldleaf=goldleaf-bench w_salt=salt-and-ember-supper-club w_ridge=ridgeline-roast-club w_field=field-and-frame
REC=$W/rec node builder-film.mjs                        # then: ffmpeg -i <webm> -vf fps=30 $W/takes/b_build/f%05d.jpg
python3 takes.py $W                                     # writes $W/takes.json
node rend7.mjs $W $W/out 0 4098                         # every frame + the margin check (about 6 minutes)
python3 mix7.py $W/snd/master7.wav --stems
python3 assemble7.py $W/out $W/snd/master7.wav ../../../hd/Deedmade-MASTER-keynote-TM-1080p-9x16-v7.mp4
python3 cuts.py                                         # the 20s, 30s and 60s cuts
python3 soundcheck.py <mix.wav> <voice stem> <music stem>
node probe.mjs $W $W/pr 33,56.6                         # single frames to look at
```
Jobs: `j7_salt.json`, `j7_salt2.json`, `j7_salt3.json` (Salt & Ember; MODULES=live,calls,booking,realtime,studio,mail,events,shop,replays),
`j7_fire.json` (Firebrand BBQ School: the course), `j7_club.json` (with `club.json`, CLUB_SHAPE=1), `j7_consult.json` +
`j7_consult2.json` (`order_consult.json`; MODULES=invoices,esign,forms), `j7_music.json`, `j7_music2.json`, `j7_music3.json`
(`order_music.json`; MODULES=shop,events). Later files re-film single takes from earlier ones.
`bmap.json` maps the builder recording onto the voice (ad moment, offset, second in the recording).

## Not in the repo
The filmed takes, the rendered frames, the device pictures and fonts (`assets/`: `lap2-dev.png`, `ph1-dev.png`, Inter,
the white logo) and the three AI scenes (`gen/tired`, `gen/landlord`, `gen/barber`, cut from the v6 film's clean upper
part) live in the work folder only.

## Checks on the finished film
- Smallest distance from a device to the frame edge, over all 4,098 frames: laptop 44 px, phone 48 px, picture cards 40 px.
- No text over a device screen, none off the frame. Smallest text 24 px (the labels and legal lines); the phone's own
  status bar ("9:41") is part of the device.
- Sound: voice one fixed gain (sentences -18.1 to -16.0 dB, James's own delivery); music in pauses vs under speech 0.1 dB
  apart; voice 17 dB over the music; 0 of 19 sentence starts clipped; -15.8 LUFS, peak -1.2 dBFS; the score's last notes
  end about 133.5 s, black from 135.1 s.
- Names on the opening tiles and "instead of" chips are all in deedmade-engine `tools/outreach/replaces.json` (62 tiles).
