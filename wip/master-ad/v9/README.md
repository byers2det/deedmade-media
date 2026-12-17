# Master ad v9: a 4K master and a new opening (17 Dec 2026)

James on v8, after the screens were fixed: "Are these at the highest resolution possible? Especially the screens? Also, is
there a better, more gravitating first 3-5 seconds we can do?" He was offered a 4K master with sharper screens and a new opening
(a phone on a desk at night, card charges landing as each app is named) and said "Yes!".

**What stayed from v8:** the voice take, the script, every timing, the length (136.6 s, 30 fps), the score and its mix (v7's
soundtrack file, byte for byte), every setting and shot after the opening, the card statement, the wording, the labels.
Everything not listed below is v8's: see `../v8/README.md`. The v8 stills and people clips are used from `../v8/stills` and
`../v8/clips`; only the new still (`stills/desk.png`) is here.

## 1. Sharper: a 2160x3840 master

- `rend9.mjs` renders the same 1080x1920 stage (`master9.html`) at twice the detail: every frame is 2160x3840. All type, the
  wordmark, the statement, the labels and the opening's lock screen are drawn natively at that size.
- The stills are prepared once at 2304x4096, twice their own size (`prep9.py`; v8: 1728x3072). They were generated at
  1152x2048 (the bakery at 720x1280), so the settings themselves are upscaled; nothing was regenerated.
- The screen recordings: v8's second-fix recordings were already filmed above their size in a 4K frame (laptops 2160 wide for a
  screen of at most about 1,560 px in the 4K frame; phones 1170 wide for at most about 1,030 px), so they are used as they
  are and are now shown at their real detail instead of being scaled down to a 1080 frame.
- The builder was the exception: Playwright's own video, 1440x892, heavily compressed (soft text). It is filmed again as clean
  pictures (`builder-film9.mjs`: the browser's screencast frames, JPEG quality 95, the session run 4 times slower and sped
  back up, 28 pictures a second of film). Twice the pixels was tried twice (device scale 2 with screenshots): the builder page
  crashed each time, so it stays 1440x892, about one recording pixel per pixel of the 4K laptop screen. `bmap.json` is set
  again from the new film's marks; the cursor's long trips between looks play fast, each look's change at about twice speed.
- The three people clips are v8's 720p clips, scaled to 4K with lanczos and a light sharpen. They are still the softest shots.
- Device shots end a little closer (`fitEnd`: headline clearance 596, label clearance 100, side 52; v8: 612, 112, 58). The
  whole device stays inside the frame; `rend9.mjs` stops under 50 px (of the 1080-wide stage).
- Files: 4K `hd/Deedmade-MASTER-keynote-TM-2160p-9x16-v9.mp4` and, scaled down from the same frames,
  `hd/Deedmade-MASTER-keynote-TM-1080p-9x16-v9.mp4` (x264 slow, crf 18; v8 was crf 19 from 1080 frames), plus the 20, 30 and
  60 second cuts at 1080p. The full-quality 4K encode (x264 medium, crf 17) is 285 MB, over GitHub's 100 MB file limit, so
  it is not in the repo; the repo's 4K file is the same frames at about 5.1 Mbit/s (88 MB). Make the full-quality one
  again with `assemble9.py`.

## 2. The new opening (0 to 11.7 s; same length, same voice)

v8 opened on the eight spoken names and a wall of 62 app names over a blurred studio. v9 opens on a phone lying on a dark
desk at night. As each app is named, a card alert lands on its lock screen and the earlier ones move down; the name is also
large above the phone with "apps you rent: 1 … 8". On "How many apps do you rent just to run your business?" the eight alerts
stay and "62 apps Deedmade™ replaces" appears under the question. Then the tired owner, as in v8. No sound effects, no flashes.

- The setting is one new generated still (`stills/desk.png`, `gpt-image-2.5-sunburst`, 9:16, 2K, one take), prepared like every
  other device setting (green screen cut out, corners measured). The lock screen is not a recording: it is drawn live in the
  stage (`lock()` in `master9.html`), laid out at three times phone size so it is sharp at 4K, and warped onto the screen's
  four corners. The camera moves in sooner than on other shots, then settles.
- The alerts are generic bank-style card alerts: a plain card glyph, "CARD ALERT", a made-up "Card ending 4417" (the
  statement's card), no company logos, no bank name. Lock screen: Friday, January 1, 11:47 (the statement is January 2027).
- **Amounts.** An amount shows only where the plan's monthly list price was checked on the company's own pricing page on
  17 Dec 2026, the same plans and prices as the statement: Kajabi Growth $249.00, Zoom Workplace Pro $16.99, Calendly
  Standard $10.00, Shopify Basic $39.00. Skool, Mailchimp, Squarespace and SportsEngine say "Subscription renewed" with no
  amount. WebinarJam is on the statement but is not named in the voice, so it is not in the opening.
- **The counter.** A climbing dollar total was not used: four of the eight named apps have no checked price, and the four
  that do add up to $314.99, a different figure from the statement's $363.99 (which includes WebinarJam). The counter is
  "apps you rent: N", now counting the alerts (1 to 8) rather than running to 62.
- The label on this shot is "Illustration · the setting is AI-generated" (the lock screen is not one of our real screens).
- The 62-name wall is still used once, later, on "What if all of it… became one thing you own?".

Prompt of the new still:

> Photorealistic vertical 9:16 photograph, shot like a high-end commercial on a full-frame cinema camera with a 50mm lens,
> looking straight down from directly above: a dark walnut home-office desk late at night. In the lower-middle of the picture
> one modern smartphone (thin dark titanium frame, thin even bezels, rounded corners) lies flat on its back on the desk,
> upright in portrait … Its screen is perfectly flat, solid, uniform pure chroma-key green (#00FF00) … deep cobalt-blue
> shadows and a cool blue rim light from the left, one warm orange desk lamp glowing softly from the upper right corner … A
> cold cup of black coffee on a cork coaster, a pen, and the blurred corner of a plain white envelope and blank sheets of
> paper at the edges … No logos, no text, no letters, no signs, no brand marks, no money, no people, no hands.

A first take of the same idea at 1K (720x1280) was too small to push in on and is not used.

## Make it again

The work folder `W` holds `takes/` (v8's recordings; `b_build` from the new builder film), `assets/`, `stills/` (v8's stills
plus `desk.png`), `gen/<clip>/f00001.jpg…` (each clip at 30 fps, 2160x3840), `set/`, `snd/` and a link `v9 -> this folder`.

    FONT_CACHE=<fonts> BUILD_H=892 SLOW=4 OUT=$W/rec/b node builder-film9.mjs    # then lay its frames on an even 30 fps timeline by times.json into $W/takes/b_build
    python3 -I prep9.py $W/stills $W/set
    for n in p_tired p_empty p_barber; do ffmpeg -i ../v8/clips/$n.mp4 -vf "fps=30,scale=2160:3840:flags=lanczos,unsharp=5:5:0.35:5:5:0" -q:v 2 $W/gen/$n/f%05d.jpg; done
    python3 -I takes.py $W
    Q=90 node rend9.mjs $W $W/out 0 4098           # 2160x3840 frames, with the every-frame device check
    python3 assemble9.py $W/out $W/snd/master7.wav <4K.mp4> <1080p.mp4>
    python3 cuts.py
    node playcheck.mjs $W $W/play.json; python3 -I greencheck.py $W/out $W/play.json; python3 -I topcheck.py $W

## Checked (17 Dec 2026)

- Every frame (`check.json`): the smallest gap between any device and the frame's edge is 52 px of the 1080-wide stage
  (104 px of the 4K frame; limit 50). Screen width on the last frame of each device shot, in the 4K frame: laptops 1,440 to
  1,568 px, phones 844 to 1,026 px (the opening's phone 1,026).
- One note from the words-over-screens check: for 3 frames (0.1 s), while the opening dissolves into the tired owner, "A login
  for this." fades in where the phone's screen is fading out underneath. Looked at: the phone is all but gone by then.
- The fit (`playcheck.json`): corners 0 px off; shape worst 1.1% (bakery), limit 2%. The lock screen's shape is 0.01% off.
- Top edge (`topcheck.json`): 206 rest frames, 203 at the page top, 3 resting lower with a clear top edge, 0 failed.
- Leftover green (`greencheck.py`, on the 4K frames): 0 pixels in 410 frames.
- Sound: v7's soundtrack file, unchanged: -15.8 LUFS, peak -1.2 dBFS. Cuts: 19.5 s, 26.1 s, 65.2 s.
- Looked at: the opening at seven moments, the builder at eight, a contact sheet of 32 frames of the finished 1080p film, and
  full-size crops of three 4K frames. Nobody has watched it as moving video.
- Credits: 233 ElevenLabs credits (two stills: the 1K first take, 95; the 2K still that is used, 138). No video, voice or music.
