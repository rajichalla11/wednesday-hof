/* ───────── 2026 Wrapped ─────────
   A full-screen tap-through story: the group's year (everyone), then your year (claimed players who played in 2026).
   Opens from the Home card, #wrapped, or once by itself on the first visit after it drops (AW_WRAPPED). Admin can open it
   any time; ?wrapped-as=Name (admin) shows another player's story. Banter lives only in here. No money anywhere.
   Slides are drawn at 400×711 and scaled to the screen. */
const WR_SLIDE_MS = 8000;
let WR = null;
const wrLive = () => Date.now() >= AW_WRAPPED;
const wrCan = () => wrLive() || !!(VOTER && VOTER.isAdmin);
function wrData() {
  const R = RATINGS || {}, Y = 2026, MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const S = SESSIONS.map((s, i) => ({ s, i })).filter(x => x.s.year === Y).map(x => Object.assign({}, x.s, { i: x.i }));
  const P = {};
  for (const p of ALL_PLAYERS) { let c = 0, run = 0, best = 0, first = null, last = null; const months = Array(12).fill(0);
    S.forEach(s => { if (p.attendance[s.i]) { c++; run++; best = Math.max(best, run); first = first || s; last = s; months[s.month - 1]++; } else run = 0; });
    const ever = SESSIONS.findIndex((s, i) => p.attendance[i]);
    if (c) P[p.name] = { name: p.name, c, best, first: first.label, last: last.label, months, newbie: ever >= 0 && SESSIONS[ever].year === Y }; }
  const att = Object.values(P).sort((a, b) => b.c - a.c || a.name.localeCompare(b.name)); att.forEach(x => x.rank = 1 + att.filter(y => y.c > x.c).length);
  const months = MON.map((m, k) => { const ss = S.filter(s => s.month === k + 1); return { m, k, n: ss.length, t: ss.reduce((a, s) => a + s.turnout, 0) }; });
  const G = (R.games || []).filter(g => String(g.date).startsWith(String(Y)));
  const T = {}, pair = {}, vs = {}, perf = [], bib = { black: 0, white: 0, red: 0, draw: 0 }, goals = { black: 0, white: 0, red: 0 };
  const tp = n => T[n] || (T[n] = { w: 0, d: 0, l: 0, gf: 0, ga: 0, bib: { black: [0,0,0], white: [0,0,0], red: [0,0,0] }, r: [], motm: 0, games: [] });
  let totalGoals = 0, closest = 0, hi = null, lo = null, scored = 0;
  for (const g of G) { const teams = ['black','white','red'].filter(k => (g[k] || []).length), sc = { black: g.b, white: g.w, red: g.r };
    if (teams.length >= 2 && teams.every(k => sc[k] != null)) { scored++; const tot = teams.reduce((a, k) => a + sc[k], 0); totalGoals += tot; teams.forEach(k => goals[k] += sc[k]);
      if (!hi || tot > hi.tot) hi = { tot, g }; if (!lo || tot < lo.tot) lo = { tot, g };
      const srt = [...teams].sort((a, b) => sc[b] - sc[a]), margin = sc[srt[0]] - sc[srt[1]];
      if (margin === 1) closest++; if (margin === 0) bib.draw++; else bib[srt[0]]++;
      for (const k of teams) { const res = sc[k] === sc[srt[0]] ? (margin === 0 ? 'd' : 'w') : 'l', opp = teams.filter(o => o !== k).reduce((a, o) => a + sc[o], 0) / (teams.length - 1);
        for (const n of g[k]) { const t = tp(n); t[res]++; t.gf += sc[k]; t.ga += opp; t.bib[k][res === 'w' ? 0 : res === 'd' ? 1 : 2]++;
          t.games.push({ d: g.date, res, k, sc: srt.map(x => sc[x]).join('–') });
          for (const m of g[k]) if (m > n) { const key = n + '|' + m, pp = pair[key] || (pair[key] = { a: n, b: m, n: 0, w: 0 }); pp.n++; if (res === 'w') pp.w++; }
          for (const o of teams) if (o !== k && sc[o] > sc[k]) for (const m of g[o]) vs[n + '>' + m] = (vs[n + '>' + m] || 0) + 1; } } }
    for (const [n, r] of Object.entries(g.ratings || {})) if (r.n >= (g.minR || 3) && g.raters >= (g.minR || 3)) { tp(n).r.push({ d: g.date, v: r.avg }); perf.push({ n, v: r.avg, d: g.date }); }
    for (const n of g.motm || []) tp(n).motm++; }
  const avgR = Object.entries(T).filter(([, t]) => t.r.length >= 4).map(([n, t]) => ({ n, v: t.r.reduce((a, x) => a + x.v, 0) / t.r.length })).sort((a, b) => b.v - a.v);
  perf.sort((a, b) => b.v - a.v);
  const pairs = Object.values(pair);
  const winPct = Object.entries(T).map(([n, t]) => ({ n, p: t.w / Math.max(1, t.w + t.d + t.l), g: t.w + t.d + t.l })).filter(x => x.g >= 5).sort((a, b) => b.p - a.p || b.g - a.g);
  const motm = Object.entries(T).filter(([, t]) => t.motm).map(([n, t]) => ({ n, c: t.motm })).sort((a, b) => b.c - a.c || a.n.localeCompare(b.n));
  const traitTot = {}; for (const p of Object.values(R.players || {})) for (const [k, v] of Object.entries(p.traits || {})) traitTot[k] = (traitTot[k] || 0) + v;
  return { Y, MON, S, P, att, months, G, T, pairs, vs, perf, avgR, winPct, motm, bib, goals, totalGoals, closest, hi, lo, scored, traitTot,
    bestDuo: pairs.filter(p => p.n >= 3).sort((a, b) => b.w - a.w || b.n - a.n), freqDuo: [...pairs].sort((a, b) => b.n - a.n),
    newbies: att.filter(x => x.newbie), apps: att.reduce((a, x) => a + x.c, 0) };
}
const WR_MONL = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const wrFd = d => new Date(d + 'T12:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
const wrFds = d => new Date(d + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
const wrHue = n => { let h = 0; for (const c of n) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
function wrAv(n, extra = '') { const p = ALL_PLAYERS.find(x => x.name === n) || { name: n }, src = photoSrc(p);
  return `<div class="av" style="--mono:hsl(${wrHue(n)} 55% 32%);${extra}">${esc(initials(n))}${src ? `<img src="${esc(sizedSrc(src, 'pick-ph'))}" alt="" onerror="this.remove()">` : ''}</div>`; }
const wrChips = a => `<div class="chips">${a.map(([b, s, x]) => `<div class="wchip" ${x ? `style="${x}"` : ''}><b class="cu">${b}</b><span>${s}</span></div>`).join('')}</div>`;
const wrLb = (rows, max, fmt, tall) => `<div class="lb ${tall ? 'tall' : ''}">${rows.map((r, i) => `<div class="r" style="--i:${i}"><span class="n">${i + 1}</span>${wrAv(r.n)}<div class="bar"><i style="--w:${Math.max(8, 100 * r.v / max)}%"></i><span>${esc(r.n)}</span></div><span class="v">${fmt ? fmt(r) : r.v}</span></div>`).join('')}</div>`;
const WR_BW = 'linear-gradient(160deg,#f5f5f5 0%,#bdbdbd 49.9%,#121212 50.1%,#000)';
/* one slide: { tag, bg, dark, gap, body } */
const wrS = (tag, bg, body, o = {}) => Object.assign({ tag, bg, body }, o);
function wrGroupSlides(D) {
  const N = D.S.length, s = [];
  if (!N) return s;
  const tMin = Math.min(...D.S.map(x => x.turnout)), tMax = Math.max(...D.S.map(x => x.turnout));
  s.push(wrS('The year', 'linear-gradient(160deg,#ff3d6e,#7a12d4 70%,#1b0638)', `<h2>This year we turned up</h2><div><p class="mega cu">${N}</p><div class="sub">nights of football</div></div>
    <div class="dots">${D.S.map((n, k) => { const z = 12 + 22 * (n.turnout - tMin) / Math.max(1, tMax - tMin); return `<i style="width:${z}px;height:${z}px;--i:${k}"></i>`; }).join('')}</div>
    <div class="tiny">Every dot is a night. Bigger dot, bigger crowd: from ${tMin} of us up to ${tMax}.</div>${wrChips([[D.apps, 'appearances'], [D.att.length, 'different players'], [(D.apps / N).toFixed(1), 'a night, on average']])}`));
  const run = [...D.att].sort((a, b) => b.best - a.best)[0], top = D.att[0];
  s.push(wrS('The ever-presents', 'linear-gradient(165deg,#00c27a,#00695c 60%,#002a24)', `<h2>Most nights played · out of ${N}</h2>${wrLb(D.att.slice(0, 10).map(x => ({ n: x.name, v: x.c })), N, null, true)}
    <div class="line"><b>${esc(top.name)}</b> missed just ${N - top.c} nights all year${run.name === top.name ? `, and had the longest run too: <b>${run.best} weeks in a row</b>` : `. Longest run: <b>${esc(run.name)}, ${run.best} in a row</b>`}.</div>`));
  const mMax = Math.max(...D.months.map(m => m.n)), busiest = [...D.months].sort((a, b) => b.n - a.n)[0], crowd = D.months.filter(m => m.n).sort((a, b) => b.t / b.n - a.t / a.n)[0], quiet = D.months.filter(m => m.n).sort((a, b) => a.n - b.n)[0];
  s.push(wrS('Month by month', 'linear-gradient(165deg,#2b6bff,#1636a8 60%,#07123d)', `<h2>Nights per month</h2><div class="cols">${D.months.map((m, k) => `<div class="c"><b>${m.n || ''}</b><i class="${m === busiest ? '' : 'dim'}" style="--h:${m.n ? Math.max(6, 150 * m.n / mMax) : 2}px;--i:${k}"></i><em>${m.m[0]}</em></div>`).join('')}</div>
    <div class="row2"><div class="card2"><span class="k">Busiest</span><span class="t">${WR_MONL[busiest.k]}</span><span class="s">${busiest.n} nights. Twice a week, some weeks.</span></div><div class="card2"><span class="k">Biggest crowds</span><span class="t">${WR_MONL[crowd.k]}</span><span class="s">${(crowd.t / crowd.n).toFixed(1)} a night on average</span></div></div>
    <div class="line">${WR_MONL[quiet.k]}: <b>${quiet.n === 1 ? 'one night' : quiet.n + ' nights'}</b>. Everyone was on holiday. Or hiding.</div>`));
  const gs = D.G.filter(g => g.b != null && g.w != null);
  if (D.scored >= 3) {
    const strip = `<div class="strip">${gs.map((g, k) => { const sc = { black: g.b, white: g.w, red: g.r }, ks = Object.keys(sc).filter(x => sc[x] != null && (g[x] || []).length).sort((a, b) => sc[b] - sc[a]);
      const c = ks[0] === 'white' ? '#fff;color:#111' : ks[0] === 'black' ? '#000;color:#fff;border:1px solid #444' : '#d6223a;color:#fff';
      return `<div style="background:${c};--i:${k}">${ks.map(x => sc[x]).join('–')}<em>${wrFds(g.date)}</em></div>`; }).join('')}</div>`;
    s.push(wrS('Black v White', WR_BW, `<h2 style="color:#111">Since October · ${D.scored} scored games</h2><div class="vs"><div class="side" style="background:#fff;color:#111"><b class="cu">${D.bib.white}</b><span>White wins</span></div><div style="font-weight:900;font-size:13px;color:#888">v</div><div class="side" style="background:#111;color:#fff;border:1px solid #333"><b class="cu">${D.bib.black}</b><span>Black wins</span></div></div>
      ${wrChips([[D.goals.black, 'goals for Black', 'background:#1c1c1c'], [D.goals.white, 'goals for White', 'background:#1c1c1c'], [D.bib.draw, D.bib.draw ? 'draws' : 'draws. None. All year.', 'background:#1c1c1c']])}
      <div><div class="tiny" style="margin-bottom:8px">EVERY RESULT · WINNER'S COLOUR</div>${strip}</div>
      <div class="line">${D.goals.black > D.goals.white && D.bib.white > D.bib.black ? `Black scored <b>more goals</b> and still lost <b>${D.bib.white} of ${D.scored}</b>.` : D.goals.white > D.goals.black && D.bib.black > D.bib.white ? `White scored <b>more goals</b> and still lost <b>${D.bib.black} of ${D.scored}</b>.` : `${D.bib.white >= D.bib.black ? 'White' : 'Black'} had the better year.`} ${D.closest} games were decided by one goal.</div>`, { dark: true }));
    const gMax = Math.max(...gs.map(g => g.b + g.w + (g.r || 0))), hs = g => [g.b, g.w, g.r].filter(x => x != null).sort((a, b) => b - a).join('–'), win = g => { const sc = { Black: g.b, White: g.w, Red: g.r }; return Object.keys(sc).filter(k => sc[k] != null).sort((a, b) => sc[b] - sc[a])[0]; };
    s.push(wrS('Goals', 'linear-gradient(165deg,#ff7a18,#d4145a 65%,#3a0520)', `<h2>Goals since October</h2><div><p class="mega cu">${D.totalGoals}</p><div class="sub">${(D.totalGoals / D.scored).toFixed(1)} a night</div></div>
      <div class="cols" style="height:150px">${gs.map((g, k) => { const t = g.b + g.w + (g.r || 0); return `<div class="c"><b>${t}</b><i class="${t === gMax ? '' : 'dim'}" style="--h:${110 * t / gMax}px;--i:${k}"></i><em>${new Date(g.date + 'T12:00').getDate()}</em></div>`; }).join('')}</div>
      <div class="row2"><div class="card2"><span class="k">Goal fest</span><span class="t">${hs(D.hi.g)}</span><span class="s">${wrFd(D.hi.g.date)}. ${win(D.hi.g)}, merciless.</span></div><div class="card2"><span class="k">Lockdown</span><span class="t">${hs(D.lo.g)}</span><span class="s">${wrFd(D.lo.g.date)}. ${D.lo.tot} goals in an hour.</span></div></div>`));
  }
  if (D.avgR.length >= 3) s.push(wrS('The ratings', 'linear-gradient(165deg,#7b5cff,#3b1fa8 60%,#120638)', `<h2>Best average match rating</h2>${wrLb(D.avgR.slice(0, 6), 9, r => r.v.toFixed(1), true)}
    <div class="card2"><span class="k">Best single nights</span>${D.perf.slice(0, 3).map(p => `<div class="pf">${wrAv(p.n)}<span class="t">${esc(p.n)}</span><span class="s">${wrFd(p.d)}</span><b>${p.v}</b></div>`).join('')}</div><div class="tiny">Average of every rated game. Min 4 games.</div>`));
  if (D.motm.length) { const m = D.motm, lead = m[0], second = m[1] ? m[1].c : 0;
    s.push(wrS('Man of the match', 'linear-gradient(165deg,#ffcc33,#e08a00 55%,#4a2500)', `<h2>Most man of the match</h2><div class="hero">${wrAv(lead.n, 'width:130px;height:130px;font-size:40px;border:4px solid #fff')}<div><div class="mega cu" style="font-size:96px">${lead.c}×</div><div class="sub" style="font-size:26px;font-weight:900">${esc(lead.n)}</div></div></div>
      <div class="line">${lead.c >= 2 * second && second ? 'Twice as many as anyone else.' : 'Nobody took more home.'}${D.perf[0] && D.perf[0].n === lead.n ? ` Best single night of the year too: <b>${D.perf[0].v}</b> on ${wrFd(D.perf[0].d)}.` : ''}</div>
      ${m.length > 1 ? `<div class="card2"><span class="k">Also took one home · ${m.length} different winners</span><div class="motmgrid">${m.slice(1, 11).map(x => `<div>${wrAv(x.n)}<span>${esc(x.n)}${x.c > 1 ? ' ×' + x.c : ''}</span></div>`).join('')}</div></div>` : ''}`)); }
  const bd = D.bestDuo[0], pf = D.bestDuo.find(d => d.w === d.n && d.n >= 4), most = D.freqDuo.find(d => d !== bd && d !== pf), cur = D.freqDuo.find(d => d.n >= 4 && d.w <= d.n / 3);
  const duo = (k, d, sub, num, lab) => `<div class="duo"><div class="avs">${wrAv(d.a)}${wrAv(d.b)}</div><div><div class="k">${k}</div><div class="t">${esc(d.a)} & ${esc(d.b)}</div><div class="s">${sub}</div></div><div class="num">${num}<small>${lab}</small></div></div>`;
  if (bd) s.push(wrS('Partnerships', 'linear-gradient(165deg,#12c2e9,#3c4bd6 60%,#140d4a)', `<h2>Duos of the year</h2>${duo('Best partnership', bd, `${bd.w} wins from ${bd.n} games side by side`, bd.w + '/' + bd.n, 'WINS')}
    ${pf ? duo('Perfect record', pf, `Played ${pf.n}, won ${pf.n}. Never lost together.`, '100%', 'WIN RATE') : ''}${most ? duo('Joined at the hip', most, `Same team ${most.n} times since October`, most.n + '×', 'TOGETHER') : ''}
    ${cur ? duo('Cursed combo', cur, `${cur.n} games together, ${cur.w} win${cur.w === 1 ? '' : 's'}. Split them up.`, cur.w + '/' + cur.n, 'WINS') : ''}<div class="line">${D.pairs.length} different pairings since October. These stood out.</div>`));
  if (D.winPct.length >= 3) { const loyal = D.att.find(x => D.T[x.name] && D.T[x.name].w + D.T[x.name].d + D.T[x.name].l >= 5), lt = loyal && D.T[loyal.name], lg = lt && lt.w + lt.d + lt.l;
    s.push(wrS('Winners', 'linear-gradient(165deg,#3ddc84,#0e7a46 60%,#03281a)', `<h2>Best win rate · 5+ games</h2>${wrLb(D.winPct.slice(0, 6).map(x => ({ n: x.n, v: Math.round(100 * x.p) })), 100, r => r.v + '%', true)}
      ${loyal && lt.w / lg < 0.35 ? `<div class="duo" style="grid-template-columns:auto 1fr">${wrAv(loyal.name, 'width:58px;height:58px;border:3px solid #fff')}<div><div class="k">Loyalty award</div><div class="t">${esc(loyal.name)}: ${loyal.c} nights, ${lt.w} win${lt.w === 1 ? '' : 's'} in ${lg}</div><div class="s">Turned up more than anyone. The results didn't follow. Still turns up. Legend.</div></div></div>` : ''}`)); }
  const nb = D.newbies;
  if (nb.length) s.push(wrS('Fresh blood', 'linear-gradient(165deg,#5ee7a0,#00695c 60%,#002a24)', `<h2>New this year</h2><div style="display:flex;align-items:baseline;gap:12px"><p class="mega cu">${nb.length}</p><div class="sub">new face${nb.length === 1 ? '' : 's'}</div></div>
    ${wrLb(nb.slice(0, 7).map(x => ({ n: x.name, v: x.c })), N, null, true)}<div class="line"><b>${esc(nb[0].name)}</b> played ${nb[0].c} nights in year one. Most of us didn't manage that in three.</div>`));
  const res = RATINGS && RATINGS.awards && RATINGS.awards.results;
  if (res && AWARDS.some(a => res[a.k] && res[a.k].top && res[a.k].top[0])) {
    s.push(wrS('The 2026 Awards', 'linear-gradient(165deg,#2a2140,#120d1f)', `<h2>The 2026 Awards · your winners</h2><div class="awg">${AWARDS.filter(a => res[a.k] && res[a.k].top && res[a.k].top[0]).map((a, i) => { const w = res[a.k].top[0];
      return `<div class="aw1 ${a.k}" style="--a:${a.c};--i:${i}">${awArt(a, 'wr')}<div class="aw1-t"><span class="k">${esc(a.t)}</span><span class="t">${esc(w.name)}</span></div><span class="s">${w.pct}%</span>${wrAv(w.name)}</div>`; }).join('')}</div>
      <div class="tiny">Voted by ${RATINGS.awards.voters} of you. One trophy each.</div>`));
  } else s.push(wrS('The 2026 Awards', 'linear-gradient(165deg,#1d1d1f,#3a3a3c)', `<h2>Seven trophies</h2><div class="big">Voted by ${(RATINGS && RATINGS.awards && RATINGS.awards.voters) || 'all'} of you.</div>
    <div class="row2">${AWARDS.map((a, i) => `<div class="card2" style="${i === AWARDS.length - 1 && AWARDS.length % 2 ? 'grid-column:span 2' : ''}">${awArt(a, 'wr')}<span class="t" style="font-size:15px">${esc(a.t)}</span><span class="s">Revealed at the drinks</span></div>`).join('')}</div>`));
  return s;
}
/* The label comes from your most-voted trait */
const WR_PERS = { PLAYMAKER: ['The Conductor', 'Everything goes through you.'], MAGICIAN: ['The Magician', 'Nobody knows what you will do next. Including you.'], ENGINE: ['The Engine', 'Box to box, all hour.'], WALL: ['The Wall', 'Nothing gets past.'], FINISHER: ['The Assassin', 'One chance, one goal.'], CLUTCH: ['Mr Big Moment', 'Turns up when it matters.'], CAPTAIN: ['The Gaffer', 'Organises everyone, whether they like it or not.'], HEART: ['The Heartbeat', 'The team plays better with you on it.'], BRAIN: ['The Professor', 'Two passes ahead of everyone.'], WILDCARD: ['The Wildcard', 'Could be a worldie. Could be an own goal.'], ENFORCER: ['The Enforcer', 'Opponents check where you are first.'], SNIPER: ['The Sniper', 'From anywhere.'], SWEEPER: ['The Sweeper', "Tidies up everyone else's mess."], ROCK: ['The Rock', 'Steady. Every single week.'], HUSTLER: ['The Hustler', 'Never stops running.'], ROCKET: ['The Rocket', 'Gone before you blink.'], JOKER: ['The Joker', 'Brings the banter, sometimes the ball.'] };
function wrMine(D, name) {
  const N = D.S.length, p = D.P[name]; if (!p) return { slides: [], share: null };
  const ap = ALL_PLAYERS.find(q => q.name === name), t = D.T[name] || { w: 0, d: 0, l: 0, gf: 0, ga: 0, bib: { black: [0,0,0], white: [0,0,0], red: [0,0,0] }, r: [], motm: 0, games: [] };
  const pl = (RATINGS && RATINGS.players && RATINGS.players[name]) || {}, lit = D.S.map(x => !!ap.attendance[x.i]), pct = Math.round(100 * p.c / N), topPct = Math.max(1, Math.round(100 * p.rank / D.att.length));
  const s = [], locked = typeof selfLocked === 'function' && selfLocked(ap);
  s.push(wrS('Your year', 'linear-gradient(165deg,#ff5f6d,#c2185b 55%,#2a0418)', `<h2>${esc(name)}, you played</h2><div style="display:flex;align-items:flex-end;gap:12px"><p class="mega cu">${p.c}</p><div class="sub" style="padding-bottom:6px">of ${N}<br>nights</div></div>
    <div class="dots me">${lit.map((o, k) => `<i class="${o ? '' : 'off'}" style="--i:${k}"></i>`).join('')}</div>${wrChips([['#' + p.rank, `of ${D.att.length} players`], [pct + '%', 'of all nights'], [p.best, `week${p.best === 1 ? '' : 's'} in a row, best run`]])}
    <div class="line">${p.rank === 1 ? 'Nobody turned up more. Nobody.' : p.rank <= 3 ? `Only ${p.rank - 1} ${p.rank === 2 ? 'person' : 'people'} turned up more. Top ${topPct}% of the group.` : topPct <= 50 ? `Top ${topPct}% for turning up.` : `${p.c} nights. Every one of them counted.`}</div>`));
  const mx = Math.max(...p.months), fav = p.months.indexOf(mx); let gap = 0, g0 = 0, seen = false; lit.forEach(o => { if (o) { seen = true; g0 = 0; } else if (seen) { g0++; gap = Math.max(gap, g0); } });
  s.push(wrS('Your calendar', 'linear-gradient(165deg,#00d2ff,#3a47d5 60%,#0b0f3a)', `<h2>Your nights, month by month</h2><div class="cols">${p.months.map((v, i) => `<div class="c"><b>${v || ''}</b><i class="${i === fav ? '' : 'dim'}" style="--h:${v ? Math.max(6, 150 * v / mx) : 2}px;--i:${i}"></i><em>${D.MON[i][0]}</em></div>`).join('')}</div>
    <div class="row2"><div class="card2"><span class="k">Your month</span><span class="t">${WR_MONL[fav]}</span><span class="s">${mx} night${mx === 1 ? '' : 's'}. Couldn't keep you away.</span></div><div class="card2"><span class="k">Longest gap</span><span class="t">${gap ? `${gap} night${gap === 1 ? '' : 's'}` : 'None'}</span><span class="s">${gap ? 'in a row without you. We noticed.' : 'Never missed two in a row.'}</span></div></div>
    <div class="row2"><div class="card2"><span class="k">First night</span><span class="t">${p.first}</span></div><div class="card2"><span class="k">Most recent</span><span class="t">${p.last}</span></div></div>`));
  const g = t.w + t.d + t.l, wr = g ? Math.round(100 * t.w / g) : 0, rankW = D.winPct.findIndex(x => x.n === name), bibRow = k => { const b = t.bib[k]; return b[0] + b[1] + b[2] ? `${b[0]}W ${b[1]}D ${b[2]}L` : '—'; };
  if (g >= 2) s.push(wrS('Your results', WR_BW, `<h2 style="color:#111">Since October · ${g} games</h2><div class="vs"><div class="side" style="background:#fff;color:#111"><b class="cu">${t.w}</b><span>won</span></div><div style="font-weight:900;color:#888">${t.d ? t.d + ' D' : '–'}</div><div class="side" style="background:#111;color:#fff;border:1px solid #333"><b class="cu">${t.l}</b><span>lost</span></div></div>
    ${wrChips([[wr + '%', 'win rate' + (rankW >= 0 ? ` · #${rankW + 1} in the group` : ''), 'background:#1c1c1c'], [(t.gf / g).toFixed(1), 'goals for your team a night', 'background:#1c1c1c'], [(t.ga / g).toFixed(1), 'against', 'background:#1c1c1c']])}
    <div><div class="tiny" style="margin-bottom:8px">EVERY GAME · YOUR COLOUR</div><div class="strip">${t.games.slice(-14).map((x, k) => `<div class="${x.res}" style="background:${x.k === 'white' ? '#fff;color:#111' : x.k === 'black' ? '#000;color:#fff;border:1px solid #444' : '#d6223a;color:#fff'};--i:${k}">${x.res === 'w' ? 'W' : x.res === 'd' ? 'D' : 'L'}<em>${wrFds(x.d)}</em></div>`).join('')}</div></div>
    <div class="row2"><div class="card2" style="background:#fff;color:#111"><span class="k">In white</span><span class="t">${bibRow('white')}</span></div><div class="card2" style="background:#000;border:1px solid #333"><span class="k">In black</span><span class="t">${bibRow('black')}</span></div></div>
    <div class="line">${wr >= 70 ? "Pick them first. The numbers don't lie." : wr >= 50 ? 'More wins than losses. Solid.' : 'Character building year.'}</div>`, { dark: true, gap: 14 }));
  const rs = t.r, ravg = rs.length ? rs.reduce((a, x) => a + x.v, 0) / rs.length : 0, best = rs.reduce((b, x) => !b || x.v > b.v ? x : b, null), rmax = Math.max(9, ...rs.map(x => x.v));
  const mD = new Set(D.G.filter(x => (x.motm || []).includes(name)).map(x => x.date)), me = VOTER && VOTER.name === name ? VOTER.rater : null;
  const style = me && me.off != null && me.nights >= 2 ? (me.off >= 0.4 ? ['Generous', 'You see the best in people.'] : me.off <= -0.4 ? ['Tough marker', 'A hard crowd of one.'] : ['Fair', 'Right on the average. Boringly fair.']) : null;
  if (rs.length >= 2) s.push(wrS('Your ratings', 'linear-gradient(165deg,#c471f5,#6a1bd1 55%,#1a0540)', `<h2>Your match ratings</h2><div style="display:flex;align-items:flex-end;gap:14px"><p class="mega cu" style="font-size:104px">${ravg.toFixed(1)}</p><div class="sub" style="padding-bottom:4px">average<br>from the lads</div></div>
    <div class="spark">${rs.slice(-10).map((x, k) => `<div class="c ${mD.has(x.d) ? 'gold' : ''}"><b>${x.v}</b><i style="--h:${30 + 110 * Math.max(0, x.v - 5) / (rmax - 5)}px;--i:${k}"></i><em>${wrFds(x.d)}</em></div>`).join('')}</div>
    <div class="row2"><div class="card2"><span class="k">Best night</span><span class="t">${best.v} · ${wrFds(best.d)}</span></div><div class="card2"><span class="k">Man of the match</span><span class="t">${t.motm ? `${t.motm}× ★` : 'Not yet'}</span><span class="s">${t.motm ? 'Gold bar' + (t.motm > 1 ? 's' : '') + ' above. Framed.' : 'Next year.'}</span></div></div>
    ${style ? `<div class="card2 rater"><div><span class="k">You as a rater</span><div class="t">${style[0]}</div><div class="s">${style[1]} ${me.given} ratings given. Only you see this.</div></div><b>${(me.off > 0 ? '+' : '') + me.off.toFixed(1)}</b></div>` : ''}`, { gap: 14 }));
  /* your people: who you shared the most nights with all year (everyone has this), then the game-based ones where there's enough to say */
  const shared = D.att.filter(x => x.name !== name).map(x => { const q = ALL_PLAYERS.find(y => y.name === x.name); return { n: x.name, c: D.S.reduce((a, sx) => a + (ap.attendance[sx.i] && q.attendance[sx.i] ? 1 : 0), 0) }; }).filter(x => x.c).sort((a, b) => b.c - a.c || a.n.localeCompare(b.n));
  const mates = D.pairs.filter(d => d.a === name || d.b === name).map(d => ({ n: d.a === name ? d.b : d.a, g: d.n, w: d.w }));
  const bestp = mates.filter(m => m.g >= 3 && m.w >= 2).sort((a, b) => b.w / b.g - a.w / a.g || b.w - a.w)[0];
  const nem = Object.entries(D.vs).filter(([k]) => k.split('>')[0] === name).map(([k, v]) => ({ n: k.split('>')[1], v })).filter(x => x.v >= 2).sort((a, b) => b.v - a.v || a.n.localeCompare(b.n))[0];
  const vic = Object.entries(D.vs).filter(([k]) => k.split('>')[1] === name).map(([k, v]) => ({ n: k.split('>')[0], v })).filter(x => x.v >= 2).sort((a, b) => b.v - a.v || a.n.localeCompare(b.n))[0];
  const person = (k, n, sub, col) => `<div class="duo" style="grid-template-columns:auto 1fr">${wrAv(n, `width:58px;height:58px;font-size:17px;border:3px solid ${col}`)}<div><div class="k">${k}</div><div class="t" style="font-size:21px">${esc(n)}</div><div class="s">${sub}</div></div></div>`;
  const extra = [bestp && person('Best partner', bestp.n, `${bestp.w} wins from ${bestp.g} games together. Your lucky charm.`, '#7CFFB2'), nem && person('Your nemesis', nem.n, `Beat you ${nem.v} times. Remember the name.`, '#ff5a5a'), vic && person('Your victim', vic.n, `You beat them ${vic.v} times. Sorry, not sorry.`, '#ffd34d')].filter(Boolean);
  if (shared.length) { const crew = shared.slice(0, extra.length ? 3 : 6), cmax = crew[0].c;
    s.push(wrS('Your people', 'linear-gradient(165deg,#a8ff78,#16a34a 55%,#032b12)', `<h2>Your people</h2><div class="card2"><span class="k">Your regulars · nights you both played</span>${wrLb(crew.map(x => ({ n: x.n, v: x.c })), cmax, r => r.v, false)}<span class="s">${esc(crew[0].n)} was there for ${crew[0].c} of your ${p.c} nights.</span></div>
      ${extra.join('')}${extra.length < 2 ? `<div class="line">You shared a pitch with <b>${shared.length}</b> different players this year.</div>` : ''}`, { gap: 12 })); }
  const tr = Object.entries(pl.traits || {}).sort((a, b) => b[1] - a[1]).slice(0, 6), tmax = tr.length ? tr[0][1] : 1;
  const pers = tr.length ? (WR_PERS[tr[0][0]] || ['The ' + tr[0][0][0] + tr[0][0].slice(1).toLowerCase(), 'That says it all.']) : p.rank <= 3 ? ['The Furniture', 'Part of the pitch at this point.'] : ['The Regular', 'Always there.'];
  if (!locked && tr.length && pl.n >= 3) { const trRank = Object.entries(D.traitTot).sort((a, b) => b[1] - a[1]).findIndex(x => x[0] === tr[0][0]);
    s.push(wrS('What the lads say', 'linear-gradient(165deg,#ffb347,#ff5e62 55%,#3d0a14)', `<h2>How the group sees you</h2><div><div class="big cu" style="font-size:56px">${pl.n} votes</div><div class="tiny" style="margin-top:4px">on your card from teammates</div></div>
      <div class="lb tall">${tr.map(([k, v], i) => `<div class="r" style="grid-template-columns:1fr 40px;--i:${i}"><div class="bar"><i style="--w:${100 * v / tmax}%"></i><span>${k[0] + k.slice(1).toLowerCase()}</span></div><span class="v">${v}</span></div>`).join('')}</div>
      <div class="line"><b>${Math.round(100 * tr[0][1] / pl.n)}%</b> of votes called you a ${tr[0][0].toLowerCase()}.${trRank >= 0 && trRank < 3 ? ` Group-wide, that's the ${['most', '2nd most', '3rd most'][trRank]} common trait.` : ' Rare. Not many get that one.'}</div>`)); }
  if (!locked && pl.stats) s.push(wrS('Your card', 'linear-gradient(165deg,#ffe259,#e0a100 55%,#3d2600)', `<h2>Your 2026 card</h2><div class="wr-card">${cardHtml(ap, pl.stats, { meta: `<span>${pl.n || 0} votes</span><span>2026</span>` })}</div>`));
  s.push(wrS('Your 2026 label', 'linear-gradient(165deg,#ff3cac,#784ba0 50%,#2b86c5)', `<span class="pill">You are</span><div class="wlabel">${esc(pers[0]).replace('The ', 'The<br>')}</div><div class="sub">${pers[1]}</div>
    <div class="card2"><span class="k">Why</span><span class="s" style="font-size:13px">${tr.length ? `Your top voted trait is <b>${tr[0][0].toLowerCase()}</b>, you` : 'You'} made ${p.c} of ${N} nights${g ? `, and won ${wr}% of your games` : ''}.</span></div>`));
  const share = { name, label: pers[0], stats: [[p.c, 'nights'], ['#' + p.rank, 'attendance'], [ravg ? ravg.toFixed(1) : (g ? wr + '%' : p.best), ravg ? 'avg rating' : g ? 'win rate' : 'best run'], [g ? `${t.w}-${t.d}-${t.l}` : pct + '%', g ? 'W-D-L' : 'of nights'], [t.motm || 0, 'MOTM'], [p.best, 'best run']] };
  if (!ravg && !g) share.stats.splice(4, 2, [mx, 'in ' + WR_MONL[fav]], [shared.length, 'teammates']);
  s.push(wrS('Share', '#151517', `<div class="shc">${wrAv(name, 'width:96px;height:96px;border:3px solid #ffd34d;font-size:26px')}<div class="nm">${esc(name)}</div><span class="pill gold">${esc(pers[0])}</span><div style="width:100%;margin-top:6px">${wrChips(share.stats)}</div><div class="tiny">wednesday910.vercel.app · 2026 Wrapped</div></div>
    <button class="wr-share" onclick="event.stopPropagation();wrShare()">Share my Wrapped</button><button class="wr-again" onclick="event.stopPropagation();wrGo(0)">Watch again</button>`));
  return { slides: s, share };
}
function wrSlideHtml(sl, i, n, who) {
  return `<div class="ws" style="background:${sl.bg}"><div class="ws-prog">${Array.from({ length: n }, (_, k) => `<i class="${k < i ? 'on' : k === i ? 'cur' : ''}"><b></b></i>`).join('')}</div>
    <div class="ws-tag" ${sl.dark ? 'style="color:#111"' : ''}><span>${sl.tag}</span><span>${who}</span></div><div class="ws-body" ${sl.gap ? `style="gap:${sl.gap}px"` : ''}>${sl.body}</div><div class="ws-foot">Wednesday 9–10 · 2026 Wrapped</div></div>`;
}
function openWrapped(as) {
  if (!wrCan() || !SESSIONS.length || !RATINGS) return;
  const D = wrData(), admin = VOTER && VOTER.isAdmin, q = (location.search.match(/wrapped-as=([^&]+)/) || [])[1];
  const name = (admin && (as || (q && decodeURIComponent(q)))) || (VOTER && VOTER.ok && !VOTER.pending ? VOTER.name : '');
  const group = wrGroupSlides(D).map(x => Object.assign(x, { who: '2026 Wrapped', story: 'g' }));
  const mine = name ? wrMine(D, name) : { slides: [] };
  let slides = group.concat(mine.slides.map(x => Object.assign(x, { who: esc(name) + ' · 2026', story: 'm' })));
  if (!mine.slides.length) slides.push(Object.assign(wrS('Your year', 'linear-gradient(165deg,#ff5f6d,#c2185b 55%,#2a0418)', `<h2>That was the group's year</h2><div class="big">Now yours.</div>
    <div class="line">${name ? "You didn't play a night in 2026. Come down in 2027 and you'll be in next year's." : 'Claim your card to see your own 2026: your nights, your people, your ratings and your label.'}</div>
    ${name ? '' : `<button class="wr-share" onclick="event.stopPropagation();closeWrapped();openClaim()">Find your card</button>`}`), { who: '2026 Wrapped', story: 'm' }));
  if (!slides.length) return;
  WR = { slides, share: mine.share, i: 0, t0: 0, left: WR_SLIDE_MS, paused: false, timer: null };
  let ov = document.getElementById('wr-ov');
  if (!ov) { ov = document.createElement('div'); ov.id = 'wr-ov'; ov.className = 'overlay'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', '2026 Wrapped'); document.body.appendChild(ov);
    ov.innerHTML = `<div class="wr-fit"><div class="wr-stage" id="wr-stage"></div></div><button class="wr-x" onclick="closeWrapped()" aria-label="Close">✕</button>`;
    const st = ov.querySelector('.wr-fit');
    let down = 0;
    st.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; down = Date.now(); wrPause(true); });
    st.addEventListener('pointerup', e => { if (e.target.closest('button')) return; const held = Date.now() - down > 350; wrPause(false); if (held) return;
      const r = st.getBoundingClientRect(); wrGo(WR.i + (e.clientX - r.left < r.width * 0.3 ? -1 : 1)); });
    st.addEventListener('pointercancel', () => wrPause(false));
    document.addEventListener('keydown', e => { if (!WR || !ov.classList.contains('open')) return; if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); wrGo(WR.i + 1); } else if (e.key === 'ArrowLeft') wrGo(WR.i - 1); else if (e.key === 'Escape') closeWrapped(); });
    addEventListener('resize', wrFit); document.addEventListener('visibilitychange', () => WR && wrPause(document.hidden)); }
  ov.classList.add('open'); document.body.style.overflow = 'hidden';
  try { localStorage.setItem('w910_wr_seen', '1'); } catch (_) {}
  if (location.hash !== '#wrapped') history.replaceState(null, '', '#wrapped');
  wrFit(); wrGo(0);
}
function closeWrapped() { const ov = document.getElementById('wr-ov'); if (ov) ov.classList.remove('open'); document.body.style.overflow = ''; if (WR) clearTimeout(WR.timer); WR = null; if (location.hash === '#wrapped') history.replaceState(null, '', '#home'); }
function wrFit() { const st = document.getElementById('wr-stage'); if (!st) return; const k = Math.min(innerWidth / 400, innerHeight / 711); st.style.transform = `scale(${k})`; st.parentElement.style.width = 400 * k + 'px'; st.parentElement.style.height = 711 * k + 'px'; }
function wrGo(i) {
  if (!WR) return; clearTimeout(WR.timer);
  if (i >= WR.slides.length) return closeWrapped(); i = Math.max(0, i);
  WR.i = i; const sl = WR.slides[i], story = WR.slides.filter(x => x.story === sl.story), k = story.indexOf(sl);
  const st = document.getElementById('wr-stage'); st.innerHTML = wrSlideHtml(sl, k, story.length, sl.who);
  const w = st.firstElementChild; requestAnimationFrame(() => w.classList.add('in')); wrCount(w);
  WR.left = i === WR.slides.length - 1 ? 0 : WR_SLIDE_MS; WR.paused = false; wrRun();
}
function wrRun() { if (!WR || !WR.left) { const c = document.querySelector('#wr-stage .ws-prog .cur b'); if (c) c.style.cssText = 'transition:none;width:100%'; return; }
  const c = document.querySelector('#wr-stage .ws-prog .cur b'); WR.t0 = Date.now();
  if (c) { c.style.transition = 'none'; c.style.width = (100 * (1 - WR.left / WR_SLIDE_MS)) + '%'; c.offsetWidth; c.style.transition = `width ${WR.left}ms linear`; c.style.width = '100%'; }
  WR.timer = setTimeout(() => wrGo(WR.i + 1), WR.left); }
function wrPause(on) { if (!WR || !WR.left || on === WR.paused) return; WR.paused = on;
  if (on) { clearTimeout(WR.timer); WR.left = Math.max(300, WR.left - (Date.now() - WR.t0)); const c = document.querySelector('#wr-stage .ws-prog .cur b'); if (c) { c.style.width = getComputedStyle(c).width; c.style.transition = 'none'; } }
  else wrRun(); }
/* numbers count up as a slide appears */
function wrCount(root) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.querySelectorAll('.cu').forEach(el => { const m = el.textContent.match(/^(\D*)(\d+(?:\.\d+)?)(.*)$/); if (!m) return; const to = parseFloat(m[2]), dp = (m[2].split('.')[1] || '').length, t0 = performance.now(), dur = 900;
    const step = now => { const f = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - f, 3); el.textContent = m[1] + (to * e).toFixed(dp) + m[3]; if (f < 1) requestAnimationFrame(step); };
    el.textContent = m[1] + (0).toFixed(dp) + m[3]; requestAnimationFrame(step); });
}
/* Share: draws your card as a 1080×1920 picture (stories size) and hands it to the phone's share sheet, or downloads it */
async function wrShare() {
  const sh = WR && WR.share; if (!sh) return;
  wrPause(true);
  const W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d'), F = getComputedStyle(document.body).fontFamily;
  try { await document.fonts.load(`900 40px ${F}`); } catch (_) {}
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#ff3cac'); g.addColorStop(0.5, '#784ba0'); g.addColorStop(1, '#2b86c5'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(10,8,20,.55)'; const rr = (X, Y, w, h, r) => { x.beginPath(); x.roundRect ? x.roundRect(X, Y, w, h, r) : x.rect(X, Y, w, h); }; rr(90, 330, 900, 1260, 60); x.fill();
  x.textAlign = 'center'; x.fillStyle = '#fff';
  x.font = `800 34px ${F}`; x.globalAlpha = 0.8; x.fillText('WEDNESDAY 9–10 · 2026 WRAPPED', W / 2, 200); x.globalAlpha = 1;
  const p = ALL_PLAYERS.find(q => q.name === sh.name) || { name: sh.name }, src = photoSrc(p), cx = W / 2, cy = 560, R = 150;
  let drew = false;
  if (src) try { const u = /^https:\/\/lh3\.googleusercontent\.com\/d\/[\w-]+$/.test(src) ? src + '=w720' : src;   // a size nothing else uses, so no cached copy without the CORS header
    const im = await createImageBitmap(await fetch(u, { mode: 'cors' }).then(r => { if (!r.ok) throw 0; return r.blob(); }));
    x.save(); x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.clip(); const s = Math.max(2 * R / im.width, 2 * R / im.height); x.drawImage(im, cx - im.width * s / 2, cy - im.height * s / 2, im.width * s, im.height * s); x.restore(); drew = true; } catch (_) {}
  if (!drew) { x.fillStyle = `hsl(${wrHue(sh.name)} 55% 32%)`; x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.fill(); x.fillStyle = '#fff'; x.font = `900 110px ${F}`; x.textBaseline = 'middle'; x.fillText(initials(sh.name), cx, cy + 4); x.textBaseline = 'alphabetic'; }
  x.strokeStyle = '#ffd34d'; x.lineWidth = 10; x.beginPath(); x.arc(cx, cy, R + 5, 0, Math.PI * 2); x.stroke();
  x.fillStyle = '#fff'; x.font = `900 92px ${F}`; x.fillText(sh.name, cx, 830);
  x.font = `900 40px ${F}`; const lw = x.measureText(sh.label.toUpperCase()).width + 70; x.fillStyle = '#ffd34d'; rr(cx - lw / 2, 870, lw, 76, 38); x.fill(); x.fillStyle = '#111'; x.fillText(sh.label.toUpperCase(), cx, 922);
  sh.stats.forEach(([v, l], i) => { const c = i % 3, r = Math.floor(i / 3), bx = 150 + c * 265, by = 1010 + r * 250; x.fillStyle = 'rgba(255,255,255,.08)'; rr(bx, by, 245, 220, 34); x.fill();
    x.fillStyle = '#fff'; x.font = `900 ${String(v).length > 5 ? 62 : 80}px ${F}`; x.fillText(String(v), bx + 122, by + 120); x.font = `600 32px ${F}`; x.globalAlpha = 0.75; x.fillText(l, bx + 122, by + 175); x.globalAlpha = 1; });
  x.font = `700 34px ${F}`; x.globalAlpha = 0.8; x.fillText('wednesday910.vercel.app', cx, 1680); x.globalAlpha = 1;
  const blob = await new Promise(r => cv.toBlob(r, 'image/png')); const file = new File([blob], 'wednesday-910-wrapped-2026.png', { type: 'image/png' });
  try { if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text: 'My 2026 on the pitch · Wednesday 9–10 Wrapped' }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
/* Home card: a countdown teaser until it drops, then the way in */
function wrappedCardHtml() {
  if (!SESSIONS.length || Date.now() > AW_WRAPPED + 45 * 864e5) return '';
  if (!wrLive()) { if (!(awSee() && Date.now() > AW_CLOSE)) return '';
    const dd = Math.max(0, Math.ceil((AW_WRAPPED - Date.now()) / 864e5));
    return `<button class="aw-card aw-card-wr" onclick="${VOTER && VOTER.isAdmin ? 'openWrapped()' : "openAwards('wrapped')"}"><span class="aw-blobs sm"><i></i><i></i><i></i></span>
      <span class="aw-card-t"><span class="aw-card-k">${VOTER && VOTER.isAdmin ? 'Admin preview · only you can open it' : 'Coming soon'}</span><b>2026 Wrapped</b><small>Drops at midnight after the drinks · ${dd ? `${dd} day${dd === 1 ? '' : 's'} to go` : 'tonight'}</small></span>
      <span class="aw-card-go">${VOTER && VOTER.isAdmin ? 'Open' : 'Peek'}</span></button>`; }
  return `<button class="aw-card aw-card-wr" onclick="openWrapped()"><span class="aw-blobs sm"><i></i><i></i><i></i></span>
    <span class="aw-card-t"><span class="aw-card-k">It's here</span><b>Your 2026 Wrapped</b><small>The group's year, then yours · about 3 minutes</small></span><span class="aw-card-go">Play</span></button>`;
}
/* Opens by itself once, on the first visit after it drops (never on top of another pop-up) */
function maybeWrappedPop() {
  if (!wrLive() || !SESSIONS.length || !RATINGS) return;
  try { if (localStorage.getItem('w910_wr_seen')) return; } catch (_) { return; }
  let tries = 0;
  const go = () => { if (document.querySelector('.overlay.open')) { if (++tries < 60) setTimeout(go, 1500); return; } try { if (localStorage.getItem('w910_wr_seen')) return; } catch (_) {} openWrapped(); };
  wrWhenReady(() => setTimeout(go, 600));
}
/* after the opening animation, once the data is in */
function wrWhenReady(fn, n = 0) { if (!document.getElementById('splash') && RATINGS && SESSIONS.length) return fn(); if (n < 80) setTimeout(() => wrWhenReady(fn, n + 1), 400); }