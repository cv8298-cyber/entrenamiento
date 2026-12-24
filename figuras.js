/* Figuras de Entrenamiento: esqueleto con largos fijos, dos posturas por ejercicio y paso continuo entre ellas.
   Coordenadas: y hacia arriba, piso en 0. Dibujo propio; no usa fotos ni bibliotecas ajenas. */
(function (raiz) {
  'use strict';
  const L = { muslo: 40, pierna: 39, torso: 48, brazo: 27, antebrazo: 25, cuello: 9, pie: 15 };
  const RAD = Math.PI / 180;
  const polar = (a, r) => [Math.cos(a * RAD) * r, Math.sin(a * RAD) * r];
  const mas = (p, q) => [p[0] + q[0], p[1] + q[1]];
  const mezcla = (a, b, t) => typeof a === 'number' ? a + (b - a) * t : a.map((v, i) => v + (b[i] - v) * t);

  /* Codo o rodilla: de los dos dobleces posibles se toma el que mira hacia «pref». */
  function doblez(o, d, l1, l2, pref) {
    let dx = d[0] - o[0], dy = d[1] - o[1], r = Math.hypot(dx, dy) || 0.001;
    const tope = l1 + l2 - 0.05, minimo = Math.abs(l1 - l2) + 0.05, k = Math.max(minimo, Math.min(tope, r));
    if (k !== r) { dx *= k / r; dy *= k / r; r = k; }
    const a = (l1 * l1 - l2 * l2 + r * r) / (2 * r), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const ux = dx / r, uy = dy / r, s = (-uy * pref[0] + ux * pref[1]) >= 0 ? 1 : -1;
    return { medio: [o[0] + ux * a - uy * h * s, o[1] + uy * a + ux * h * s], fin: [o[0] + dx, o[1] + dy] };
  }

  /* Cada postura: c cadera · t ángulo del torso · p pie · p2 pie lejano · m mano · f ángulo del pie · n inclinación de la cabeza.
     p y m aceptan: [x,y] fijo, {r:[x,y]} relativo a cadera u hombro, {a,l} polar, {b:[brazo,antebrazo]} en ángulos. */
  const Z = typeof module === 'object' && module.exports ? Object.assign({}, ...['pecho', 'espalda', 'hombro', 'brazo', 'piernas', 'abdomen', 'cuello', 'calentamiento', 'elasticidad', 'cardio'].map(z => { try { return require('./zona-' + z + '.js'); } catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; return {}; } })) : raiz.Zonas;
  const F = {}; for (const z in Z) for (const e of Z[z]) F[e.id] = e.fig;

  function punto(def, base, l) {
    if (Array.isArray(def)) return def;
    if (def.r) return mas(base, def.r);
    if (def.a !== undefined) return mas(base, polar(def.a, def.l));
    return null;
  }
  function entre(a, b, t) {
    if (a === undefined) return undefined;
    if (typeof a === 'number' || Array.isArray(a)) return mezcla(a, b, t);
    const o = {}; for (const k in a) o[k] = mezcla(a[k], b[k], t); return o;
  }
  function brazo(def, hombro, pref) {
    if (def.b) { const codo = mas(hombro, polar(def.b[0], L.brazo)); return { medio: codo, fin: mas(codo, polar(def.b[1], L.antebrazo)) }; }
    return doblez(hombro, punto(def, hombro), L.brazo, L.antebrazo, pref);
  }
  /* Columna: recta, o encorvada k grados de la cintura al cuello. Devuelve el punto y la dirección a la altura s. */
  function columna(cadera, t, k) {
    if (!k) { const u = polar(t, 1); return { en: x => mas(cadera, [u[0] * x, u[1] * x]), dir: () => u }; }
    const ang = x => { const v = Math.max(0, Math.min(1, (x - 6) / 34)); return t + k * v * v * (3 - 2 * v); }, pts = [cadera];
    for (let x = 0; x < 60; x += 2) { const u = polar(ang(x + 1), 2); pts.push(mas(pts[pts.length - 1], u)); }
    return { en: x => { if (x <= 0) { const u = polar(t, 1); return mas(cadera, [u[0] * x, u[1] * x]); } const i = Math.min(29, Math.floor(x / 2)), r = x / 2 - i; return mezcla(pts[i], pts[i + 1], r); }, dir: x => polar(ang(x), 1) };
  }
  const lateral = (u, cara) => cara > 0 ? [u[1], -u[0]] : [-u[1], u[0]];
  const postura = (e, t) => { const q = {}; for (const k in e.A) q[k] = entre(e.A[k], e.B[k], t); return q; };
  /* Esqueleto en el punto t (0 = inicio, 1 = final). */
  function esqueleto(id, t) {
    const e = F[id], q = postura(e, t); if (e.vista) return esqueletoFrente(e, q);
    const cadera = q.c, col = columna(cadera, q.t, q.k || 0), hombro = col.en(L.torso), u = polar(q.t, 1), ua = col.dir(L.torso);
    const frente = lateral(u, e.cara), frenteA = lateral(ua, e.cara);
    const pierna = (d, f, fr, pref) => {
      const r = doblez(cadera, punto(d, cadera), L.muslo, L.pierna, pref);
      const ang = fr !== undefined ? Math.atan2(r.fin[1] - r.medio[1], r.fin[0] - r.medio[0]) / RAD + fr : f;
      return { rodilla: r.medio, tobillo: r.fin, pie: ang };
    };
    const cerca = pierna(q.p, q.f, q.fr, e.rod);
    const lejos = q.p2 ? pierna(q.p2, q.f2, q.fr2, e.rod2 || e.rod) : cerca;
    const b = brazo(q.m, hombro, e.codo), b2 = q.m2 ? brazo(q.m2, hombro, e.codo2 || e.codo) : b;
    const an = q.t + (q.k || 0) + (e.n || 0) + (q.n || 0), nu = polar(an, 1), nf = lateral(nu, e.cara);
    return { cadera, hombro, u, frente, frenteA, col, cerca, lejos, codo: b.medio, mano: b.fin, codo2: b2.medio, mano2: b2.fin, nu, nf, dosPiernas: !!q.p2, dosBrazos: !!q.m2, t };
  }
  /* De frente, de espaldas o desde la cabecera de un banco. Lo que apunta hacia quien mira se acorta con lb, lp y lt. */
  const HF = 15.5, CF = 7.6;
  function esqueletoFrente(e, q) {
    const c = q.c, u = polar(q.t === undefined ? 90 : q.t, 1), lat = [u[1], -u[0]], lt = e.vista === 'cabecera' ? 0 : q.lt || 1, hc = mas(c, [u[0] * L.torso * lt, u[1] * L.torso * lt]);
    const lado = (p, s, w) => mas(p, [lat[0] * s * w, lat[1] * s * w]), espejo = p => { const d = (p[0] - c[0]) * lat[0] + (p[1] - c[1]) * lat[1]; return [p[0] - 2 * d * lat[0], p[1] - 2 * d * lat[1]]; };
    const corto = (l, x, i) => l * (x ? x[i] : 1), pref2 = v => { const d = v[0] * lat[0] + v[1] * lat[1]; return [v[0] - 2 * d * lat[0], v[1] - 2 * d * lat[1]]; };
    const br = (m, lb, h, pref) => { const a = corto(L.brazo, lb, 0), b = corto(L.antebrazo, lb, 1); if (m.b) { const co = mas(h, polar(m.b[0], a)); return { medio: co, fin: mas(co, polar(m.b[1], b)) }; } return doblez(h, punto(m, h), a, b, pref); };
    const pi = (p, lp, k, pref) => { const a = corto(L.muslo, lp, 0), b = corto(L.pierna, lp, 1); if (p.b) { const ro = mas(k, polar(p.b[0], a)); return { medio: ro, fin: mas(ro, polar(p.b[1], b)) }; } return doblez(k, punto(p, k), a, b, pref); };
    const H1 = lado(hc, 1, HF), H2 = lado(hc, -1, HF), C1 = lado(c, 1, CF), C2 = lado(c, -1, CF), ref = r => ({ medio: espejo(r.medio), fin: espejo(r.fin) });
    const b1 = br(q.m, q.lb, H1, e.codo || [1, -1]), b2 = q.m2 ? br(q.m2, q.lb2 || q.lb, H2, e.codo2 || pref2(e.codo || [1, -1])) : ref(b1);
    const p1 = q.p ? pi(q.p, q.lp, C1, e.rod || [1, .1]) : { medio: C1, fin: C1 }, p2 = q.p2 ? pi(q.p2, q.lp2 || q.lp, C2, e.rod2 || pref2(e.rod || [1, .1])) : ref(p1);
    const nu = polar((q.t === undefined ? 90 : q.t) + (e.n || 0) + (q.n || 0), 1);
    return { vista: e.vista, cadera: c, hombro: hc, u, lat, lt, nu, nl: [nu[1], -nu[0]], h1: H1, h2: H2, c1: C1, c2: C2, codo: b1.medio, mano: b1.fin, codo2: b2.medio, mano2: b2.fin, cerca: { rodilla: p1.medio, tobillo: p1.fin }, lejos: { rodilla: p2.medio, tobillo: p2.fin }, piernas: !!q.p };
  }

  /* ---------- Dibujo ---------- */
  const TONO = {
    piel: ['#E3AE84', '#C68A5E', '#AE7449'], playera: ['#4C86E6', '#2A62CC', '#1D4CA8'], short: ['#474C57', '#2E323B', '#1F2229'],
    pelo: '#33231B', tenis: ['#FFFFFF', '#DDE1E7'], metal: '#8F98A6', metalOscuro: '#737C8B', piso: '#D3D8E0'
  };
  const LEJOS = { piel: ['#B87D54', '#A06A43', '#8F5C38'], playera: ['#2558B5', '#1E4A9C', '#173D85'], short: ['#2A2E36', '#20232A', '#16181D'], tenis: ['#D5DAE1', '#BAC1CB'] };

  function curva(g, pts) { // contorno cerrado y suave
    const n = pts.length, m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let i = m(pts[n - 1], pts[0]); g.beginPath(); g.moveTo(i[0], i[1]);
    for (let k = 0; k < n; k++) { const f = m(pts[k], pts[(k + 1) % n]); g.quadraticCurveTo(pts[k][0], pts[k][1], f[0], f[1]); }
    g.closePath();
  }
  /* Segmento con volumen: perfil = [avance, lado de adelante, lado de atrás]. */
  function segmento(g, a, b, perfil, tono, frente) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
    let nx = -uy, ny = ux; if (nx * frente[0] + ny * frente[1] < 0) { nx = -nx; ny = -ny; }
    const x = (s, w) => [a[0] + dx * s + nx * w, a[1] + dy * s + ny * w], pts = [];
    perfil.forEach(p => pts.push(x(p[0], p[1]))); perfil.slice().reverse().forEach(p => pts.push(x(p[0], -p[2])));
    curva(g, pts);
    const w = Math.max(...perfil.map(p => Math.max(p[1], p[2]))), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const s = (nx * -.5 + ny * .86) >= 0 ? 1 : -1; // la luz viene de arriba a la izquierda
    const d = g.createLinearGradient(c[0] + nx * w * s, c[1] + ny * w * s, c[0] - nx * w * s, c[1] - ny * w * s);
    d.addColorStop(0, tono[0]); d.addColorStop(.55, tono[1]); d.addColorStop(1, tono[2]); g.fillStyle = d; g.fill();
  }
  const MUSLO = [[-.12, 5, 6], [0, 9, 9.5], [.3, 9.6, 9.4], [.65, 8, 7.4], [.95, 6.2, 5.6], [1.08, 4, 4]];
  const SHORT = [[-.2, 5, 6], [-.02, 10, 10.6], [.3, 10.6, 10.4], [.62, 9.6, 9], [.68, 7, 7]];
  const PIERNA = [[-.1, 4, 4], [0, 5.9, 5.4], [.28, 5, 7.6], [.6, 4, 5], [.95, 3.3, 3.5], [1.06, 2, 2]];
  const BRAZO = [[-.16, 3.4, 3.4], [0, 6, 6], [.35, 6, 5.6], [.8, 4.6, 4.6], [1.08, 3, 3]];
  const MANGA = [[-.24, 3.6, 3.6], [-.04, 7.2, 7.2], [.3, 7.4, 7], [.58, 6.6, 6.4], [.63, 4, 4]];
  const ANTE = [[-.1, 3, 3], [.04, 4.8, 4.8], [.3, 4.9, 4.9], [.7, 3.7, 3.7], [1, 2.8, 2.8], [1.05, 2, 2]];

  function piernaD(g, e, p, T) {
    segmento(g, e.cadera, p.rodilla, MUSLO, T.piel, e.frente);
    const eje = [p.rodilla[0] - e.cadera[0], p.rodilla[1] - e.cadera[1]], fr = [-eje[1], eje[0]];
    const signo = fr[0] * e.frente[0] + fr[1] * e.frente[1] >= 0 ? 1 : -1;
    segmento(g, p.rodilla, p.tobillo, PIERNA, T.piel, polar(p.pie, 1));
    // tenis
    g.save(); g.translate(p.tobillo[0], p.tobillo[1]); g.rotate(p.pie * RAD);
    const abajo = (() => { const s = [p.tobillo[0] - p.rodilla[0], p.tobillo[1] - p.rodilla[1]], v = [-Math.sin(p.pie * RAD), Math.cos(p.pie * RAD)]; return s[0] * v[0] + s[1] * v[1] <= 0 ? 1 : -1; })();
    g.scale(1, abajo); curva(g, [[-5, 3], [-6, -2], [-5.4, -5], [4, -5], [12, -5], [13, -2.4], [9, 0], [4, 3.6], [0, 4.6]]);
    const d = g.createLinearGradient(0, 4, 0, -5); d.addColorStop(0, T.tenis[0]); d.addColorStop(1, T.tenis[1]); g.fillStyle = d; g.fill();
    g.strokeStyle = '#A9B1BD'; g.lineWidth = .5; g.stroke(); g.restore();
    segmento(g, e.cadera, p.rodilla, SHORT, T.short, [e.frente[0] * 1 + 0 * signo, e.frente[1]]);
  }
  function brazoD(g, e, T, des, otro) {
    const h = mas(e.hombro, des), c = mas(otro ? e.codo2 : e.codo, des), m = mas(otro ? e.mano2 : e.mano, des), fr = e.frenteA;
    segmento(g, h, c, BRAZO, T.piel, fr); segmento(g, c, m, ANTE, T.piel, fr);
    g.beginPath(); g.arc(m[0], m[1], 3.7, 0, 7); g.fillStyle = T.piel[1]; g.fill();
    segmento(g, h, c, MANGA, T.playera, fr);
    return m;
  }
  function torsoD(g, e) {
    const cara = e.frente[0] * e.u[1] - e.frente[1] * e.u[0] > 0 ? 1 : -1, f = e.frenteA, p = (s, w) => { const o = e.col.en(s), v = lateral(e.col.dir(s), cara); return [o[0] + v[0] * w, o[1] + v[1] * w]; };
    // cuello
    const n0 = mas(e.hombro, [e.nu[0] * -2, e.nu[1] * -2]), n1 = mas(e.hombro, [e.nu[0] * 13, e.nu[1] * 13]);
    segmento(g, n0, n1, [[0, 5.4, 5.6], [.5, 4.6, 4.8], [1, 4.4, 4.8]], TONO.piel, f);
    const pinta = (pts, tono) => { curva(g, pts); const a = p(26, 12), b = p(26, -12), izq = f[0] * -.5 + f[1] * .86 >= 0; const d = g.createLinearGradient(...(izq ? a : b), ...(izq ? b : a)); d.addColorStop(0, tono[0]); d.addColorStop(.5, tono[1]); d.addColorStop(1, tono[2]); g.fillStyle = d; g.fill(); };
    pinta([p(-9, 5), p(-3, 10), p(6, 9.6), p(12, 8.8), p(12, -9.4), p(4, -11), p(-5, -10), p(-9, -4)], TONO.short);
    pinta([p(5, 9), p(16, 8.8), p(28, 11), p(38, 12), p(47, 9), p(53, 3), p(53, -4), p(47, -9), p(36, -11), p(22, -8.8), p(10, -9.4), p(5, -8.6), p(4, 0)], TONO.playera);
  }
  function cabezaD(g, e) {
    const c = mas(e.hombro, [e.nu[0] * 21 + e.nf[0] * 2, e.nu[1] * 21 + e.nf[1] * 2]);
    g.save(); g.transform(e.nf[0], e.nf[1], e.nu[0], e.nu[1], c[0], c[1]); // x = hacia la cara, y = hacia la coronilla
    curva(g, [[-8, 5], [-8.6, -2], [-6, -8], [0, -10.4], [5, -11.4], [8.4, -9.6], [8.6, -5.4], [11.2, -2.4], [9.2, .6], [9.4, 5], [7.6, 10], [0, 12], [-6, 10.4]]);
    const d = g.createLinearGradient(9, 6, -8, -8); d.addColorStop(0, TONO.piel[0]); d.addColorStop(.6, '#D39A6F'); d.addColorStop(1, TONO.piel[2]); g.fillStyle = d; g.fill();
    curva(g, [[8.8, 6.4], [9.8, 9.4], [6.4, 13.4], [-1, 14.4], [-8.4, 11.8], [-11, 5], [-10, -2.6], [-7, -7], [-5, -4.6], [-3.4, 1], [-1.4, 4], [1, 5.4], [3, 7.4]]);
    g.fillStyle = TONO.pelo; g.fill();
    g.beginPath(); g.ellipse(-2.2, -1.2, 2, 3, 0, 0, 7); g.fillStyle = '#C98F64'; g.fill();
    g.beginPath(); g.ellipse(6.1, .9, .85, 1.25, 0, 0, 7); g.fillStyle = '#241A15'; g.fill();
    g.strokeStyle = TONO.pelo; g.lineWidth = 1.1; g.lineCap = 'round'; g.beginPath(); g.moveTo(4, 3.9); g.lineTo(8.2, 3.6); g.stroke();
    g.strokeStyle = '#8E4F38'; g.lineWidth = .9; g.beginPath(); g.moveTo(5.2, -6.8); g.lineTo(8, -6.4); g.stroke(); g.restore();
  }
  function pesaD(g, m, de, giro) {
    if (de === 3) return discoD(g, m, 15); if (de === 4) { g.beginPath(); g.arc(m[0], m[1], 6.6, 0, 7); g.fillStyle = '#4A515E'; g.fill(); g.beginPath(); g.arc(m[0], m[1], 3.4, 0, 7); g.fillStyle = '#7B8492'; g.fill(); return; }
    if (de === 5) { g.beginPath(); g.arc(m[0], m[1], 2.6, 0, 7); g.fillStyle = '#2E323B'; g.fill(); return; }
    g.save(); g.translate(m[0], m[1]); g.rotate(giro !== undefined ? giro * RAD : de === 2 ? Math.PI / 2 : 0);
    g.fillStyle = TONO.metalOscuro; g.fillRect(-7, -1.4, 14, 2.8);
    [[-1, '#59616F'], [1, '#3C434F']].forEach(([s, c]) => { g.fillStyle = c; caja(g, s > 0 ? 4.4 : -10.4, -6.4, 6, 12.8, 1.8); g.fill(); }); g.restore();
  }
  function caja(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function discoD(g, m, r) { // disco visto de canto a canto: deja ver la mano
    g.beginPath(); g.arc(m[0], m[1], r, 0, 7); g.fillStyle = 'rgba(74,81,94,.3)'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#4A515E'; g.stroke(); g.beginPath(); g.arc(m[0], m[1], 2.6, 0, 7); g.fillStyle = '#2E323B'; g.fill();
  }
  /* Punto de un objeto: [x,y] fijo · 'mano' y demás articulaciones · {j:'mano', d:[dx,dy]} · {A:[x,y], B:[x,y]} que se mueve con el ejercicio. */
  function lugar(p, s, t) {
    if (Array.isArray(p)) return p; if (typeof p === 'object' && p.A) return mezcla(p.A, p.B, t);
    const j = typeof p === 'string' ? p : p.j, d = typeof p === 'string' ? [0, 0] : p.d || [0, 0];
    const o = { cadera: s.cadera, hombro: s.hombro, codo: s.codo, mano: s.mano, codo2: s.codo2, mano2: s.mano2, rodilla: s.cerca.rodilla, pie: s.cerca.tobillo, rodilla2: s.lejos.rodilla, pie2: s.lejos.tobillo, cabeza: mas(s.hombro, [s.nu[0] * 21, s.nu[1] * 21]) }[j];
    return mas(o, d);
  }
  const palo = (g, a, b, w, color) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineWidth = w; g.lineCap = 'round'; g.strokeStyle = color; g.stroke(); };
  const alarga = (a, b, x) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return [[a[0] - u[0] * x, a[1] - u[1] * x], [b[0] + u[0] * x, b[1] + u[1] * x], u]; };
  const COSAS = {
    banco(g, s, t, x0, x1, h) { [x0 + 8, x1 - 12].forEach(x => { g.fillStyle = TONO.metalOscuro; caja(g, x, 0, 4, h - 4, 1.2); g.fill(); }); g.fillStyle = '#3F4754'; caja(g, x0, h - 6.5, x1 - x0, 6.5, 2.6); g.fill(); },
    caja(g, s, t, x0, x1, h) { g.fillStyle = '#C9CFD9'; caja(g, x0, 0, x1 - x0, h, 2); g.fill(); g.fillStyle = '#AEB6C2'; caja(g, x0, h - 4, x1 - x0, 4, 1.6); g.fill(); },
    cojin(g, s, t, a, b, w) { palo(g, lugar(a, s, t), lugar(b, s, t), w || 6.5, '#3F4754'); },
    tubo(g, s, t, a, b, w) { palo(g, lugar(a, s, t), lugar(b, s, t), w || 3.6, TONO.metal); },
    cable(g, s, t, ...pts) { for (let i = 1; i < pts.length; i++) palo(g, lugar(pts[i - 1], s, t), lugar(pts[i], s, t), 1.2, '#4A515E'); },
    cinta(g, s, t, a, b) { palo(g, lugar(a, s, t), lugar(b, s, t), 2, '#6B7482'); },
    polea(g, s, t, a) { const p = lugar(a, s, t); g.beginPath(); g.arc(p[0], p[1], 4.4, 0, 7); g.fillStyle = TONO.metalOscuro; g.fill(); g.beginPath(); g.arc(p[0], p[1], 1.6, 0, 7); g.fillStyle = '#DDE1E7'; g.fill(); },
    torre(g, s, t, x, h) { g.fillStyle = '#AEB6C2'; caja(g, x - 5.5, 0, 11, h, 2); g.fill(); g.fillStyle = '#6B7482'; for (let i = 0; i < 6; i++) { caja(g, x - 4, 4 + i * 6, 8, 5, .8); g.fill(); } },
    disco(g, s, t, a, r) { discoD(g, lugar(a, s, t), r || 15); },
    rodillo(g, s, t, a, r) { const p = lugar(a, s, t); g.beginPath(); g.arc(p[0], p[1], r || 4.6, 0, 7); g.fillStyle = '#3F4754'; g.fill(); g.beginPath(); g.arc(p[0], p[1], (r || 4.6) * .35, 0, 7); g.fillStyle = '#8F98A6'; g.fill(); },
    anilla(g, s, t, a) { const p = lugar(a, s, t); g.beginPath(); g.arc(p[0], p[1] - 1.5, 6.4, 0, 7); g.lineWidth = 2.4; g.strokeStyle = '#B07A45'; g.stroke(); },
    barraDiscos(g, s, t, a, b, x) { const [p, q, u] = alarga(lugar(a, s, t), lugar(b, s, t), x || 22); palo(g, p, q, 2.6, TONO.metalOscuro); [[p, 1], [q, -1]].forEach(([o, k]) => [[3, 15], [7.5, 11]].forEach(([d, r]) => { const c = [o[0] + u[0] * k * d, o[1] + u[1] * k * d]; palo(g, [c[0] - u[1] * r, c[1] + u[0] * r], [c[0] + u[1] * r, c[1] - u[0] * r], 4, '#4A515E'); })); },
    barraRecta(g, s, t, a, b, x) { const [p, q] = alarga(lugar(a, s, t), lugar(b, s, t), x === undefined ? 8 : x); palo(g, p, q, 3.2, TONO.metalOscuro); },
    pesa(g, s, t, a, giro) { pesaD(g, lugar(a, s, t), 1, giro || 0); },
    placa(g, s, t, a, giro, largo) { const p = lugar(a, s, t), u = polar(giro, (largo || 40) / 2); palo(g, mas(p, u), mas(p, [-u[0], -u[1]]), 5, '#6B7482'); }
  };
  const cosas = (g, lista, s, t) => (lista || []).forEach(c => COSAS[c[0]](g, s, t, ...c.slice(1)));
  function utileria(g, e) {
    g.fillStyle = TONO.metal;
    if (e.prop === 'pared') { caja(g, e.px - 1.8, 0, 3.6, e.cara > 0 ? 190 : 158, 1.6); g.fill(); }
    if (e.prop === 'mesa') { const [a, b] = e.px; [a + 7, b - 11].forEach(x => { g.fillStyle = TONO.metalOscuro; caja(g, x, 0, 4.6, e.ph - 2, 1.4); g.fill(); }); g.fillStyle = TONO.metal; caja(g, a, e.ph - 4.4, b - a, 5, 2.2); g.fill(); }
    if (e.prop === 'marco') { const [a, b] = e.px; [a, b - 4].forEach(x => { caja(g, x, 0, 4, e.ph, 1.4); g.fill(); }); caja(g, a - 2, e.ph - 2, b - a + 4, 4.2, 2); g.fill(); }
    if (e.prop === 'barra') { caja(g, -46, e.ph - 1.8, 92, 3.8, 1.9); g.fill(); }
  }

  /* ---------- Vista de frente ---------- */
  function piernaF(g, e, cad, p, lado, T) {
    const f = [e.lat[0] * lado, e.lat[1] * lado]; segmento(g, cad, p.rodilla, MUSLO, T.piel, f); segmento(g, p.rodilla, p.tobillo, [[-.1, 4, 4], [0, 5.6, 5.4], [.3, 6.4, 6], [.65, 4.4, 4.4], [.95, 3.4, 3.4], [1.06, 2, 2]], T.piel, f);
    const plano = p.tobillo[1] < 9, a = plano ? 0 : Math.atan2(p.tobillo[1] - p.rodilla[1], p.tobillo[0] - p.rodilla[0]) / RAD + 90;
    g.save(); g.translate(p.tobillo[0], p.tobillo[1]); g.rotate(a * RAD); g.scale(lado, 1); curva(g, [[-4.6, 3.4], [4.4, 3.4], [6.4, -1], [8, -5], [2, -5.4], [-4.6, -5], [-5, -1]]);
    const d = g.createLinearGradient(0, 4, 0, -5); d.addColorStop(0, T.tenis[0]); d.addColorStop(1, T.tenis[1]); g.fillStyle = d; g.fill(); g.strokeStyle = '#A9B1BD'; g.lineWidth = .5; g.stroke(); g.restore();
    segmento(g, cad, p.rodilla, SHORT, T.short, f);
  }
  function brazoF(g, e, h, c, m, lado, T) {
    const f = [e.lat[0] * lado, e.lat[1] * lado]; segmento(g, h, c, BRAZO, T.piel, f); segmento(g, c, m, ANTE, T.piel, f); g.beginPath(); g.arc(m[0], m[1], 3.8, 0, 7); g.fillStyle = T.piel[1]; g.fill(); segmento(g, h, c, MANGA, T.playera, f);
  }
  function torsoF(g, e) {
    const u = e.u, l = e.lat, p = (s, w) => { const z = s > 0 ? s * e.lt : s; return [e.cadera[0] + u[0] * z + l[0] * w, e.cadera[1] + u[1] * z + l[1] * w]; };
    segmento(g, mas(e.hombro, [e.nu[0] * -3, e.nu[1] * -3]), mas(e.hombro, [e.nu[0] * 13, e.nu[1] * 13]), [[0, 5.6, 5.6], [.5, 4.8, 4.8], [1, 4.8, 4.8]], TONO.piel, l);
    const pinta = (pts, tono) => { curva(g, pts); const a = p(26, -16), b = p(26, 16), d = g.createLinearGradient(a[0], a[1], b[0], b[1]); d.addColorStop(0, tono[0]); d.addColorStop(.6, tono[1]); d.addColorStop(1, tono[2]); g.fillStyle = d; g.fill(); };
    pinta([p(12, -12), p(2, -14.5), p(-7, -15), p(-10, -6), p(-8, 0), p(-10, 6), p(-7, 15), p(2, 14.5), p(12, 12)], TONO.short);
    pinta([p(4, -12.5), p(16, -11.6), p(30, -14.5), p(40, -16.6), p(48, -16.4), p(52.5, -8), p(52, 0), p(52.5, 8), p(48, 16.4), p(40, 16.6), p(30, 14.5), p(16, 11.6), p(4, 12.5), p(3, 0)], TONO.playera);
  }
  function cabezaF(g, e) {
    const c = mas(e.hombro, [e.nu[0] * 21, e.nu[1] * 21]); g.save(); g.transform(e.nl[0], e.nl[1], e.nu[0], e.nu[1], c[0], c[1]);
    [-1, 1].forEach(k => { g.beginPath(); g.ellipse(k * 8.8, -.6, 1.8, 2.9, 0, 0, 7); g.fillStyle = '#C98F64'; g.fill(); });
    curva(g, [[-8.8, 4], [-8.4, -4], [-5, -10], [0, -11.6], [5, -10], [8.4, -4], [8.8, 4], [6.4, 11], [0, 12.6], [-6.4, 11]]); const d = g.createLinearGradient(-8, 6, 8, -6); d.addColorStop(0, TONO.piel[0]); d.addColorStop(.7, '#D39A6F'); d.addColorStop(1, TONO.piel[1]); g.fillStyle = d; g.fill();
    g.fillStyle = TONO.pelo;
    if (e.vista === 'espalda') { curva(g, [[-9.6, 3], [-8.8, -5], [-4, -8.4], [4, -8.4], [8.8, -5], [9.6, 3], [7, 12.4], [0, 14.6], [-7, 12.4]]); g.fill(); }
    else {
      curva(g, [[-9.4, 2], [-8, 6.4], [-3, 7.6], [4, 6.2], [8, 6.6], [9.4, 2], [10, 7], [6.4, 13.6], [0, 15], [-6.4, 13.6], [-10, 7]]); g.fill();
      [-3.6, 3.6].forEach(x => { g.beginPath(); g.ellipse(x, .8, .95, 1.25, 0, 0, 7); g.fillStyle = '#241A15'; g.fill(); g.strokeStyle = TONO.pelo; g.lineWidth = 1.1; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 1.8, 3.6); g.lineTo(x + 1.8, 3.6); g.stroke(); });
      g.strokeStyle = '#B27A53'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, .4); g.lineTo(.5, -2.6); g.stroke(); g.strokeStyle = '#8E4F38'; g.lineWidth = .9; g.beginPath(); g.moveTo(-2.4, -6.4); g.lineTo(2.4, -6.4); g.stroke();
    }
    g.restore();
  }
  function cuerpoF(g, e, s) {
    const brazos = () => { brazoF(g, s, s.h2, s.codo2, s.mano2, -1, TONO); brazoF(g, s, s.h1, s.codo, s.mano, 1, TONO); };
    if (e.vista === 'cabecera') { // acostado: se ve la coronilla; hombros y pecho de canto
      const c = s.cadera, h = c[1]; [-1, 1].forEach(k => { const r = [c[0] + k * 15, h + 1], t = [c[0] + k * 17, 5]; piernaF(g, s, [c[0] + k * 9, h + 2], { rodilla: r, tobillo: t }, k, LEJOS); });
      curva(g, [[c[0] - 18, h - 1], [c[0] - 14, h - 8], [c[0], h - 9], [c[0] + 14, h - 8], [c[0] + 18, h - 1], [c[0] + 14, h + 9], [c[0], h + 12], [c[0] - 14, h + 9]]); const d = g.createLinearGradient(c[0], h + 12, c[0], h - 9); d.addColorStop(0, TONO.playera[0]); d.addColorStop(1, TONO.playera[2]); g.fillStyle = d; g.fill();
      brazos(); curva(g, [[c[0] - 8, h - 3], [c[0] - 6, h + 9], [c[0] - 1.6, h + 11], [c[0], h + 14], [c[0] + 1.6, h + 11], [c[0] + 6, h + 9], [c[0] + 8, h - 3], [c[0], h - 8]]); g.fillStyle = TONO.piel[0]; g.fill();
      g.beginPath(); g.ellipse(c[0], h - .5, 9.6, 8.6, 0, 0, 7); g.fillStyle = TONO.pelo; g.fill(); return;
    }
    if (e.brazosAtras) brazos(); if (s.piernas) { piernaF(g, s, s.c2, s.lejos, -1, TONO); piernaF(g, s, s.c1, s.cerca, 1, TONO); }
    torsoF(g, s); cosas(g, e.medio, s, s.t); if (e.vista === 'espalda') { if (!e.brazosAtras) brazos(); cabezaF(g, s); } else { cabezaF(g, s); if (!e.brazosAtras) brazos(); }
  }

  const cajas = {};
  function encuadre(id) {
    if (cajas[id]) return cajas[id];
    let x0 = 1e9, x1 = -1e9, y1 = 0; const e = F[id];
    for (let i = 0; i <= 10; i++) {
      const s = esqueleto(id, i / 10), cab = mas(s.hombro, [s.nu[0] * 24, s.nu[1] * 24]);
      [[s.cadera, 12], [s.hombro, 13], [cab, 14], [s.codo, 7], [s.mano, e.pesa ? 12 : 6], [s.cerca.rodilla, 8], [s.cerca.tobillo, 15], [s.lejos.rodilla, 8], [s.lejos.tobillo, 15], [s.codo2 || s.codo, 7], [s.mano2 || s.mano, e.pesa ? 12 : 6]]
        .forEach(([p, r]) => { x0 = Math.min(x0, p[0] - r); x1 = Math.max(x1, p[0] + r); y1 = Math.max(y1, p[1] + r); });
    }
    for (const c of [...(e.atras || []), ...(e.frente || [])]) for (const i of [0, 5, 10]) { // los objetos también caben en el cuadro
      const s = esqueleto(id, i / 10), v = (p, r) => { x0 = Math.min(x0, p[0] - r); x1 = Math.max(x1, p[0] + r); y1 = Math.max(y1, p[1] + r); };
      if (c[0] === 'banco' || c[0] === 'caja') { v([c[1], c[3]], 2); v([c[2], c[3]], 2); } else if (c[0] === 'torre') v([c[1], c[2]], 6);
      else c.slice(1).forEach(p => { if (p !== undefined && typeof p !== 'number') v(lugar(p, s, i / 10), c[0] === 'barraDiscos' ? 24 : c[0] === 'barraRecta' ? 10 : c[0] === 'disco' ? 17 : c[0] === 'placa' ? 12 : 5); });
    }
    if (Array.isArray(e.px)) { x0 = Math.min(x0, e.px[0] - 4); x1 = Math.max(x1, e.px[1] + 4); } else if (e.px !== undefined) { x0 = Math.min(x0, e.px - 5); x1 = Math.max(x1, e.px + 5); }
    if (e.prop === 'barra') { x0 = Math.min(x0, -50); x1 = Math.max(x1, 50); }
    return cajas[id] = { x0: x0 - 8, x1: x1 + 8, y0: -9, y1: y1 + 5 };
  }

  /* Pinta la figura en un canvas de w × h puntos. */
  function pinta(canvas, id, t, alfa) {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h || !F[id]) return;
    const dpr = Math.min(3, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1), W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const g = canvas.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    const c = encuadre(id), k = Math.min(W / (c.x1 - c.x0), H / (c.y1 - c.y0));
    g.setTransform(k, 0, 0, -k, W / 2 - k * (c.x0 + c.x1) / 2, H / 2 + k * (c.y0 + c.y1) / 2);
    const e = F[id], s = esqueleto(id, t), enAire = e.prop === 'barra' || e.aire;
    g.fillStyle = TONO.piso; caja(g, c.x0 + 3, -1.8, c.x1 - c.x0 - 6, 2, 1); g.fill();
    const xs = [s.cadera[0], s.hombro[0], s.cerca.tobillo[0], s.mano[0]], cx = (Math.min(...xs) + Math.max(...xs)) / 2, rx = (Math.max(...xs) - Math.min(...xs)) / 2 + 12;
    g.beginPath(); g.ellipse(cx, -.8, rx, 2.4, 0, 0, 7); g.fillStyle = enAire ? 'rgba(90,102,122,.16)' : 'rgba(90,102,122,.3)'; g.fill();
    utileria(g, e); cosas(g, e.atras, s, t); g.globalAlpha = alfa === undefined ? 1 : alfa;
    if (e.vista) { s.t = t; cuerpoF(g, e, s); if (e.pesa) { pesaD(g, s.mano2, e.pesa, e.giro === undefined ? undefined : -e.giro); pesaD(g, s.mano, e.pesa, e.giro); } cosas(g, e.frente, s, t); g.globalAlpha = 1; return; }
    const T2 = LEJOS, al = [e.cara * 2.4, 1.2], unSolo = e.pesa === 3 || e.una; // la barra se dibuja una vez; «una» = pesa sólo en la mano cercana
    if (e.pesa && !unSolo) pesaD(g, brazoD(g, s, T2, al, 1), e.pesa); else brazoD(g, s, T2, al, 1);
    if (s.dosPiernas) piernaD(g, s, s.lejos, T2);
    else { g.save(); g.translate(al[0], 1); piernaD(g, s, s.lejos, T2); g.restore(); }
    torsoD(g, s); cosas(g, e.medio, s, t); cabezaD(g, s); piernaD(g, s, s.cerca, TONO);
    if (e.pesa && e.pesa !== 3) pesaD(g, [s.mano[0], s.mano[1]], e.pesa);
    brazoD(g, s, TONO, [0, 0]); if (e.pesa === 3) pesaD(g, s.mano, 3); cosas(g, e.frente, s, t);
    g.globalAlpha = 1;
  }
  const suave = x => x * x * (3 - 2 * x);
  /* Reloj de la figura: baja en 2 s, pausa breve y regresa. La negativa sólo baja: arriba reaparece, no se ve subir. */
  function fase(id, ms) {
    const e = F[id];
    if (e.iso) return { t: (1 - Math.cos(ms / 1500 * Math.PI)) / 2, a: 1 };
    if (e.baja) { const x = ms % 5200; if (x < 500) return { t: 0, a: Math.min(1, x / 350) }; if (x < 4300) return { t: suave((x - 500) / 3800), a: 1 }; return { t: 1, a: x < 4800 ? 1 : Math.max(0, 1 - (x - 4800) / 350) }; }
    const x = ms % 4000; if (x < 1700) return { t: suave(x / 1700), a: 1 }; if (x < 2050) return { t: 1, a: 1 }; if (x < 3600) return { t: 1 - suave((x - 2050) / 1550), a: 1 }; return { t: 0, a: 1 };
  }
  const api = { F, L, esqueleto, encuadre, pinta, fase, lugar };
  if (typeof module === 'object' && module.exports) module.exports = api; else raiz.Figuras = api;
})(typeof window === 'object' ? window : globalThis);
