/* Sound of the opening, made in the browser (no files). score(ctx, out) gives a list of { t, long, play(when, late) }:
   t = moment in the opening in seconds; long sounds can be joined part-way, short ones are skipped when missed. */
export function master(c) {
  const g = c.createGain(), k = c.createDynamicsCompressor(); g.gain.value = .8; k.threshold.value = -14; k.ratio.value = 5; k.attack.value = .004; k.release.value = .2; g.connect(k); k.connect(c.destination); return g;
}
export function score(c, out) {
  const N = c.sampleRate * 2, nb = c.createBuffer(1, N, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < N; i++) nd[i] = Math.random() * 2 - 1;
  /* a wide soft echo, as if in a large hall */
  const IL = Math.floor(c.sampleRate * 2.2), ib = c.createBuffer(2, IL, c.sampleRate); for (let h = 0; h < 2; h++) { const d = ib.getChannelData(h); let p = 0; for (let i = 0; i < IL; i++) { p += (Math.random() * 2 - 1 - p) * .35; d[i] = p * Math.pow(1 - i / IL, 3); } }
  const wet = c.createConvolver(), wg = c.createGain(); wet.buffer = ib; wg.gain.value = .5; wet.connect(wg); wg.connect(out);
  const line = (p, pts, w, late) => { let v = pts[pts.length - 1][1]; for (let i = 1; i < pts.length; i++) if (late < pts[i][0]) { const [a, x] = pts[i - 1], [b, y] = pts[i]; v = late <= a ? x : x + (y - x) * (late - a) / (b - a); break; } p.setValueAtTime(v, w); pts.forEach(([a, x]) => { if (a > late) p.linearRampToValueAtTime(x, w + a - late); }); };
  const soft = (pts, late) => late > .05 ? [[0, 0], ...pts.filter(p => p[0] > late + .12)].map((p, i) => i ? p : [late, 0]) : pts;
  const voice = (src, vol, pan, echo) => { const g = c.createGain(); g.gain.value = 0; src.connect(g); let o = g; if (pan && c.createStereoPanner) { o = c.createStereoPanner(); o.pan.value = pan; g.connect(o); } if (vol) o.connect(out); if (echo) { const e = c.createGain(); e.gain.value = echo; o.connect(e); e.connect(wet); } return g.gain; };
  const osc = (f, type, w, len) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.start(w); o.stop(w + len); return o; };
  const wind = (w, late, len, f, q, vol, type = 'bandpass', echo = .3) => { const s = c.createBufferSource(), b = c.createBiquadFilter(); s.buffer = nb; s.loop = true; b.type = type; b.Q.value = q; line(b.frequency, f, w, late); s.connect(b); line(voice(b, 1, 0, echo), soft(vol, late), w, late); s.start(w); s.stop(w + Math.max(.1, len - late)); };
  const pluck = (f, w, vol, pan) => [[1, 1, 1.5], [2, .28, .8], [4, .12, .35]].forEach(([m, a, l]) => { const g = voice(osc(f * m, 'sine', w, l + .05), 1, pan, .7); g.setValueAtTime(0, w); g.linearRampToValueAtTime(vol * a, w + .006); g.exponentialRampToValueAtTime(.0005, w + l); });
  const bird = (w, f, pan, n) => { for (let i = 0; i < n; i++) { const a = w + i * .115, o = osc(f, 'sine', a, .1), g = voice(o, 1, pan, .5); o.frequency.setValueAtTime(f * (1 + i * .04), a); o.frequency.exponentialRampToValueAtTime(f * 1.42, a + .035); o.frequency.exponentialRampToValueAtTime(f * .92, a + .085); g.setValueAtTime(0, a); g.linearRampToValueAtTime(.09, a + .015); g.linearRampToValueAtTime(0, a + .09); } };
  const E = [], at = (t, play, long) => E.push({ t, play, long });
  /* rushing through space */
  at(0, (w, l) => { wind(w, l, 2.6, [[0, 260], [1, 1500], [2.5, 180]], .8, [[0, 0], [.35, .8], [1.1, .7], [2.5, 0]]); wind(w, l, 2.6, [[0, 90], [2.5, 60]], .7, [[0, 0], [.4, .8], [1.4, .6], [2.5, 0]], 'lowpass', 0); }, 1);
  /* arriving at the bare planet */
  at(1.75, w => { const o = osc(92, 'sine', w, 1.5), g = voice(o, 1, 0, .5); o.frequency.setValueAtTime(92, w); o.frequency.exponentialRampToValueAtTime(41, w + .5); g.setValueAtTime(0, w); g.linearRampToValueAtTime(.36, w + .02); g.exponentialRampToValueAtTime(.001, w + 1.4); });
  /* a warm chord grows with life */
  at(1.6, (w, l) => { [130.81, 196, 261.63, 329.63, 493.88].forEach((f, i) => [-3, 3].forEach(d => { const o = osc(f, i < 2 ? 'triangle' : 'sine', w, Math.max(.1, 5.4 - l)); o.detune.value = d; line(voice(o, 1, d / 8, .5), soft([[0, 0], [1.6, .05], [3, .055], [5.3, 0]], l), w, l); })); }, 1);
  /* notes climbing as the green spreads */
  [261.63, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5].forEach((f, i) => at(1.75 + i * .115, w => pluck(f, w, .1 + i * .004, (i % 2 ? 1 : -1) * .4)));
  /* leaves bursting out */
  at(2.35, (w, l) => { for (let i = 0; i < 16; i++) { const a = i * .085 + Math.random() * .05; if (a < l) continue; const s = c.createBufferSource(), b = c.createBiquadFilter(); s.buffer = nb; b.type = 'highpass'; b.frequency.value = 3200 + Math.random() * 2500; s.connect(b); const g = voice(b, 1, Math.random() * 1.6 - .8, .3), x = w + a - l; g.setValueAtTime(0, x); g.linearRampToValueAtTime(.11 * (1 - i / 18), x + .02); g.linearRampToValueAtTime(0, x + .1); s.start(x, Math.random() * 1.5, .12); } }, 1);
  /* birds wake up */
  at(2.7, w => bird(w, 2500, -.6, 3)); at(3.35, w => bird(w, 3100, .65, 4)); at(4.15, w => bird(w, 2700, -.3, 3)); at(4.75, w => bird(w, 3300, .4, 2));
  /* the name appears */
  at(3.05, w => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => pluck(f, w + i * .03, .17, 0)); [2093, 2637, 3136, 4186].forEach((f, i) => pluck(f, w + .12 + i * .07, .03, .5 - i * .33)); });
  /* diving into the site */
  return { events: E, dive(w) { wind(w, 0, .9, [[0, 300], [.6, 2400], [.85, 900]], .7, [[0, 0], [.45, .45], [.85, 0]]); } };
}
