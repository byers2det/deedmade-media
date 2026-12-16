# Master ad, version 6 (16 Dec 2026)

Version 5's film with what James's notes on the outreach videos showed was wrong in it too. No new voice take.

**Sound** (`mix6.py`): the score is a low, level bed for the whole film (it used to jump about 10 dB louder in every
pause); it holds under the closing lines and hands over to the jingle, which eases in and fades out with the picture;
three sentences no longer lose their first sound ("This is Deedmade", "Sell anything", "Stop renting"); no sound effects
(printer, stamps, implosion); one fixed gain, no automatic leveller.

**Picture** (`master6.html`, `ranges.py`, `rend6.mjs`, `assemble6.py`): v5's finished picture is kept, and only these
parts are made again: no white flashes anywhere (the apps become one soft glow), no shake on 0%; every club screen and
the Owner's Portal filmed again on a weekday morning in a US timezone (`film6.mjs`: no midnight practices, no "Good
evening", no Europe/Brussels); "Live. 1:1 calls. Booking." shows a real connected 1-on-1 video call (made-up client);
the tiles name only tools on deedmade-engine's `tools/outreach/replaces.json` ("Telegram" is now "Telegram groups");
the end card holds, then eases to black.

**To make it again**: `tools/setup.sh`-style working folder with `k3/` (master6.html, data.json, plan.json as plan5.json,
`npm i three`), `assets/` (brand SVGs, Inter fonts), `takes6/` (from `film6.mjs` with `j6_salt.json`, run with
`MODULES=live,calls,booking,realtime,studio,mail,events,shop,replays`, and, with
`CLUB_SHAPE=1`, `club.json` + `j6_club.json`); `rend6.mjs` for each line of `python3 ranges.py`; `mix6.py`; `assemble6.py`;
then `cuts.py` for the 20, 30 and 60 second cuts (fixed gain, each eases to black).

`timeline.py` writes the segments and key times only: keep plan.json's `jing` block when running it again.
