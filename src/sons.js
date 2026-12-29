/*
  Os sons do quarto, feitos na hora com WebAudio: nada aqui é gravação.
  O navegador só deixa tocar depois do primeiro clique. O volume é baixo e o botão do canto desliga tudo.
*/
export function criarSons() {
  let c = null, mestre, mede, chiado, estalos, disco = null, sala = null, mudo = false; try { mudo = localStorage.mudo == 1 } catch {}
  const { random, sin, PI, exp } = Math, VOLUME = .55;

  function acorda() { // chamado em todo clique
    if (mudo) return null; if (c) { if (c.state == 'suspended') c.resume(); return c }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; c = new A;
    const teto = c.createDynamicsCompressor(); teto.threshold.value = -9; teto.ratio.value = 12; teto.attack.value = .002; teto.release.value = .18; mestre = c.createGain(); mestre.gain.value = VOLUME; mede = c.createAnalyser(); mestre.connect(teto).connect(mede).connect(c.destination);
    const faz = (s, f) => { const b = c.createBuffer(1, c.sampleRate * s, c.sampleRate), d = b.getChannelData(0); f(d, d.length); return b };
    chiado = faz(2, d => { for (let i = 0; i < d.length; i++) d[i] = random() * 2 - 1 });
    estalos = faz(3.6, (d, n) => { // duas voltas do disco: um chiado fino e estalos soltos, que se repetem a cada volta como num disco gasto
      let g = 0; for (let i = 0; i < n; i++) { g += (random() * 2 - 1 - g) * .22; d[i] = g * .05 } const poe = (i, f) => { for (let k = 0; k < 90; k++) d[(i + k) % n] += f * exp(-k / 11) * (random() * 2 - 1) }; for (let k = 0; k < 46; k++) poe(random() * n | 0, .06 + random() ** 4 * .7); for (const p of [.21, .64]) for (const v of [0, .5]) poe((p / 2 + v) * n | 0, .32);
    });
    return c;
  }
  const no = (tipo, freq, q) => { const f = c.createBiquadFilter(); f.type = tipo; f.frequency.value = freq; if (q) f.Q.value = q; return f };
  function volume(t, ataque, pico, dura) { const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, pico), t + ataque); g.gain.exponentialRampToValueAtTime(.0001, t + ataque + dura); return g }
  function sopro(t, tipo, freq, q, pico, dura, ataque = .001) { const s = c.createBufferSource(); s.buffer = chiado; s.connect(no(tipo, freq, q)).connect(volume(t, ataque, pico, dura)).connect(mestre); s.start(t, random() * 1.5, dura + ataque + .05) }
  function tom(t, de, ate, pico, dura, tipo = 'sine', ataque = .002) { const o = c.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(de, t); if (ate != de) o.frequency.exponentialRampToValueAtTime(ate, t + dura); o.connect(volume(t, ataque, pico, dura)).connect(mestre); o.start(t); o.stop(t + dura + .1) }

  const SONS = {
    tecla(t, f) { sopro(t, 'bandpass', 2100 + random() * 300, 3, .10 * f, .022) },
    abre(t, f) { sopro(t, 'bandpass', 900 + random() * 120, 1.4, .30 * f, .045); tom(t, 210, 140, .16 * f, .07); sopro(t + .05, 'bandpass', 2600, 2, .10 * f, .03) }, // a caixinha de plástico
    volta(t, f) { sopro(t, 'bandpass', 640, 1.4, .24 * f, .05); tom(t, 150, 110, .13 * f, .07) },
    clique(t, f) { sopro(t, 'bandpass', 3100, 1.6, .42 * f, .014); tom(t, 190, 120, .18 * f, .04); sopro(t + .055, 'bandpass', 2300, 1.6, .20 * f, .016) }, // o interruptor
    liga(t) { sopro(t, 'bandpass', 1500, 1, .30, .02); tom(t + .01, 92, 48, .42, .42); sopro(t + .04, 'highpass', 2600, .4, .085, .75, .05); tom(t + .03, 118, 59, .10, .7, 'triangle', .05) }, // o tubo carregando
    desliga(t) { sopro(t, 'bandpass', 1700, 1, .26, .02); tom(t, 720, 60, .10, .14); tom(t, 80, 46, .26, .22) },
    sino(t, f) { const b = 2080 * (1 + (random() - .5) * .012); [[1, 1, 2.6], [2.74, .42, 1.3], [5.31, .20, .55], [1.007, .5, 2.2]].forEach(([m, a, d]) => tom(t, b * m, b * m, .13 * f * a, d * (.6 + .5 * f), 'sine', .003)); sopro(t, 'highpass', 6000, .5, .05 * f, .02) },
    disco(t, f) { sopro(t, 'bandpass', 760 + random() * 260, .8, .16 * f, .07, .012); sopro(t + .05, 'lowpass', 420, .5, .14 * f, .05) }, // a capa de papelão tombando
    agulha(t, f) { tom(t, 96, 52, .30 * f, .12); sopro(t, 'bandpass', 1300, .7, .20 * f, .06); sopro(t + .09, 'bandpass', 2400, .9, .10 * f, .03) },
    ronrona(t) { // o ar entrando e saindo, cortado umas 25 vezes por segundo
      const s = c.createBufferSource(), corta = c.createGain(), o = c.createOscillator(), g = c.createGain(); s.buffer = chiado; s.loop = true; o.type = 'triangle'; o.frequency.setValueAtTime(24, t); const prof = c.createGain(); prof.gain.value = .5; corta.gain.value = .5; o.connect(prof).connect(corta.gain); g.gain.setValueAtTime(.0001, t);
      for (let k = 0; k < 4; k++) { const a = t + k * 1.05; o.frequency.setValueAtTime(k % 2 ? 22.5 : 25.5, a); g.gain.setTargetAtTime(k % 2 ? .75 : 1, a, .12); g.gain.setTargetAtTime(.12, a + .82, .07) } g.gain.setTargetAtTime(.0001, t + 4.1, .14);
      s.connect(no('lowpass', 260, .7)).connect(corta).connect(g).connect(mestre); s.start(t); o.start(t); s.stop(t + 4.9); o.stop(t + 4.9);
    },
  };
  function laco(buffer, filtro, pico) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = buffer; s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(pico, c.currentTime, .25); s.connect(filtro).connect(g).connect(mestre); s.start(); return () => { g.gain.setTargetAtTime(0, c.currentTime, .12); s.stop(c.currentTime + .8) } }

  const api = {
    get mudo() { return mudo }, acorda,
    toca(nome, f = 1) { if (c && !mudo && c.state == 'running') SONS[nome]?.(c.currentTime + .001, f) },
    vitrola(gira) { api.gira = gira; if (!c || mudo) return; if (gira && !disco) disco = laco(estalos, no('highpass', 320, .5), .30); else if (!gira && disco) { disco(); disco = null } }, // só o estalo do disco: a música fica no Last.fm
    ambiente(liga) { api.fundo = liga; if (!c || mudo) return; if (liga && !sala) sala = laco(chiado, no('lowpass', 170, .3), .035); else if (!liga && sala) { sala(); sala = null } },
    alterna() { mudo = !mudo; try { localStorage.mudo = mudo ? 1 : 0 } catch {} if (mudo) { if (c) { mestre.gain.setTargetAtTime(0, c.currentTime, .03); setTimeout(() => mudo && c.suspend(), 250) } } else { acorda(); if (c) { c.resume(); mestre.gain.setTargetAtTime(VOLUME, c.currentTime, .05); setTimeout(() => { api.vitrola(api.gira); api.ambiente(api.fundo) }, 60) } } return !mudo },
    teste: DEV && { get c() { return c }, pico() { if (!c) return -1; const d = new Float32Array(mede.fftSize); mede.getFloatTimeDomainData(d); return d.reduce((m, v) => Math.max(m, Math.abs(v)), 0) } },
  };
  document.addEventListener('visibilitychange', () => { if (c && !mudo) document.hidden ? c.suspend() : c.resume() });
  return api;
}
