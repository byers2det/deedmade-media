# Which frames of v5's picture v6 replaces (30 fps). "full": the whole frame is rendered again by master6.html.
# "patch": only one screen is replaced (the stage draws where that screen shows, and the new recording on it).
import json, math, os
K = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'plan.json')))['K']
fr = lambda t: math.ceil(t * 30 - 1e-6)          # the first frame at or after t
DUR = 4098
FULL = [  # [from, to): why
 (0, fr(K['login'] - .3), 'the opening names: no white flash on each name; tiles only name tools on the list'),
 (fr(K['forever'] - .1), fr(K['forever'] + .25), 'FOREVER stamp: no flash'),
 (fr(K['whatif'] - .3), fr(K['watch'] - .2), 'the apps become one light (a soft glow, not a white-out); the laptop and phone born from it, filmed in the morning'),
 (fr(K['coaching'] - .2), fr(K['email'] - .2), 'the club: every screen filmed again on a weekday morning (no midnight practices, no Good evening)'),
 (fr(K['zero'] - .15), fr(K['zero'] + .5), '0%: no flash, no shake'),
 (fr(K['owner'] - .25), fr(K['owner'] + .3), 'entrepre-owner: no flash'),
 (fr(K['stop'] - .2), DUR, 'the ending: no flashes, and the card eases to black'),
]
PATCH = [  # [from, to), screen, takes filmed again
 (fr(K['calls'] - .1), fr(K['sell'] - .2), 'laptop', 'e_calls_desk', 'a real connected 1-on-1 video call instead of the empty booking box'),
 (fr(K['bring'] - .25), fr(K['sale'] - .2), 'phone', 'e_portal_phone', 'the owner on the phone: Good morning'),
 (fr(K['runall'] - .2), fr(K['justtype'] - .2), 'laptop', 'e_portal_desk,e_portal_phone', 'the Owner\'s Portal: Good morning'),
 (fr(K['runall'] - .2), fr(K['everything'] - .3), 'phone', 'e_portal_desk,e_portal_phone', 'the owner on the phone: Good morning'),
]
if __name__ == '__main__':
    for a, b, w in FULL: print('full', a, b, w)
    for i, (a, b, s, n, w) in enumerate(PATCH): print('patch', i, a, b, s, n, w)
