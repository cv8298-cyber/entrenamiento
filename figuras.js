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
  const F = {
    'flexion-pared': { cara: -1, rod: [-1, 0], codo: [.3, -1], prop: 'pared', px: -45,
      A: { c: [21, 81], t: 104, p: [40, 5], f: 180, m: [-41, 122] }, B: { c: [4.6, 74.5], t: 117, p: [40, 5], f: 180, m: [-41, 118] } },
    'flexion-inclinada': { cara: -1, rod: [0, -1], codo: [1, .3], prop: 'mesa', px: [-64, -14], ph: 47,
      A: { c: [23, 65], t: 135, p: [78, 12], f: -112, m: [-31, 52] }, B: { c: [9, 47], t: 152, p: [78, 12], f: -104, m: [-31, 52] } },
    'flexion-rodillas': { cara: -1, rod: [0, -1], codo: [1, .4],
      A: { c: [2, 27.4], t: 148, p: [70, 26], f: 15, m: [-41, 4] }, B: { c: [-3.6, 14], t: 171, p: [70, 26], f: 15, m: [-41, 4] } },
    'flexion-completa': { cara: -1, rod: [0, -1], codo: [1, .4],
      A: { c: [4.3, 38], t: 161, p: [78, 13], f: -98, m: [-42, 4] }, B: { c: [.2, 17], t: 176.5, p: [78, 13], f: -92, m: [-42, 4] } },
    'flexion-pies': { cara: -1, rod: [0, -1], codo: [1, .5], prop: 'mesa', px: [62, 104], ph: 37,
      A: { c: [0, 52], t: 178, p: [78, 51], f: -92, m: [-46, 4] }, B: { c: [2.6, 32], t: 193, p: [78, 51], f: -88, m: [-46, 4] } },
    'flexion-vertical': { cara: 1, rod: [-1, 0], codo: [-1, .2], prop: 'pared', px: 21, n: 14,
      A: { c: [4, 104], t: 266, p: [12, 182], f: 100, m: [-2, 5] }, B: { c: [4, 83], t: 262, p: [12, 160], f: 100, m: [-2, 5] } },

    'remo-barra': { cara: 1, rod: [0, 1], codo: [.6, -1], prop: 'marco', px: [-64, -20], ph: 80,
      A: { c: [3, 21], t: 170.9, p: [80, 9], f: 78, m: [-43, 79] }, B: { c: [9.5, 42], t: 154.6, p: [80, 9], f: 78, m: [-43, 79] } },
    'colgado': { cara: 1, rod: [1, 0], codo: [1, -.2], prop: 'barra', ph: 190, iso: 1,
      A: { c: [-3, 91], t: 87, p: { a: -96, l: 76 }, f: -55, m: [0, 189] }, B: { c: [3, 91], t: 93, p: { a: -91, l: 76 }, f: -55, m: [0, 189] } },
    'dominada-negativa': { cara: 1, rod: [1, 0], codo: [.5, -1], prop: 'barra', ph: 190, baja: 1,
      A: { c: [-10, 128], t: 88, p: { a: -108, l: 73 }, f: -50, m: [5, 189] }, B: { c: [0, 91], t: 89, p: { a: -98, l: 75 }, f: -55, m: [5, 189] } },
    'dominada': { cara: 1, rod: [1, 0], codo: [.5, -1], prop: 'barra', ph: 190,
      A: { c: [0, 91], t: 89, p: { a: -98, l: 75 }, f: -55, m: [5, 189] }, B: { c: [-10, 128], t: 88, p: { a: -108, l: 73 }, f: -50, m: [5, 189] } },

    'sentadilla': { cara: 1, rod: [1, .3], codo: [0, -1],
      A: { c: [0, 82], t: 88, p: [0, 5], f: 0, m: { b: [-78, -66] } }, B: { c: [-23, 37], t: 60, p: [0, 5], f: 0, m: { b: [-6, 14] } } },
    'zancada': { cara: 1, rod: [1, .2], rod2: [.5, -1], codo: [-1, 0],
      A: { c: [0, 77], t: 89, p: [30, 5], f: 0, p2: [-38, 11], f2: -48, m: { b: [-96, -78] } }, B: { c: [-2, 45], t: 88, p: [30, 5], f: 0, p2: [-40, 13], f2: -58, m: { b: [-96, -70] } } },
    'sentadilla-bulgara': { cara: 1, rod: [1, .2], rod2: [.2, -1], codo: [-1, 0], prop: 'mesa', px: [-72, -38], ph: 34,
      A: { c: [0, 77], t: 86, p: [22, 5], f: 0, p2: [-46, 43], f2: 200, m: { b: [-96, -70] } }, B: { c: [-6, 47], t: 74, p: [22, 5], f: 0, p2: [-46, 43], f2: 200, m: { b: [-96, -60] } } },
    'sentadilla-una': { cara: 1, rod: [1, .3], rod2: [0, 1], codo: [0, -1],
      A: { c: [0, 82], t: 88, p: [0, 5], f: 0, p2: { a: -72, l: 76 }, f2: 25, m: { b: [-60, -40] } }, B: { c: [-21, 35], t: 58, p: [0, 5], f: 0, p2: { a: -8, l: 77 }, f2: 72, m: { b: [-4, 8] } } },

    'plancha-rodillas': { cara: -1, rod: [0, -1], codo: [.6, -1], iso: 1,
      A: { c: [0, 24], t: 171.6, p: [70, 25], f: 15, m: [-71, 5] }, B: { c: [0, 26.5], t: 173.5, p: [70, 25], f: 15, m: [-71, 5] } },
    'plancha': { cara: -1, rod: [0, -1], codo: [.6, -1], iso: 1,
      A: { c: [0, 28], t: 176, p: [77, 13], f: -95, m: [-71, 5] }, B: { c: [0, 31], t: 179, p: [77, 13], f: -95, m: [-71, 5] } },
    'elevacion-piernas': { cara: 1, rod: [0, 1], codo: [0, -1],
      A: { c: [0, 11], t: 180, p: { a: 3, l: 78 }, fr: 78, m: { b: [-4, -3] } }, B: { c: [0, 11], t: 180, p: { a: 84, l: 78 }, fr: 78, m: { b: [-4, -3] } } },
    'navaja': { cara: 1, rod: [0, 1], codo: [0, -1],
      A: { c: [0, 11], t: 178, p: { a: 4, l: 78 }, fr: 70, m: { b: [172, 176] } }, B: { c: [0, 11], t: 126, p: { a: 54, l: 78 }, fr: 70, m: { b: [16, 20] } } },

    'press-piso': { cara: 1, rod: [0, 1], codo: [1, -.6], pesa: 1,
      A: { c: [0, 11], t: 180, p: [42, 5], f: 0, m: { b: [-6, 88] } }, B: { c: [0, 11], t: 180, p: [42, 5], f: 0, m: { b: [86, 90] } } },
    'remo-mancuerna': { cara: 1, rod: [1, .2], codo: [-1, 1], pesa: 1,
      A: { c: [-14, 73], t: 27, p: [0, 5], f: 0, m: { b: [-90, -90] } }, B: { c: [-14, 73], t: 27, p: [0, 5], f: 0, m: { b: [-196, -86] } } },
    'curl': { cara: 1, rod: [1, 0], codo: [-1, 0], pesa: 1,
      A: { c: [0, 83], t: 89, p: [0, 5], f: 0, m: { b: [-92, -84] } }, B: { c: [0, 83], t: 90, p: [0, 5], f: 0, m: { b: [-84, 62] } } },
    'press-hombro': { cara: 1, rod: [1, 0], codo: [1, 0], pesa: 1,
      A: { c: [0, 83], t: 90, p: [0, 5], f: 0, m: { b: [-42, 98] } }, B: { c: [0, 83], t: 90, p: [0, 5], f: 0, m: { b: [84, 90] } } },
    'sentadilla-copa': { cara: 1, rod: [1, .3], codo: [0, -1], pesa: 2,
      A: { c: [0, 82], t: 88, p: [0, 5], f: 0, m: { b: [-68, 48] } }, B: { c: [-22, 38], t: 66, p: [0, 5], f: 0, m: { b: [-74, 42] } } },
    'peso-muerto': { cara: 1, rod: [1, .2], codo: [-1, 0], pesa: 1,
      A: { c: [0, 83], t: 89, p: [0, 5], f: 0, m: { b: [-84, -80] } }, B: { c: [-25, 72], t: 14, p: [0, 5], f: 0, m: { b: [-104, -98] } } }
  };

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
  /* Esqueleto en el punto t (0 = inicio, 1 = final). */
  function esqueleto(id, t) {
    const e = F[id], q = {}; for (const k in e.A) q[k] = entre(e.A[k], e.B[k], t);
    const cadera = q.c, u = polar(q.t, 1), hombro = mas(cadera, [u[0] * L.torso, u[1] * L.torso]);
    const frente = e.cara > 0 ? [u[1], -u[0]] : [-u[1], u[0]];
    const pierna = (d, f, fr, pref) => {
      const r = doblez(cadera, punto(d, cadera), L.muslo, L.pierna, pref);
      const ang = fr !== undefined ? Math.atan2(r.fin[1] - r.medio[1], r.fin[0] - r.medio[0]) / RAD + fr : f;
      return { rodilla: r.medio, tobillo: r.fin, pie: ang };
    };
    const cerca = pierna(q.p, q.f, q.fr, e.rod);
    const lejos = q.p2 ? pierna(q.p2, q.f2, undefined, e.rod2 || e.rod) : cerca;
    const b = brazo(q.m, hombro, e.codo);
    const an = q.t + (e.n || 0), nu = polar(an, 1), nf = e.cara > 0 ? [nu[1], -nu[0]] : [-nu[1], nu[0]];
    return { cadera, hombro, u, frente, cerca, lejos, codo: b.medio, mano: b.fin, nu, nf, dosPiernas: !!q.p2 };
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
  function brazoD(g, e, T, des) {
    const h = mas(e.hombro, des), c = mas(e.codo, des), m = mas(e.mano, des);
    segmento(g, h, c, BRAZO, T.piel, e.frente); segmento(g, c, m, ANTE, T.piel, e.frente);
    g.beginPath(); g.arc(m[0], m[1], 3.7, 0, 7); g.fillStyle = T.piel[1]; g.fill();
    segmento(g, h, c, MANGA, T.playera, e.frente);
    return m;
  }
  function torsoD(g, e) {
    const u = e.u, f = e.frente, p = (s, w) => [e.cadera[0] + u[0] * s + f[0] * w, e.cadera[1] + u[1] * s + f[1] * w];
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
  function pesaD(g, m, de) {
    g.save(); g.translate(m[0], m[1]); if (de === 2) g.rotate(Math.PI / 2);
    g.fillStyle = TONO.metalOscuro; g.fillRect(-7, -1.4, 14, 2.8);
    [[-1, '#59616F'], [1, '#3C434F']].forEach(([s, c]) => { g.fillStyle = c; caja(g, s > 0 ? 4.4 : -10.4, -6.4, 6, 12.8, 1.8); g.fill(); }); g.restore();
  }
  function caja(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function utileria(g, e) {
    g.fillStyle = TONO.metal;
    if (e.prop === 'pared') { caja(g, e.px - 1.8, 0, 3.6, e.cara > 0 ? 190 : 158, 1.6); g.fill(); }
    if (e.prop === 'mesa') { const [a, b] = e.px; [a + 7, b - 11].forEach(x => { g.fillStyle = TONO.metalOscuro; caja(g, x, 0, 4.6, e.ph - 2, 1.4); g.fill(); }); g.fillStyle = TONO.metal; caja(g, a, e.ph - 4.4, b - a, 5, 2.2); g.fill(); }
    if (e.prop === 'marco') { const [a, b] = e.px; [a, b - 4].forEach(x => { caja(g, x, 0, 4, e.ph, 1.4); g.fill(); }); caja(g, a - 2, e.ph - 2, b - a + 4, 4.2, 2); g.fill(); }
    if (e.prop === 'barra') { caja(g, -46, e.ph - 1.8, 92, 3.8, 1.9); g.fill(); }
  }

  const cajas = {};
  function encuadre(id) {
    if (cajas[id]) return cajas[id];
    let x0 = 1e9, x1 = -1e9, y1 = 0; const e = F[id];
    for (let i = 0; i <= 10; i++) {
      const s = esqueleto(id, i / 10), cab = mas(s.hombro, [s.nu[0] * 24, s.nu[1] * 24]);
      [[s.cadera, 12], [s.hombro, 13], [cab, 14], [s.codo, 7], [s.mano, e.pesa ? 12 : 6], [s.cerca.rodilla, 8], [s.cerca.tobillo, 15], [s.lejos.rodilla, 8], [s.lejos.tobillo, 15]]
        .forEach(([p, r]) => { x0 = Math.min(x0, p[0] - r); x1 = Math.max(x1, p[0] + r); y1 = Math.max(y1, p[1] + r); });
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
    const e = F[id], s = esqueleto(id, t), enAire = e.prop === 'barra';
    g.fillStyle = TONO.piso; caja(g, c.x0 + 3, -1.8, c.x1 - c.x0 - 6, 2, 1); g.fill();
    const xs = [s.cadera[0], s.hombro[0], s.cerca.tobillo[0], s.mano[0]], cx = (Math.min(...xs) + Math.max(...xs)) / 2, rx = (Math.max(...xs) - Math.min(...xs)) / 2 + 12;
    g.beginPath(); g.ellipse(cx, -.8, rx, 2.4, 0, 0, 7); g.fillStyle = enAire ? 'rgba(90,102,122,.16)' : 'rgba(90,102,122,.3)'; g.fill();
    utileria(g, e); g.globalAlpha = alfa === undefined ? 1 : alfa;
    const T2 = LEJOS, al = [e.cara * 2.4, 1.2];
    if (e.pesa) pesaD(g, brazoD(g, s, T2, al), e.pesa); else brazoD(g, s, T2, al);
    if (s.dosPiernas) piernaD(g, s, s.lejos, T2);
    else { g.save(); g.translate(al[0], 1); piernaD(g, s, s.lejos, T2); g.restore(); }
    torsoD(g, s); cabezaD(g, s); piernaD(g, s, s.cerca, TONO);
    if (e.pesa) pesaD(g, [s.mano[0], s.mano[1]], e.pesa);
    brazoD(g, s, TONO, [0, 0]);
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
  const api = { F, L, esqueleto, encuadre, pinta, fase };
  if (typeof module === 'object' && module.exports) module.exports = api; else raiz.Figuras = api;
})(typeof window === 'object' ? window : globalThis);
