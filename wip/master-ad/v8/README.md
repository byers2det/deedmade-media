# Master ad v8: "the commercial look" (17 Dec 2026)

James on v7: "I love it!", then: "I want to ensure the 'D' in Deedmade is always the colored branded version" and "Is there a
more awesome premium way to present the same thing but in a way that doesn't look like a templated slide show? Like, the blue
and orange background is always there, can we make it more of a high end premium commercial?" He saw three sample frames and
said "Yes!!!". This is that look for the whole film.

**What stayed from v7:** the voice take, the script, every timing, the length (136.6 s, 1080x1920, 30 fps), the soulful score and
its mix (`mix7.py`, byte for byte the same soundtrack), the screen recordings, the card statement's five rows and totals, the
62-name hook, the 0% card, entrepre·owner, the price bars, the checklist, the end card. No flashes, shakes, sound effects or
sung words.

**What changed: how it is staged.**
- Every chapter is its own real-looking place, shot like a commercial: one generated still per setting, with the brand's colours
  in the light (cobalt-blue shadows and rim light, warm orange lamps) instead of a flat background.
- The real screen recordings play inside the devices in those places. Each still was made with flat chroma-green screens;
  `prep8.py` measures each screen's four corners, cuts the green out as a soft hole and cleans the green light off the things
  around it. In the stage (`master8.html`) the recording is warped onto those corners and sits *under* the still, so bezels,
  rounded corners, the notch and fingers stay real; a soft light in the recording's own colour falls where the green light fell.
- One hero device per shot (a laptop, or a phone), always whole and inside the frame. A laptop and a phone together could not
  both be big enough and both be inside the frame, so chapters cut between a laptop shot and a phone shot instead.
- The camera moves on every shot: a slow push toward the device, a gentle drift on the type-led shots. Soft dissolves, or clean
  cuts on the beat (the shorter cuts start on clean cuts).
- One headline per shot over the picture on a soft dark scrim. "Instead of" names are one quiet struck-through line. The 62 apps
  are a wall of type, not pills. The following months on the statement are plain lines.
- Wherever "Deedmade" is on screen the real wordmark with the coloured D is used (`deedmade-logo-white.svg`, with a small ™).
- The three people moments are new cinematic clips (no cartoon landlord), full frame, labelled "AI-generated scene".
- Device shots are labelled "Real screens · the setting is AI-generated".

## The shots

| time (s) | setting | what plays |
|---|---|---|
| 0.0–11.7 | t1, dark studio | the eight spoken names, the wall of 62, the question |
| 11.7–14.3 | p_tired (clip) | "A login for this. A bill for that." |
| 14.3–20.1 | t2, desk with bills | the card statement, $363.99, $4,367.88 a year |
| 20.1–23.4 | p_empty (clip) | "You own: nothing." |
| 23.4–26.6 | t1 | "What if all of it… became one thing you own?" |
| 26.6–31.3 | studio_l, laptop | reveal: the Owner's Portal (e_portal_desk) |
| 31.3–35.1 | studio_p, phone | the members app (e_home_phone) |
| 35.1–46.5 | home, laptop | the real builder (b_build) |
| 46.5–50.5 | bakery, laptop | four websites moved over (w_goldleaf, w_salt, w_ridge, w_field) |
| 50.5–54.0 | yoga, phone in hand | your own app with courses (f_course_phone), community (e_community_phone) |
| 54.0–57.5 | kitchen, laptop | live (e_live_desk), 1:1 call (e_calls_desk) |
| 57.5–61.1 | pass, laptop | shop (s_shop_desk), tickets (s_tickets_desk) |
| 61.1–63.1 | consult_l, laptop | proposals and invoices (c_invoices_desk) |
| 63.1–65.5 | consult_p, phone in hand | signed on their phone (c_sign_phone) |
| 65.5–70.7 | club_l, laptop | roster (k_roster_desk), season and scores (k_season_desk) |
| 70.7–72.8 | club_p, phone in hand | the family's phone (k_home_phone) |
| 72.8–78.1 | cafe, laptop | email automations (e_auto_desk), bring every member (p_imp) |
| 78.1–83.9 | t3, night window | 0% of your sales |
| 83.9–87.4 | studio_l, laptop | the Owner's Portal, "just type" (p_ask) |
| 87.4–89.3 | t4, studio corner | Everything. Included. |
| 89.3–98.8 | t3 | We know… entrepre·owner |
| 98.8–106.2 | t2 | the price bars |
| 106.2–110.8 | p_barber (clip) | "On your own accounts… It's yours." |
| 110.8–120.5 | t4 | the checklist |
| 120.5–136.6 | t1 | Stop renting. Own it. The end card, fade to black |

Because each shot has one device, these v7 recordings are not shown in v8 (each is the other device's view of a feature that is
shown): f_course_desk, e_community_desk, e_live_phone, s_shop_phone, s_events_phone, c_proposal_phone, c_agree_desk,
k_family_phone, k_league_phone, k_portal_desk, e_portal_phone.

## The settings and their prompts

All stills: `gpt-image-2.5-sunburst`, one take each, 9:16, 2K (1152x2048), upscaled once to 1728x3072 in `prep8.py`.
(The bakery is the approved sample frame's still, 720x1280.) Nothing was regenerated.

**Laptop settings** share this prompt, with the place, surface, light and props swapped:

> Photorealistic vertical 9:16 photograph, shot like a high-end commercial on a full-frame cinema camera with a 50mm lens:
> *[place]*. In the lower-middle of the picture one modern open laptop (thin dark aluminium, 16:9 widescreen display with thin
> bezels) sits on *[surface]*; the laptop is large, its screen a little more than half the width of the picture. The screen is
> perfectly flat, solid, uniform pure chroma-key green (#00FF00), evenly lit, with no reflections, no glare and no content. The
> laptop faces the camera almost straight-on, is in sharp focus, and sits entirely inside the picture with generous empty space
> on every side; nothing is cropped by the picture edge. There is no phone and no other device. The upper third of the picture
> is calm, dark and out of focus, empty space for a title. Cinematic lighting: *[cobalt-blue shadows and blue rim light; warm
> orange practical lights out of focus]*, shallow depth of field. *[props]* blurred at the edges. No logos, no text, no letters,
> no signs, no brand marks, no people.

| setting | place | surface | light | props |
|---|---|---|---|---|
| studio_l | a designer's studio desk at night | dark walnut desk | cobalt shadows, orange practical lamps, a night city window far behind, haze | colour swatches, a pencil cup, a small plant |
| home | a cosy home desk in the early evening | light oak desk | cobalt dusk light from a window, one warm orange desk lamp | a mug, a notebook, a houseplant |
| bakery | a bakery counter in warm morning light (the sample) | wooden counter | warm orange | bread, a baker out of focus |
| kitchen | a family kitchen table at home in the early morning | wooden kitchen table | cool cobalt dawn light, a warm orange pendant lamp | a coffee cup, a bowl of oranges |
| pass | the pass of a supper-club restaurant kitchen during evening service | brushed-steel pass counter | cobalt shadows, orange heat lamps and a glowing ember grill, a little steam | copper pans, a stack of plates |
| consult_l | a consultant's desk in a glass-walled office at dusk, city lights far behind | dark stone desk | cobalt dusk, warm orange city lights and a brass desk lamp | a fountain pen, a leather notebook |
| club_l | the sideline of a youth soccer field at dusk under floodlights | wooden team bench | cobalt dusk sky, warm orange floodlights; the pitch dark blue-grey, not bright green | a plain ball, cones, a whistle |
| cafe | a small table in a quiet café in the evening | round marble café table | cobalt evening light from the window, warm orange pendant lamps | a flat white, a pastry |

**Phone settings**: the same wording with the phone as the hero ("about 40 percent of the picture's width… The phone faces the
camera straight-on… not cropped by the picture edge. There is no laptop and no other device."):
- studio_p: the phone "stands upright in portrait on a small low metal stand on a dark walnut desk" in the designer's studio at night.
- yoga: "a member's hand holds a modern smartphone upright in portrait in a calm yoga and fitness studio in the evening… warm orange lamps and candles… rolled yoga mats and a wooden floor blurred behind… Only the hand and the sleeve of a soft sweater are visible, no face."
- consult_p: "a client's hand holds a modern smartphone upright in portrait above a dark stone desk in a glass-walled office at dusk… Only the hand and the cuff of a jacket are visible, no face."
- club_p: "a parent's hand holds a modern smartphone upright in portrait at the sideline of a youth soccer field at dusk under floodlights… Only the hand and the sleeve of a coat are visible, no face."

**Type-led settings** (85mm lens wide open, very dark, out of focus, "No devices, no screens, no logos, no text, no letters, no signs, no people"):
- t1: "an empty designer's studio at night, the whole picture softly out of focus and very dark, lots of quiet negative space. Deep cobalt-blue shadows, a faint blue light on the far wall, and a few warm orange practical lamps as large soft bokeh circles low in the frame."
- t2: "a dark desk at night seen from a low angle… blurred beyond reading, a loose pile of paper bills and envelopes, a plain bank card and a cold cup of coffee; the papers are blank blurs with no visible writing… one warm orange desk lamp glows as a soft bokeh in the upper corner."
- t3: "a tall studio window at night with a few raindrops on the glass, the city beyond completely out of focus as soft bokeh lights in cobalt blue and warm orange."
- t4: "the corner of a designer's studio at night… A dark plaster wall washed by a sweep of cobalt-blue light from the left, and one warm orange lamp glowing softly low on the right, its light pooling on a dark wooden shelf."

**People** (one still, then one 5-second `bytedance-seedance-v2.5` clip from it, 720p, no sound; invented people, faces turned away):
- p_tired: "late at night, a tired small-business owner, a woman in her forties in a knitted sweater, sits at a cluttered home-office desk, seen from behind and slightly to the side, her head resting in one hand, her face turned away and hidden in shadow…" Clip: "Slow, steady cinematic push-in. The tired woman at the desk slowly rubs her forehead and lets her head sink a little further into her hand…"
- p_empty: "dusk inside a completely empty rented shop unit with bare walls, bare floor and empty shelves. A man in his thirties in a plain jacket stands alone in the middle of the room, seen from behind, holding a single cardboard box…" Clip: "Slow, steady cinematic push-in toward the man from behind… slowly turns his head to look across the bare shelves, then lowers his shoulders."
- p_barber: "early morning, blue hour, a barber in his fifties in a dark apron stands at the glass door of his own small barbershop, seen from behind and slightly to the side, turning a key in the lock…" Clip: "The barber turns the key in the lock of his own shop door, pushes the glass door open and steps toward the warm light inside…"

Eight first-try stills with a laptop and a phone together (studio, yoga, kitchen, pass, consult, club, café) and the first yoga
sample are not used: with both devices in one picture neither could reach its size while staying inside the frame.

## The fix of 17 Dec (James: "The laptop screen graphics were cutoff in some frames")

**Cause.** The recordings were v7's, filmed 1440x828 (1.74 wide to 1 tall) for v7's drawn laptop. The laptops in v8's stills
have screens of 1.60 to 1.72 to 1, so the stage fitted each recording by "cover": it cropped 11 to 29 px off each side of every laptop
recording and 4 to 8 px off each side of every phone recording (and stretched some up to 4%), and the screen's corners were set 2.5 px past the green. That cut the Owner's Portal's left rail, the
builder's logo and the right-hand columns. Every device shot was affected, the six laptops with the
narrowest screens (studio, home, bakery, kitchen, consultant, sideline) the most.

**Fix.** No crop, no zoom inside a screen, no stretch: the whole recording frame is the screen, its four corners on the
screen's four corners (`master8.html`). Every recording v8 uses was filmed again in its screen's own shape (`film8.mjs`, a
job's `"h"`; `j8_*.json`; `SITE_H`; `BUILD_H`):

| screens | filmed at | recordings |
|---|---|---|
| studio_l, home, bakery, kitchen, consult_l, club_l | 1440x892 | e_portal_desk, p_ask, b_build, w_goldleaf, w_salt, w_ridge, w_field, e_live_desk, e_calls_desk, c_invoices_desk, k_roster_desk, k_season_desk |
| pass, cafe | 1440x846 | s_shop_desk, s_tickets_desk, e_auto_desk, p_imp |
| studio_p | 390x776 (+50 status bar) | e_home_phone |
| yoga | 390x827 (+50) | f_course_phone, e_community_phone |
| consult_p | 390x786 (+50) | c_sign_phone |
| club_p | 390x816 (+50) | k_home_phone |

`bmap.json` was set again from the new builder film's marks. The screen corners now sit 0.8 px past the green's edge.

    cd wip/master-ad/v8; export TAKES=$W/takes FONT_CACHE=<fonts> REC=$W/rec
    MODULES=live,calls,booking,realtime,studio,mail,events,shop,replays node film8.mjs salt-and-ember-supper-club j8_salt.json
    node film8.mjs firebrand-bbq-school j8_fire.json
    MODULES=shop,events node film8.mjs order_music.json j8_music.json
    MODULES=invoices,esign,forms node film8.mjs order_consult.json j8_consult.json
    CLUB_SHAPE=1 node film8.mjs club.json j8_club.json
    SITE_H=892 SITE_SCROLL=0 SITE_FRAMES=6 node film-site.mjs w_goldleaf=goldleaf-bench w_salt=salt-and-ember-supper-club w_ridge=ridgeline-roast-club w_field=field-and-frame
    BUILD_H=892 node builder-film.mjs      # then: ffmpeg -i $REC/<file>.webm -vf fps=30 -q:v 2 -start_number 0 $W/takes/b_build/f%05d.jpg
    node playcheck.mjs $W $W/play.json     # the fit of every device shot, that the recordings play, the screen boxes
    node compare.mjs $W $W/cmp; python3 -I compare.py $W/cmp $W     # each device shot beside its raw recording frame

## Make it again

The work folder `W` holds `takes/` (the recordings, filmed as above), `assets/` (Inter, the logo), `stills/` (the generated stills, named as
above), `gen/<clip>/f00001.jpg…` (each clip at 30 fps, 1080x1920), `set/` and a link `v8 -> this folder`.

    python3 -I prep8.py $W/stills $W/set          # cut the green screens, write set/<name>.webp, -glow.png, .json
    python3 -I takes.py $W                         # takes.json and settings.json (device boxes come from boxes.json)
    node rend8.mjs $W $W/out 0 4098                # every frame, with the every-frame device check
    python3 mix7.py $W/snd/master7.wav --stems     # v7's soundtrack, unchanged
    python3 assemble8.py $W/out $W/snd/master7.wav ../../../hd/Deedmade-MASTER-keynote-TM-1080p-9x16-v8.mp4
    python3 cuts.py                                # the 20, 30 and 60 second cuts
    python3 soundcheck.py <mix.wav> <voice stem> <music stem>
    node probe8.mjs $W $W/pr 33,56.6 [box]         # single frames; "box" draws the device boxes

`boxes.json` is each device's whole box in its still (lid, base, stand), marked by eye on a grid. `rend8.mjs` stops if any
device comes within 40 px of the frame's edge on any frame, and notes each screen's width on the last frame of its shot.

The generated stills are in `stills/` and the three clips in `clips/` (`ffmpeg -i clips/<name>.mp4 -vf "fps=30,scale=1080:1920:flags=lanczos" -q:v 2 $W/gen/<name>/f%05d.jpg`).


## The second fix of 17 Dec: nothing sliced by a screen's top edge

The sides were right, but pages caught mid-scroll still read as cut off: a pill row, a pink banner, a table with no header
sliced by the screen's top edge. Now every recording starts and ends at rest (`film8.mjs`): at the page's very top, or at a
place found by testing the page's own element boxes, where nothing crosses the top edge (or the bottom of a header that stays
put) and the first card, picture, control or line of text starts at least 12 px below it, with the bottom edge between lines
too where one exists nearby. Shots under 4 seconds do not scroll at all.

| shot | before | now |
|---|---|---|
| studio_l, reveal (4.7 s) | the Owner's Portal scrolling from the first frame to the cut | rests at the page top, one slow scroll, rests with "Your launch path" whole and 12 px clear above it (scroll 457) |
| studio_p | members app scrolling | at the page top, still |
| home, the builder | the film's cursor ring sat half in the screen's top-left corner for the first half second | starts once the ring has left the corner; the top bar and wordmark are whole (20 px of bar above the wordmark in the recording); the page itself never scrolls |
| bakery, four websites | each caught mid-scroll | each at its very top, still |
| yoga | course and community mid-scroll | both at the page top, still |
| kitchen | already at the top | the same (the call is a moving picture) |
| pass | tickets scrolled 70 px | shop and tickets at the page top, still |
| consult_l | invoices scrolling | at the page top, still |
| consult_p | the agreement scrolling | still, resting where the "Sign" card starts in clear space under the page's own header, the signature in view (scroll 414) |
| club_l | roster and season mid-scroll, the table with no header | both at the page top, header rows in view, still |
| club_p | scrolling, an announcement over the header | the three announcements closed first; at the page top, still |
| cafe | automations and import mid-scroll, the pink banner sliced | both at the page top, still |
| studio_l, "just type" | the Owner's Portal scrolled, greeting gone | at the page top throughout; the typing is the only movement (p_ask for the whole shot; e_portal_desk is no longer used here) |

`topcheck.py` reads, for every device shot, the recording frame showing at its start, at each rest and at its end, and fails
any that is neither at the page top nor resting with a clear top edge (the filming's element-box test and, in the picture, the
top 10 rows flat). It found the builder's cursor ring; nothing fails now.

## Checked (17 Dec 2026, after both fixes)

- Top edge (`topcheck.json`): 181 rest frames checked, 178 at the page top, 3 resting lower with a clear top edge, 0 failed.
- The fit (`playcheck.json`): corners worst 0 px off; shape worst 1.1% (bakery), limit 2%.
- Looked at: every device shot at the start, middle and end of its push, full size, beside the raw recording frame.
- Every frame (`check.json`): the smallest gap between any device and the frame's edge is 58 px (limit 40). No words over a
  screen, none off the frame.
- Screen width on the last frame of each device shot: laptops 711 to 774 px (bakery 711), phones 422 to 491 px (club_p 422).
- Leftover green (`greencheck.py`): 0 pixels.
- Sound: v7's soundtrack file unchanged: -15.8 LUFS, peak -1.2 dBFS. Cuts: 19.5 s, 26.1 s, 65.2 s.
- Credits: 24,468 ElevenLabs credits in all (none for either fix).
