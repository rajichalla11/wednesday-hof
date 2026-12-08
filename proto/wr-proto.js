(async () => {
const RR = window.RR = await fetch(VOTE_API + (VOTE_API.includes('?') ? '&' : '?') + 'action=results', { redirect: 'follow' }).then(r => r.json());
try { RATINGS = RR; } catch (e) {}
const Y = 2026, MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], MONL = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const fd = d => new Date(d + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const fds = d => new Date(d + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
/* ---------- stats ---------- */
const S = SESSIONS.map((s, i) => ({ ...s, i })).filter(s => s.year === Y);
const P = {};
for (const p of ALL_PLAYERS) { let c = 0, run = 0, best = 0, first = null, last = null; const months = Array(12).fill(0);
  S.forEach(s => { if (p.attendance[s.i]) { c++; run++; best = Math.max(best, run); first = first || s; last = s; months[s.month - 1]++; } else run = 0; });
  const ever = SESSIONS.findIndex((s, i) => p.attendance[i]);
  if (c) P[p.name] = { name: p.name, c, best, first: first.label, last: last.label, months, newbie: ever >= 0 && SESSIONS[ever].year === Y }; }
const att = Object.values(P).sort((a, b) => b.c - a.c); att.forEach(x => x.rank = 1 + att.filter(y => y.c > x.c).length);
const months = MON.map((m, k) => { const ss = S.filter(s => s.month === k + 1); return { m, n: ss.length, t: ss.reduce((a, s) => a + s.turnout, 0) }; });
const nights = S.map(s => ({ t: s.turnout }));
const G = RR.games.filter(g => g.date.startsWith(String(Y)));
const T = {}, pair = {}, vs = {}, perf = [], bib = { black: 0, white: 0, red: 0, draw: 0 }, goals = { black: 0, white: 0, red: 0 };
const tp = n => T[n] || (T[n] = { w: 0, d: 0, l: 0, gf: 0, ga: 0, bib: { black: [0,0,0], white: [0,0,0], red: [0,0,0] }, r: [], motm: 0 });
let totalGoals = 0, closest = 0, hi = null, lo = null;
for (const g of G) { const teams = ['black','white','red'].filter(k => (g[k] || []).length), sc = { black: g.b, white: g.w, red: g.r };
  if (teams.every(k => sc[k] != null)) { const tot = teams.reduce((a, k) => a + sc[k], 0); totalGoals += tot; teams.forEach(k => goals[k] += sc[k]);
    if (!hi || tot > hi.tot) hi = { tot, g }; if (!lo || tot < lo.tot) lo = { tot, g };
    const srt = [...teams].sort((a, b) => sc[b] - sc[a]), margin = sc[srt[0]] - sc[srt[1]];
    if (margin === 1) closest++; if (margin === 0) bib.draw++; else bib[srt[0]]++;
    for (const k of teams) { const res = sc[k] === sc[srt[0]] ? (margin === 0 ? 'd' : 'w') : 'l', opp = teams.filter(o => o !== k).reduce((a, o) => a + sc[o], 0) / (teams.length - 1);
      for (const n of g[k]) { const t = tp(n); t[res]++; t.gf += sc[k]; t.ga += opp; t.bib[k][res === 'w' ? 0 : res === 'd' ? 1 : 2]++;
        for (const m of g[k]) if (m > n) { const key = n + '|' + m, pp = pair[key] || (pair[key] = { a: n, b: m, n: 0, w: 0 }); pp.n++; if (res === 'w') pp.w++; }
        for (const o of teams) if (o !== k && sc[o] > sc[k]) for (const m of g[o]) vs[n + '>' + m] = (vs[n + '>' + m] || 0) + 1; } } }
  for (const [n, r] of Object.entries(g.ratings || {})) if (r.n >= 3) { tp(n).r.push({ d: g.date, v: r.avg }); perf.push({ n, v: r.avg, d: g.date }); }
  for (const n of g.motm || []) tp(n).motm++; }
const avgR = Object.entries(T).filter(([, t]) => t.r.length >= 4).map(([n, t]) => ({ n, v: t.r.reduce((a, x) => a + x.v, 0) / t.r.length, g: t.r.length })).sort((a, b) => b.v - a.v);
perf.sort((a, b) => b.v - a.v);
const pairs = Object.values(pair), bestDuo = pairs.filter(p => p.n >= 3).sort((a, b) => b.w - a.w || b.n - a.n), freqDuo = [...pairs].sort((a, b) => b.n - a.n);
const winPct = Object.entries(T).map(([n, t]) => ({ n, p: t.w / (t.w + t.d + t.l), g: t.w + t.d + t.l, w: t.w })).filter(x => x.g >= 5).sort((a, b) => b.p - a.p || b.g - a.g);
const motm = Object.entries(T).filter(([, t]) => t.motm).map(([n, t]) => ({ n, c: t.motm })).sort((a, b) => b.c - a.c);
const traitTot = {}; for (const p of Object.values(RR.players)) for (const [k, v] of Object.entries(p.traits || {})) traitTot[k] = (traitTot[k] || 0) + v;
const W = window.WS = { S, P, att, months, nights, G, T, pair, vs, perf, avgR, bestDuo, freqDuo, winPct, motm, bib, goals, totalGoals, closest, hi, lo, traitTot, newbies: att.filter(x => x.newbie), apps: att.reduce((a, x) => a + x.c, 0) };
/* ---------- css ---------- */
document.getElementById('wr-css')?.remove();
const st = document.createElement('style'); st.id = 'wr-css'; st.textContent = `
#wr-proto{position:fixed;inset:0;z-index:99999;background:#050505;display:flex;gap:18px;padding:18px;overflow:auto;align-items:flex-start}
.ws{flex:0 0 400px;width:400px;height:711px;border-radius:22px;overflow:hidden;position:relative;color:#fff;display:flex;flex-direction:column;padding:22px 24px 18px;font-family:var(--font);box-sizing:border-box}
.ws *{box-sizing:border-box}
.ws::after{content:'';position:absolute;inset:0;pointer-events:none;background:radial-gradient(120% 60% at 100% 0%,rgba(255,255,255,.18),transparent 60%);mix-blend-mode:overlay}
.ws-prog{display:flex;gap:4px}.ws-prog i{flex:1;height:3px;border-radius:2px;background:rgba(255,255,255,.28)}.ws-prog i.on{background:#fff}
.ws-tag{margin-top:12px;font-size:10px;letter-spacing:.16em;text-transform:uppercase;opacity:.75;font-weight:700;display:flex;justify-content:space-between}
.ws-body{flex:1;display:flex;flex-direction:column;justify-content:center;gap:18px;position:relative;z-index:1;min-height:0}
.ws-foot{font-size:9px;letter-spacing:.16em;text-transform:uppercase;opacity:.5;position:relative;z-index:1}
.ws h2{margin:0;font-size:15px;font-weight:800;letter-spacing:.02em;text-transform:uppercase;opacity:.9}
.ws .mega{font-size:120px;line-height:.82;font-weight:900;letter-spacing:-.06em;margin:0}
.ws .big{font-size:64px;line-height:.9;font-weight:900;letter-spacing:-.05em}
.ws .sub{font-size:20px;font-weight:700;letter-spacing:-.01em;margin-top:6px;opacity:.95}
.ws .line{font-size:16px;line-height:1.35;font-weight:600}.ws .line b{font-weight:900}
.ws .tiny{font-size:11px;opacity:.75;font-weight:600}
.ws .chips{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.ws .chips .wchip{display:block;background:rgba(0,0,0,.22);border-radius:14px;padding:10px 10px 9px;min-width:0}
.ws .chips .wchip b{display:block;font-size:26px;font-weight:900;letter-spacing:-.03em;line-height:1}
.ws .chips .wchip span{display:block;font-size:10.5px;opacity:.8;margin-top:4px;line-height:1.2}
.ws .dots{display:grid;grid-template-columns:repeat(9,1fr);gap:7px;justify-items:center;align-items:center}
.ws .dots i{display:block;border-radius:50%;background:#fff}.ws .dots i.off{background:rgba(255,255,255,.16)}
.ws .lb{display:flex;flex-direction:column;gap:7px}
.ws .lb .r{display:grid;grid-template-columns:18px 30px 1fr 40px;align-items:center;gap:8px;font-size:13.5px;font-weight:700}
.ws .lb .r .n{opacity:.6;font-size:11px;text-align:right}
.ws .lb .bar{height:26px;border-radius:7px;background:rgba(255,255,255,.14);position:relative;overflow:hidden}
.ws .lb .bar>i{position:absolute;inset:0 auto 0 0;background:rgba(255,255,255,.9);border-radius:7px}
.ws .lb .bar>span{position:absolute;left:9px;top:50%;transform:translateY(-50%);mix-blend-mode:difference;color:#fff;white-space:nowrap}
.ws .lb .v{text-align:right;font-weight:900;font-size:15px}
.ws .lb.tall .bar{height:32px}.ws .lb.tall .r{font-size:14.5px}.ws .lb.tall{gap:8px}
.ws .av{width:30px;height:30px;border-radius:50%;overflow:hidden;background:var(--mono,#333);color:#fff;display:grid;place-items:center;font-size:10px;font-weight:800;flex:none;position:relative}
.ws .av img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.ws .cols{display:flex;align-items:flex-end;gap:5px;height:190px}
.ws .cols .c{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:5px}
.ws .cols .c i{display:block;width:100%;border-radius:6px 6px 3px 3px;background:rgba(255,255,255,.9)}.ws .cols .c i.dim{background:rgba(255,255,255,.3)}
.ws .cols .c em{font-style:normal;font-size:10px;opacity:.75;font-weight:700}.ws .cols .c b{font-size:11px;font-weight:900}
.ws .vs{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;text-align:center;gap:6px}
.ws .vs .side{border-radius:18px;padding:16px 8px}
.ws .vs .side b{display:block;font-size:72px;font-weight:900;line-height:.9;letter-spacing:-.05em}
.ws .vs .side span{font-size:11px;text-transform:uppercase;letter-spacing:.12em;font-weight:800}
.ws .row2{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ws .card2{background:rgba(0,0,0,.24);border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:8px}
.ws .card2 .k{font-size:10px;text-transform:uppercase;letter-spacing:.14em;opacity:.75;font-weight:800}
.ws .card2 .t{font-size:17px;font-weight:900;letter-spacing:-.01em;line-height:1.1}
.ws .card2 .s{font-size:11.5px;opacity:.85;line-height:1.3}
.ws .avs{display:flex}.ws .avs .av{width:46px;height:46px;border:2px solid rgba(255,255,255,.85);font-size:13px}.ws .avs .av+.av{margin-left:-12px}
.ws .hero{display:flex;align-items:center;gap:16px}
.ws .spark{display:flex;align-items:flex-end;gap:6px;height:170px}
.ws .spark .c{flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:4px;height:100%}
.ws .spark .c i{width:100%;border-radius:8px;background:rgba(255,255,255,.85);display:block}.ws .spark .c.gold i{background:#ffd34d}
.ws .spark .c b{font-size:13px;font-weight:900}.ws .spark .c em{font-style:normal;font-size:9.5px;opacity:.7}
.ws .wlabel{font-size:50px;line-height:.86;font-weight:900;letter-spacing:-.05em;text-transform:uppercase;color:#fff}
.ws .pill{display:inline-block;align-self:flex-start;background:#fff;color:#111;border-radius:999px;padding:5px 11px;font-size:11px;font-weight:900;letter-spacing:.06em;text-transform:uppercase}
.ws .strip{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}
.ws .strip div{border-radius:10px;padding:7px 4px;text-align:center;font-weight:900;font-size:14px;line-height:1.1}
.ws .strip div em{display:block;font-style:normal;font-size:9px;font-weight:700;opacity:.7;margin-top:2px}
.ws .duo{background:rgba(0,0,0,.24);border-radius:18px;padding:14px 16px;display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:14px}
.ws .duo .avs .av{width:54px;height:54px;font-size:15px}
.ws .duo .k{font-size:10px;text-transform:uppercase;letter-spacing:.14em;opacity:.75;font-weight:800}
.ws .duo .t{font-size:18px;font-weight:900;line-height:1.1;margin-top:2px}.ws .duo .s{font-size:11.5px;opacity:.85;margin-top:3px}
.ws .duo .num{font-size:34px;font-weight:900;letter-spacing:-.04em;text-align:right;line-height:.9}.ws .duo .num small{display:block;font-size:9px;letter-spacing:.1em;opacity:.7;font-weight:800}
.ws .motmgrid{display:grid;grid-template-columns:repeat(5,1fr);gap:10px 6px}
.ws .motmgrid div{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:10.5px;font-weight:800;text-align:center}
.ws .motmgrid .av{width:48px;height:48px;font-size:14px;border:2px solid rgba(255,255,255,.8)}
.ws .div{display:flex;flex-direction:column;gap:4px}
.ws .div .r{display:grid;grid-template-columns:72px 1fr 38px;align-items:center;gap:8px;font-size:11.5px;font-weight:800}
.ws .div .r>span:first-child{text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ws .div .trk{position:relative;height:13px}
.ws .div .trk::before{content:'';position:absolute;left:50%;top:-3px;bottom:-3px;width:1px;background:rgba(255,255,255,.5)}
.ws .div .trk i{position:absolute;top:0;bottom:0;border-radius:4px}
.ws .div .v{font-weight:900;text-align:right}
.ws .judge{display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:center;border-radius:18px;padding:12px 14px;background:rgba(0,0,0,.3)}
.ws .judge .av{width:58px;height:58px;border:3px solid #fff;font-size:16px}
.ws .judge .k{font-size:10px;letter-spacing:.14em;text-transform:uppercase;font-weight:800;opacity:.85}
.ws .judge .t{font-size:21px;font-weight:900;line-height:1.05}.ws .judge .s{font-size:11px;opacity:.85;margin-top:2px}
.ws .judge .num{font-size:34px;font-weight:900;letter-spacing:-.04em}
`; document.head.appendChild(st);
/* ---------- helpers ---------- */
const hue = n => { let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const wav = window.wav = (n, extra = '') => { const id = RR.photos[n], p = ALL_PLAYERS.find(x => x.name === n) || {};
  const src = id ? (/^(data:|https?:)/.test(id) ? id : `https://lh3.googleusercontent.com/d/${id}`) : driveToImg(p.photo || '');
  return `<div class="av" style="--mono:hsl(${hue(n)} 55% 32%);${extra}">${esc(initials(n))}${src ? `<img src="${esc(src)}${src.includes('lh3') ? '=w240' : ''}" onerror="this.remove()">` : ''}</div>`; };
const chips = a => `<div class="chips">${a.map(([b, s, x]) => `<div class="wchip" ${x ? `style="${x}"` : ''}><b>${b}</b><span>${s}</span></div>`).join('')}</div>`;
const lb = (rows, max, fmt, tall) => `<div class="lb ${tall ? 'tall' : ''}">${rows.map((r, i) => `<div class="r"><span class="n">${i + 1}</span>${wav(r.n)}<div class="bar"><i style="width:${Math.max(8, 100 * r.v / max)}%"></i><span>${esc(r.n)}</span></div><span class="v">${fmt ? fmt(r) : r.v}</span></div>`).join('')}</div>`;
const shell = (i, total, tag, right, body, bg, opt = {}) => `<div class="ws" style="background:${bg}"><div class="ws-prog">${Array.from({ length: total }, (_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div><div class="ws-tag" ${opt.dark ? 'style="color:#111"' : ''}><span>${tag}</span><span>${right}</span></div><div class="ws-body" ${opt.gap ? `style="gap:${opt.gap}px"` : ''}>${body}</div><div class="ws-foot">Wednesday 9–10 · 2026 Wrapped</div></div>`;
const BW = 'linear-gradient(160deg,#f5f5f5 0%,#bdbdbd 49.9%,#121212 50.1%,#000)';
/* ---------- group ---------- */
window.wrGroup = function () {
  const N = S.length, TOT = 12, sl = (i, tag, body, bg, o) => shell(i, TOT, tag, '2026 Wrapped', body, bg, o);
  const tMin = Math.min(...nights.map(n => n.t)), tMax = Math.max(...nights.map(n => n.t));
  const dots = `<div class="dots">${nights.map(n => { const s = 12 + 22 * (n.t - tMin) / (tMax - tMin); return `<i style="width:${s}px;height:${s}px"></i>`; }).join('')}</div>`;
  const run = [...att].sort((a, b) => b.best - a.best)[0], mMax = Math.max(...months.map(m => m.n));
  const busiest = [...months].sort((a, b) => b.n - a.n)[0], crowd = months.filter(m => m.n).sort((a, b) => b.t / b.n - a.t / a.n)[0];
  const gs = G.filter(g => g.b != null), gMax = Math.max(...gs.map(g => g.b + g.w + (g.r || 0)));
  const strip = `<div class="strip">${gs.map(g => { const sc = { black: g.b, white: g.w, red: g.r }, ks = Object.keys(sc).filter(k => sc[k] != null).sort((a, b) => sc[b] - sc[a]);
    const c = ks[0] === 'white' ? '#fff;color:#111' : ks[0] === 'black' ? '#000;color:#fff;border:1px solid #444' : '#d6223a;color:#fff';
    return `<div style="background:${c}">${ks.map(k => sc[k]).join('–')}<em>${fds(g.date)}</em></div>`; }).join('')}</div>`;
  const duo = (k, d, sub, num, lab) => `<div class="duo"><div class="avs">${wav(d.a)}${wav(d.b)}</div><div><div class="k">${k}</div><div class="t">${esc(d.a)} & ${esc(d.b)}</div><div class="s">${sub}</div></div><div class="num">${num}<small>${lab}</small></div></div>`;
  const bd = bestDuo[0], pf = bestDuo.find(d => d.w === d.n), most = freqDuo.find(d => d !== bd), cur = freqDuo.find(d => d.w <= d.n / 3);
  const kun = T.Kunaal, kp = P.Kunaal, nb = W.newbies;
  const s = [];
  s.push(sl(0, 'The year', `<h2>This year we turned up</h2><div><p class="mega">${N}</p><div class="sub">nights of football</div></div>${dots}<div class="tiny">Every dot is a night. Bigger dot, bigger crowd: from ${tMin} of us up to ${tMax}.</div>${chips([[W.apps, 'appearances'], [att.length, 'different players'], [(W.apps / N).toFixed(1), 'a night, on average']])}`, 'linear-gradient(160deg,#ff3d6e,#7a12d4 70%,#1b0638)'));
  s.push(sl(1, 'The ever-presents', `<h2>Most nights played · out of ${N}</h2>${lb(att.slice(0, 10).map(x => ({ n: x.name, v: x.c })), N, null, true)}<div class="line"><b>${att[0].name}</b> missed just ${N - att[0].c} nights all year${run.name === att[0].name ? `, and had the longest run too: <b>${run.best} weeks in a row</b>` : `. Longest run: <b>${run.name}, ${run.best} in a row</b>`}.</div>`, 'linear-gradient(165deg,#00c27a,#00695c 60%,#002a24)'));
  s.push(sl(2, 'Month by month', `<h2>Nights per month</h2><div class="cols">${months.map(m => `<div class="c"><b>${m.n || ''}</b><i class="${m === busiest ? '' : 'dim'}" style="height:${m.n ? Math.max(6, 150 * m.n / mMax) : 2}px"></i><em>${m.m[0]}</em></div>`).join('')}</div><div class="row2"><div class="card2"><span class="k">Busiest</span><span class="t">${MONL[MON.indexOf(busiest.m)]}</span><span class="s">${busiest.n} nights. Twice a week, some weeks.</span></div><div class="card2"><span class="k">Biggest crowds</span><span class="t">${MONL[MON.indexOf(crowd.m)]}</span><span class="s">${(crowd.t / crowd.n).toFixed(1)} a night on average</span></div></div><div class="line">July: <b>one night</b>. Everyone was on holiday. Or hiding.</div>`, 'linear-gradient(165deg,#2b6bff,#1636a8 60%,#07123d)'));
  s.push(sl(3, 'Black v White', `<h2 style="color:#111">Since October · ${gs.length} scored games</h2><div class="vs"><div class="side" style="background:#fff;color:#111"><b>${bib.white}</b><span>White wins</span></div><div style="font-weight:900;font-size:13px;color:#888">v</div><div class="side" style="background:#111;color:#fff;border:1px solid #333"><b>${bib.black}</b><span>Black wins</span></div></div>${chips([[goals.black, 'goals for Black', 'background:#1c1c1c'], [goals.white, 'goals for White', 'background:#1c1c1c'], [bib.draw, 'draws. None. All year.', 'background:#1c1c1c']])}<div><div class="tiny" style="margin-bottom:8px">EVERY RESULT · WINNER'S COLOUR</div>${strip}</div><div class="line">${goals.black > goals.white ? `Black scored <b>more goals</b> and still lost <b>${bib.white} of ${gs.length}</b>.` : `White won <b>${bib.white} of ${gs.length}</b>.`} ${closest} games were decided by one goal.</div>`, BW, { dark: true }));
  s.push(sl(4, 'Goals', `<h2>Goals since October</h2><div><p class="mega">${totalGoals}</p><div class="sub">${(totalGoals / gs.length).toFixed(1)} a night</div></div><div class="cols" style="height:150px">${gs.map(g => { const t = g.b + g.w + (g.r || 0); return `<div class="c"><b>${t}</b><i class="${t === gMax ? '' : 'dim'}" style="height:${110 * t / gMax}px"></i><em>${new Date(g.date + 'T12:00').getDate()}</em></div>`; }).join('')}</div><div class="row2"><div class="card2"><span class="k">Goal fest</span><span class="t">${[hi.g.b, hi.g.w].sort((a, b) => b - a).join('–')}</span><span class="s">${fd(hi.g.date)}. ${hi.g.b > hi.g.w ? 'Black' : 'White'}, merciless.</span></div><div class="card2"><span class="k">Lockdown</span><span class="t">${[lo.g.b, lo.g.w].sort((a, b) => b - a).join('–')}</span><span class="s">${fd(lo.g.date)}. ${lo.tot} goals in an hour.</span></div></div>`, 'linear-gradient(165deg,#ff7a18,#d4145a 65%,#3a0520)'));
  s.push(sl(5, 'The ratings', `<h2>Best average match rating</h2>${lb(avgR.slice(0, 6).map(x => ({ n: x.n, v: x.v })), 9, r => r.v.toFixed(1))}<div class="card2"><span class="k">Best single nights</span>${perf.slice(0, 3).map(p => `<div style="display:flex;align-items:center;gap:10px">${wav(p.n)}<span class="t" style="flex:1;font-size:15px">${esc(p.n)}</span><span class="s">${fd(p.d)}</span><b style="font-size:20px">${p.v}</b></div>`).join('')}</div><div class="tiny">Min 4 rated games.</div>`, 'linear-gradient(165deg,#7b5cff,#3b1fa8 60%,#120638)'));
  // the judges
  const r = RR.raters || {}, L = Object.entries(r).filter(([, v]) => v.off != null && v.nights >= 3).map(([n, v]) => ({ n, ...v })).sort((a, b) => b.off - a.off);
  if (L.length) { const harsh = L[L.length - 1], kind = L[0], ded = Object.entries(r).map(([n, v]) => ({ n, ...v })).sort((a, b) => b.given - a.given)[0], mx = Math.max(...L.map(x => Math.abs(x.off))), sg = v => (v > 0 ? '+' : '') + v.toFixed(1);
    s.push(sl(6, 'The judges', `<h2>Who rates generous, who rates stingy</h2><div class="judge">${wav(harsh.n)}<div><div class="k">Harshest critic</div><div class="t">${esc(harsh.n)}</div><div class="s">${harsh.nights} nights rated. Nobody impresses ${esc(harsh.n)}.</div></div><div class="num" style="color:#ff8b8b">${sg(harsh.off)}</div></div><div class="judge">${wav(kind.n)}<div><div class="k">Mr Generous</div><div class="t">${esc(kind.n)}</div><div class="s">${kind.nights} nights rated. Everyone's a 9.</div></div><div class="num" style="color:#7CFFB2">${sg(kind.off)}</div></div><div class="div">${(L.length > 10 ? [...L.slice(0, 5), null, ...L.slice(-5)] : L).map(x => { if (!x) return `<div class="tiny" style="text-align:center;letter-spacing:.3em">· · ·</div>`; const w = 50 * Math.abs(x.off) / mx; return `<div class="r"><span>${esc(x.n)}</span><div class="trk"><i style="${x.off >= 0 ? `left:50%;width:${w}%;background:#7CFFB2` : `right:50%;width:${w}%;background:#ff6b6b`}"></i></div><span class="v">${sg(x.off)}</span></div>`; }).join('')}</div><div class="tiny">Points above or below each night's average. 3+ nights rated. Ratings are evened out for this, so nobody's vote counts more.</div><div class="line"><b>${esc(ded.n)}</b> handed out the most ratings: <b>${ded.given}</b> over ${ded.nights} nights.</div>`, 'linear-gradient(165deg,#ff8a00,#e52e71 55%,#2a0618)', { gap: 11 })); }
  const i0 = s.length;
  s.push(sl(i0, 'Man of the match', `<h2>Most man of the match</h2><div class="hero">${wav(motm[0].n, 'width:130px;height:130px;font-size:40px;border:4px solid #fff')}<div><div class="mega" style="font-size:96px">${motm[0].c}×</div><div class="sub" style="font-size:26px;font-weight:900">${esc(motm[0].n)}</div></div></div><div class="line">Twice as many as anyone else. Best single night of the year too: <b>${perf[0].v}</b> on ${fd(perf[0].d)}.</div><div class="card2"><span class="k">Also took one home · ${motm.length} different winners</span><div class="motmgrid">${motm.slice(1).map(x => `<div>${wav(x.n)}<span>${esc(x.n)}${x.c > 1 ? ' ×' + x.c : ''}</span></div>`).join('')}</div></div>`, 'linear-gradient(165deg,#ffcc33,#e08a00 55%,#4a2500)'));
  s.push(sl(i0 + 1, 'Partnerships', `<h2>Duos of the year</h2>${duo('Best partnership', bd, `${bd.w} wins from ${bd.n} games side by side`, bd.w + '/' + bd.n, 'WINS')}${pf ? duo('Perfect record', pf, `Played ${pf.n}, won ${pf.n}. Never lost together.`, '100%', 'WIN RATE') : ''}${duo('Joined at the hip', most, `Same team ${most.n} times since October`, most.n + '×', 'TOGETHER')}${cur ? duo('Cursed combo', cur, `${cur.n} games together, ${cur.w} win. Split them up.`, cur.w + '/' + cur.n, 'WINS') : ''}<div class="line">${pairs.length} different pairings since October. These stood out.</div>`, 'linear-gradient(165deg,#12c2e9,#3c4bd6 60%,#140d4a)'));
  s.push(sl(i0 + 2, 'Winners & the rest', `<h2>Best win rate · 5+ games</h2>${lb(winPct.slice(0, 6).map(x => ({ n: x.n, v: Math.round(100 * x.p) })), 100, r => r.v + '%', true)}<div class="duo" style="grid-template-columns:auto 1fr">${wav('Kunaal', 'width:58px;height:58px;border:3px solid #fff')}<div><div class="k">Loyalty award</div><div class="t">Kunaal: ${kp.c} nights, ${kun.w} win in ${kun.w + kun.d + kun.l}</div><div class="s">Most nights of anyone. Won one game since October. Still turns up. Legend.</div></div></div>`, 'linear-gradient(165deg,#3ddc84,#0e7a46 60%,#03281a)'));
  s.push(sl(i0 + 3, 'Fresh blood', `<h2>New this year</h2><div style="display:flex;align-items:baseline;gap:12px"><p class="mega">${nb.length}</p><div class="sub">new faces</div></div>${lb(nb.slice(0, 7).map(x => ({ n: x.name, v: x.c })), N, null, true)}<div class="line"><b>${esc(nb[0].name)}</b> played ${nb[0].c} nights in year one. Most of us didn't manage that in three.</div>`, 'linear-gradient(165deg,#5ee7a0,#00695c 60%,#002a24)'));
  s.push(sl(i0 + 4, 'The 2026 Awards', `<h2>Seven trophies</h2><div class="big">Voted by ${RR.awards.voters} of you.</div><div class="row2">${['Player of the Year','Golden Boot','The Wall','The Magician','Best Teammate','Most Improved','Signing of the Season'].map((a, i) => `<div class="card2" style="${i === 6 ? 'grid-column:span 2' : ''}"><span class="k">🏆</span><span class="t" style="font-size:15px">${a}</span><span class="s">Revealed at the drinks</span></div>`).join('')}</div>`, 'linear-gradient(165deg,#1d1d1f,#3a3a3c)'));
  return s;
};
/* ---------- personal ---------- */
const PERS = { PLAYMAKER: ['The Conductor', 'Everything goes through you.'], MAGICIAN: ['The Magician', 'Nobody knows what you will do next. Including you.'], ENGINE: ['The Engine', 'Box to box, all hour.'], WALL: ['The Wall', 'Nothing gets past.'], FINISHER: ['The Assassin', 'One chance, one goal.'], CLUTCH: ['Mr Big Moment', 'Turns up when it matters.'], CAPTAIN: ['The Gaffer', 'Organises everyone, whether they like it or not.'], HEART: ['The Heartbeat', 'The team plays better with you on it.'], BRAIN: ['The Professor', 'Two passes ahead of everyone.'], WILDCARD: ['The Wildcard', 'Could be a worldie. Could be an own goal.'], ENFORCER: ['The Enforcer', 'Opponents check where you are first.'], SNIPER: ['The Sniper', 'From anywhere.'], SWEEPER: ['The Sweeper', "Tidies up everyone else's mess."], ROCK: ['The Rock', 'Steady. Every single week.'], HUSTLER: ['The Hustler', 'Never stops running.'], ROCKET: ['The Rocket', 'Gone before you blink.'], JOKER: ['The Joker', 'Brings the banter, sometimes the ball.'] };
window.wrMine = function (name) {
  const N = S.length, TOT = 9, sl = (i, tag, body, bg, o) => shell(i, TOT, tag, esc(name) + ' · 2026', body, bg, o);
  const p = P[name], t = T[name] || { w: 0, d: 0, l: 0, gf: 0, ga: 0, bib: { black: [0,0,0], white: [0,0,0], red: [0,0,0] }, r: [], motm: 0 }, pl = RR.players[name] || {}, ap = ALL_PLAYERS.find(q => q.name === name);
  const lit = S.map(x => !!ap.attendance[x.i]), pct = Math.round(100 * p.c / N), topPct = Math.max(1, Math.round(100 * p.rank / att.length));
  const s = [];
  s.push(sl(0, 'Your year', `<h2>${esc(name)}, you played</h2><div style="display:flex;align-items:flex-end;gap:12px"><p class="mega">${p.c}</p><div class="sub" style="padding-bottom:6px">of ${N}<br>nights</div></div><div class="dots">${lit.map(o => `<i class="${o ? '' : 'off'}" style="width:26px;height:26px"></i>`).join('')}</div>${chips([['#' + p.rank, `of ${att.length} players`], [pct + '%', 'of all nights'], [p.best, 'weeks in a row, best run']])}<div class="line">${p.rank <= 3 ? `Only ${p.rank - 1} ${p.rank === 2 ? 'person' : 'people'} turned up more. Top ${topPct}% of the group.` : `Top ${topPct}% for turning up.`}</div>`, 'linear-gradient(165deg,#ff5f6d,#c2185b 55%,#2a0418)'));
  const mx = Math.max(...p.months), fav = p.months.indexOf(mx); let gap = 0, g0 = 0; lit.forEach(o => { if (!o) { g0++; gap = Math.max(gap, g0); } else g0 = 0; });
  s.push(sl(1, 'Your calendar', `<h2>Your nights, month by month</h2><div class="cols">${p.months.map((v, i) => `<div class="c"><b>${v || ''}</b><i class="${i === fav ? '' : 'dim'}" style="height:${v ? Math.max(6, 150 * v / mx) : 2}px"></i><em>${MON[i][0]}</em></div>`).join('')}</div><div class="row2"><div class="card2"><span class="k">Your month</span><span class="t">${MONL[fav]}</span><span class="s">${mx} nights. Couldn't keep you away.</span></div><div class="card2"><span class="k">Longest gap</span><span class="t">${gap} nights</span><span class="s">in a row without you. We noticed.</span></div></div><div class="row2"><div class="card2"><span class="k">First night</span><span class="t">${p.first}</span></div><div class="card2"><span class="k">Most recent</span><span class="t">${p.last}</span></div></div>`, 'linear-gradient(165deg,#00d2ff,#3a47d5 60%,#0b0f3a)'));
  const g = t.w + t.d + t.l, wr = g ? Math.round(100 * t.w / g) : 0, rankW = winPct.findIndex(x => x.n === name), bibRow = k => { const b = t.bib[k]; return b[0] + b[1] + b[2] ? `${b[0]}W ${b[1]}D ${b[2]}L` : '—'; };
  s.push(sl(2, 'Your results', `<h2 style="color:#111">Since October · ${g} games</h2><div class="vs"><div class="side" style="background:#fff;color:#111"><b>${t.w}</b><span>won</span></div><div style="font-weight:900;color:#888">–</div><div class="side" style="background:#111;color:#fff;border:1px solid #333"><b>${t.l}</b><span>lost</span></div></div>${chips([[wr + '%', 'win rate' + (rankW >= 0 ? ` · #${rankW + 1} in the group` : ''), 'background:#1c1c1c'], [g ? (t.gf / g).toFixed(1) : 0, 'goals for your team a night', 'background:#1c1c1c'], [g ? (t.ga / g).toFixed(1) : 0, 'against', 'background:#1c1c1c']])}<div class="row2"><div class="card2" style="background:#fff;color:#111"><span class="k">In white</span><span class="t">${bibRow('white')}</span></div><div class="card2" style="background:#000;border:1px solid #333"><span class="k">In black</span><span class="t">${bibRow('black')}</span></div></div><div class="line">${wr >= 70 ? "Pick them first. The numbers don't lie." : wr >= 50 ? 'More wins than losses. Solid.' : 'Character building year.'}</div>`, BW, { dark: true }));
  const rs = t.r, ravg = rs.length ? rs.reduce((a, x) => a + x.v, 0) / rs.length : 0, best = rs.reduce((b, x) => !b || x.v > b.v ? x : b, null), rmax = Math.max(9, ...rs.map(x => x.v));
  const mD = new Set(G.filter(x => (x.motm || []).includes(name)).map(x => x.date)), me = (RR.raters || {})[name];
  const style = me && me.off != null ? (me.off >= 0.4 ? ['Generous', 'You see the best in people.'] : me.off <= -0.4 ? ['Stingy', 'A tough crowd of one.'] : ['Fair', 'Right on the average. Boringly fair.']) : null;
  s.push(sl(3, 'Your ratings', `<h2>Your match ratings</h2><div style="display:flex;align-items:flex-end;gap:14px"><p class="mega" style="font-size:104px">${ravg ? ravg.toFixed(1) : '—'}</p><div class="sub" style="padding-bottom:4px">average<br>from the lads</div></div><div class="spark">${rs.slice(-10).map(x => `<div class="c ${mD.has(x.d) ? 'gold' : ''}"><b>${x.v}</b><i style="height:${30 + 110 * (x.v - 5) / (rmax - 5)}px"></i><em>${fds(x.d)}</em></div>`).join('')}</div><div class="row2"><div class="card2"><span class="k">Best night</span><span class="t">${best ? best.v + ' · ' + fds(best.d) : '—'}</span></div><div class="card2"><span class="k">Man of the match</span><span class="t">${t.motm ? `${t.motm}× ★` : 'Not yet'}</span><span class="s">${t.motm ? 'Gold bar above. Framed.' : 'Next year.'}</span></div></div>${style ? `<div class="card2" style="flex-direction:row;align-items:center;justify-content:space-between"><div><span class="k">You as a rater</span><div class="t">${style[0]}</div><div class="s">${style[1]} ${me.given} ratings given.</div></div><b style="font-size:34px;letter-spacing:-.04em">${(me.off > 0 ? '+' : '') + me.off.toFixed(1)}</b></div>` : ''}`, 'linear-gradient(165deg,#c471f5,#6a1bd1 55%,#1a0540)', { gap: 14 }));
  const mates = pairs.filter(d => d.a === name || d.b === name).map(d => ({ n: d.a === name ? d.b : d.a, g: d.n, w: d.w }));
  const bestp = [...mates].sort((a, b) => b.w - a.w || a.g - b.g)[0], most = [...mates].filter(m => !bestp || m.n !== bestp.n).sort((a, b) => b.g - a.g || b.w - a.w)[0];
  const nem = Object.entries(vs).filter(([k]) => k.split('>')[0] === name).map(([k, v]) => ({ n: k.split('>')[1], v })).sort((a, b) => b.v - a.v)[0];
  const vic = Object.entries(vs).filter(([k]) => k.split('>')[1] === name).map(([k, v]) => ({ n: k.split('>')[0], v })).sort((a, b) => b.v - a.v)[0];
  const person = (k, n, sub, col) => `<div class="duo" style="grid-template-columns:auto 1fr"><div>${wav(n, `width:62px;height:62px;font-size:18px;border:3px solid ${col}`)}</div><div><div class="k">${k}</div><div class="t" style="font-size:22px">${esc(n)}</div><div class="s">${sub}</div></div></div>`;
  s.push(sl(4, 'Your people', `<h2>Your people</h2>${most ? person('Most played with', most.n, `Same team ${most.g} times`, '#fff') : ''}${bestp ? person('Best partner', bestp.n, `${bestp.w} wins from ${bestp.g} together. Your lucky charm.`, '#7CFFB2') : ''}${nem ? person('Your nemesis', nem.n, `Beat you ${nem.v}×. Remember the name.`, '#ff5a5a') : ''}${vic ? person('Your victim', vic.n, `You beat them ${vic.v}×. Sorry, not sorry.`, '#ffd34d') : ''}<div class="line">You shared a pitch with <b>${mates.length}</b> different teammates since October.</div>`, 'linear-gradient(165deg,#a8ff78,#16a34a 55%,#032b12)'));
  const tr = Object.entries(pl.traits || {}).sort((a, b) => b[1] - a[1]).slice(0, 6), tmax = tr.length ? tr[0][1] : 1, pers = PERS[tr.length ? tr[0][0] : 'ROCK'] || ['The Regular', 'Always there.'];
  const trRank = Object.entries(traitTot).sort((a, b) => b[1] - a[1]).findIndex(x => tr.length && x[0] === tr[0][0]);
  s.push(sl(5, 'What the lads say', `<h2>How the group sees you</h2><div><div class="big" style="font-size:56px">${pl.n || 0} votes</div><div class="tiny" style="margin-top:4px">on your card from teammates</div></div><div class="lb tall">${tr.map(([k, v]) => `<div class="r" style="grid-template-columns:1fr 40px"><div class="bar"><i style="width:${100 * v / tmax}%"></i><span>${k[0] + k.slice(1).toLowerCase()}</span></div><span class="v">${v}</span></div>`).join('')}</div><div class="line"><b>${tr.length ? Math.round(100 * tr[0][1] / pl.n) : 0}%</b> of votes called you a ${tr.length ? tr[0][0].toLowerCase() : 'player'}.${trRank >= 0 && trRank < 3 ? ` Group-wide, that's the ${['most', '2nd most', '3rd most'][trRank]} common trait.` : ''}</div>`, 'linear-gradient(165deg,#ffb347,#ff5e62 55%,#3d0a14)'));
  s.push(sl(6, 'Your card', `<h2>Your 2026 card</h2><div style="transform:scale(1.08);transform-origin:top center;display:flex;justify-content:center">${cardHtml(ap, pl.stats, { meta: `<span>${pl.n || 0} votes</span><span>2026</span>` })}</div>`, 'linear-gradient(165deg,#ffe259,#e0a100 55%,#3d2600)'));
  s.push(sl(7, 'Your 2026 label', `<span class="pill">You are</span><div class="wlabel">${pers[0].replace('The ', 'The<br>')}</div><div class="sub">${pers[1]}</div><div class="card2"><span class="k">Why</span><span class="s" style="font-size:13px">Your top voted trait is <b>${tr.length ? tr[0][0].toLowerCase() : '—'}</b>, you made ${p.c} of ${N} nights${g ? `, and won ${wr}% of your games` : ''}.</span></div>`, 'linear-gradient(165deg,#ff3cac,#784ba0 50%,#2b86c5)'));
  s.push(sl(8, 'Share', `<div style="border-radius:22px;padding:22px;background:linear-gradient(165deg,#2a1a3a,#111);border:1px solid #333;display:flex;flex-direction:column;align-items:center;gap:12px;text-align:center">${wav(name, 'width:96px;height:96px;border:3px solid #ffd34d;font-size:26px')}<div style="font-size:28px;font-weight:900">${esc(name)}</div><span class="pill" style="background:#ffd34d;align-self:center">${pers[0]}</span><div style="width:100%;margin-top:6px">${chips([[p.c, 'nights'], ['#' + p.rank, 'attendance'], [ravg ? ravg.toFixed(1) : '—', 'avg rating'], [`${t.w}-${t.d}-${t.l}`, 'W-D-L'], [t.motm || 0, 'MOTM'], [p.best, 'best run']])}</div><div class="tiny">wednesday910.vercel.app · 2026 Wrapped</div></div><button style="all:unset;text-align:center;background:#ffd34d;color:#111;font-weight:900;padding:15px;border-radius:999px">Share my Wrapped</button>`, '#151517'));
  return s;
};
window.wrShow = a => { document.getElementById('wr-proto')?.remove(); const d = document.createElement('div'); d.id = 'wr-proto'; d.innerHTML = a.join(''); document.body.appendChild(d); };
window.ALLW = [...wrGroup(), ...wrMine('Raji')];
return ALLW.length;
})()
