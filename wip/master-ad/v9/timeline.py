# Cut James's one continuous take into sentences and space them out for the picture's aha moments.
# Writes plan.json: segments (vo start/end -> out start) and K, the out-time of every key word.
import json
W = json.load(open('words_b.json')); W = W['words'] if isinstance(W, dict) else W; W = [w for w in W if w['type'] == 'word']
def at(i): return W[i]
def find(seq, after=0):
    toks = seq.lower().split()
    for i in range(len(W)):
        if W[i]['start'] < after: continue
        if all(W[i + j]['text'].lower().strip('.,?!:') .startswith(t) for j, t in enumerate(toks)): return i
    raise SystemExit('not found: ' + seq)
# each segment starts at a phrase; extra seconds of air after it (for the picture to land)
SEG = [('kajabi', 0), ('a login', 0), ('add it up', 1.4), ('so what if', 2.6), ('this is deedmade', 0), ('and watch how', 2.0),
       ('already have', 0), ('your own app', 0), ('sell anything', 0), ('coaching a', 0), ('email marketing', 0),
       ('and when you make', 1.0), ('run it all', 0), ('we know', 0), ('say it with', 1.3), ('and we priced', 0), ('it runs on', 0), ('build it free', 0), ('stop renting', 0)]
idx = []; t = 0
for k, (ph, extra) in enumerate(SEG): idx.append(find(ph, idx[-1] and W[idx[-1]]['start'] or 0) if idx else find(ph))
# v6: three sentences begin a little before the transcript says (their first sound was being cut off); they are also
# placed that much earlier, so nothing in the picture moves
EARLY = {'this is deedmade': .1, 'sell anything': .1, 'stop renting': .1}
segs = []; out = 0.15
for k, i in enumerate(idx):
    a = max(0, W[i]['start'] - .12 - EARLY.get(SEG[k][0], 0))
    j = idx[k + 1] - 1 if k + 1 < len(idx) else len(W) - 1
    b = W[j]['end'] + .12
    e = EARLY.get(SEG[k][0], 0)
    segs.append({'a': round(a, 3), 'b': round(b, 3), 'out': round(out - e, 3), 'phrase': SEG[k][0]})
    out += (b - a - e) + .22 + SEG[k][1]
def T(vo):
    for s in segs:
        if s['a'] - .2 <= vo <= s['b'] + .2: return round(s['out'] + vo - s['a'], 3)
    raise SystemExit(vo)
K = {}
def key(name, phrase, which='start', after=0):
    i = find(phrase, after); K[name] = T(W[i][which])
for n, ph in [('kajabi', 'kajabi'), ('skool', 'school'), ('zoom', 'zoom'), ('calendly', 'calendly'), ('mailchimp', 'mailchimp'), ('squarespace', 'squarespace'), ('shopify', 'shopify'), ('sportsengine', 'sportsengine'),
              ('howmany', 'how many'), ('justto', 'just to run'), ('login', 'a login'), ('bill', 'a bill'), ('addup', 'add it up'), ('365', 'three hundred'), ('everymonth', 'every month'), ('forever', 'forever'), ('ownnone', 'and you own none'),
              ('whatif', 'so what if'), ('became', 'became one'), ('thisis', 'this is deedmade'), ('deedmade', 'deedmade'), ('yourwhole', 'your whole business'), ('watch', 'and watch how'), ('tellit', 'tell it what'), ('typename', 'type your name'), ('tapalook', 'tap a look'), ('thats', "that's your website"),
              ('already', 'already have'), ('keepit', 'keep it'), ('moveover', 'or we move'), ('exactly', 'exactly'), ('ownapp', 'your own app'), ('community', 'your own community'), ('live', 'live classes'), ('calls', 'one-to-one'),
              ('sell', 'sell anything'), ('products', 'products'), ('proposals', 'send proposals'), ('contracts', 'contracts'), ('coaching', 'coaching a'), ('registration', 'registration'), ('games', 'games'), ('family', 'and every family'),
              ('email', 'email marketing'), ('bring', 'bring every'), ('sale', 'and when you make'), ('zero', 'zero percent'), ('everydollar', 'every dollar'), ('runall', 'run it all'), ('justtype', 'just type'), ('everything', 'everything included'), ('included', 'included'),
              ('weknow', 'we know'), ('toogood', 'it sounds too'), ('changing', 'so we\'re changing'), ('entrepreneur', 'entrepreneur'), ('saywith', 'say it with'), ('owner', 'entrepre-owner'), ('priced', 'and we priced'), ('whypay', 'why pay'), ('ownitall', 'own it all'), ('kajabialone', 'kajabi alone'),
              ('accounts', 'it runs on'), ('nobody', 'nobody'), ('yours', "it's yours"), ('buildfree', 'build it free'), ('preview', 'see your real'), ('test', 'test everything'), ('nocard', 'no credit card'), ('flexible', 'and flexible'), ('stop', 'stop renting'), ('ownit', 'own it'), ('buildyours', 'build yours'), ('dotcom', 'deedmade.com')]:
    try: key(n, ph, after=(110 if n in ('ownit', 'buildyours', 'dotcom') else 0))
    except SystemExit as e: print('miss', n, e)
K['voend'] = round(segs[-1]['out'] + segs[-1]['b'] - segs[-1]['a'], 3)
json.dump({'segs': segs, 'K': K}, open('plan.json', 'w'), indent=1)
print(json.dumps(K)); print('vo ends', K['voend'])
