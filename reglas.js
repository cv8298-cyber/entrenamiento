/* Reglas de Entrenamiento: catálogo, niveles, armado de rutinas y lectura del cuadro de texto. Todo local, sin IA ni internet. */
(function (raiz) {
  'use strict';
  const FAMILIAS = ['Empuje', 'Jalón', 'Piernas', 'Abdomen'];
  const ZONAS = ['Cuerpo completo', 'Pecho', 'Espalda', 'Hombro', 'Brazo', 'Piernas', 'Abdomen'];
  const E = (id, nombre, familia, nivel, zonas, mas, equipo, reps, clave, pasos) => ({ id, nombre, familia, nivel, zonas, mas, equipo, series: 3, clave, pasos, ...reps });
  const r = n => ({ reps: n }), s = n => ({ seg: n }), l = n => ({ reps: n, lado: true });
  const CAT = [
    E('flexion-pared', 'Flexión en pared', 'Empuje', 1, ['Pecho'], ['Brazo', 'Hombro'], '', r(12), 'Cuerpo recto. Baja en 2 segundos.', ['Manos en la pared, a la altura del pecho.', 'Cuerpo recto de cabeza a talones.', 'Acerca el pecho en 2 segundos y empuja.']),
    E('flexion-inclinada', 'Flexión inclinada', 'Empuje', 2, ['Pecho'], ['Brazo', 'Hombro'], '', r(10), 'Cuerpo recto. Baja en 2 segundos.', ['Manos en el borde de una mesa firme, un poco más abiertas que los hombros.', 'Cuerpo recto de cabeza a talones.', 'Baja en 2 segundos y sube.']),
    E('flexion-rodillas', 'Flexión de rodillas', 'Empuje', 3, ['Pecho'], ['Brazo', 'Hombro'], '', r(10), 'Recto de cabeza a rodillas.', ['Rodillas en el piso y manos bajo los hombros.', 'Cadera alineada; no la dejes caer.', 'Baja en 2 segundos y sube.']),
    E('flexion-completa', 'Flexión completa', 'Empuje', 4, ['Pecho'], ['Brazo', 'Hombro'], '', r(8), 'Aprieta abdomen y glúteos.', ['Manos bajo los hombros y puntas de los pies apoyadas.', 'Cuerpo recto de cabeza a talones.', 'Baja el pecho casi al piso y sube.']),
    E('flexion-pies', 'Flexión con pies elevados', 'Empuje', 5, ['Pecho', 'Hombro'], ['Brazo'], '', r(8), 'No arquees la espalda.', ['Pies en una banca o silla firme.', 'Manos bajo los hombros, cuerpo recto.', 'Baja en 2 segundos y sube.']),
    E('flexion-vertical', 'Flexión vertical en pared', 'Empuje', 6, ['Hombro'], ['Brazo', 'Pecho'], '', r(5), 'Baja despacio, sin golpear la cabeza.', ['Parado de manos, con los talones en la pared.', 'Abdomen apretado y mirada entre las manos.', 'Baja despacio hasta casi tocar el piso y empuja.']),
    E('remo-barra', 'Remo bajo barra', 'Jalón', 1, ['Espalda'], ['Brazo'], 'barra', r(8), 'Lleva el pecho a la barra.', ['Cuelga bajo una barra baja, con los talones en el piso.', 'Cuerpo recto de cabeza a talones.', 'Jala hasta acercar el pecho y baja despacio.']),
    E('colgado', 'Colgado en barra', 'Jalón', 2, ['Espalda'], ['Brazo'], 'barra', s(20), 'Hombros activos; respira.', ['Toma la barra con las manos al ancho de los hombros.', 'Baja los hombros, lejos de las orejas.', 'Aguanta colgado sin balancearte.']),
    E('dominada-negativa', 'Dominada negativa', 'Jalón', 3, ['Espalda'], ['Brazo'], 'barra', r(4), 'Sólo la bajada, en 4 segundos.', ['Sube con ayuda de una silla: barbilla sobre la barra.', 'Suelta los pies y baja en 4 segundos.', 'Vuelve a subir con la silla.']),
    E('dominada', 'Dominada', 'Jalón', 4, ['Espalda'], ['Brazo'], 'barra', r(5), 'Sin impulso. Baja completo.', ['Cuelga con los brazos estirados.', 'Jala hasta pasar la barbilla sobre la barra.', 'Baja despacio hasta estirar los brazos.']),
    E('sentadilla', 'Sentadilla', 'Piernas', 1, ['Piernas'], [], '', r(15), 'Pecho arriba y talones en el piso.', ['Pies al ancho de los hombros.', 'Lleva la cadera atrás, como si te sentaras.', 'Baja en 2 segundos y sube.']),
    E('zancada', 'Zancada', 'Piernas', 2, ['Piernas'], [], '', l(8), 'Torso derecho. Cambia de lado.', ['Da un paso largo al frente.', 'Baja hasta que la rodilla de atrás casi toque el piso.', 'Sube empujando con el talón de adelante.']),
    E('sentadilla-bulgara', 'Sentadilla búlgara', 'Piernas', 3, ['Piernas'], [], '', l(8), 'El peso va en la pierna de adelante.', ['Empeine de atrás sobre una silla firme.', 'Baja derecho en 2 segundos.', 'Sube con el talón de adelante.']),
    E('sentadilla-una', 'Sentadilla a una pierna', 'Piernas', 4, ['Piernas'], [], '', l(5), 'Baja lento; apóyate si lo necesitas.', ['De pie en una pierna, con la otra al frente.', 'Baja despacio con los brazos al frente.', 'Sube sin apoyar el otro pie.']),
    E('plancha-rodillas', 'Plancha de rodillas', 'Abdomen', 1, ['Abdomen'], [], '', s(25), 'Cadera alineada; respira.', ['Antebrazos y rodillas en el piso.', 'Recto de cabeza a rodillas.', 'Aprieta el abdomen y aguanta.']),
    E('plancha', 'Plancha', 'Abdomen', 2, ['Abdomen'], [], '', s(30), 'No dejes caer la cadera.', ['Antebrazos y puntas de los pies en el piso.', 'Recto de cabeza a talones.', 'Aprieta abdomen y glúteos, y aguanta.']),
    E('elevacion-piernas', 'Elevación de piernas', 'Abdomen', 3, ['Abdomen'], [], '', r(10), 'Espalda baja pegada al piso.', ['Acostado boca arriba, con los brazos a los lados.', 'Sube las piernas juntas hasta la vertical.', 'Baja en 2 segundos, sin tocar el piso.']),
    E('navaja', 'Navaja', 'Abdomen', 4, ['Abdomen'], [], '', r(8), 'Sube y baja con control.', ['Acostado, con brazos y piernas estirados.', 'Sube torso y piernas al mismo tiempo.', 'Toca hacia tus pies y baja despacio.']),
    E('press-piso', 'Press en piso', 'Pesas', 0, ['Pecho'], ['Brazo'], 'mancuernas', r(10), 'Los codos tocan suave el piso.', ['Acostado, con las rodillas dobladas.', 'Mancuernas sobre los codos.', 'Empuja hasta estirar los brazos y baja en 2 segundos.']),
    E('remo-mancuerna', 'Remo con mancuernas', 'Pesas', 0, ['Espalda'], ['Brazo'], 'mancuernas', r(10), 'Espalda recta; codos hacia atrás.', ['Rodillas suaves y torso inclinado.', 'Lleva las mancuernas a la cintura.', 'Baja en 2 segundos.']),
    E('curl', 'Curl de bíceps', 'Pesas', 0, ['Brazo'], [], 'mancuernas', r(12), 'Codos quietos, junto al cuerpo.', ['De pie, con los brazos estirados.', 'Sube las mancuernas sin mover los codos.', 'Baja en 2 segundos.']),
    E('press-hombro', 'Press de hombro', 'Pesas', 0, ['Hombro'], ['Brazo'], 'mancuernas', r(10), 'No arquees la espalda.', ['De pie, con las mancuernas a la altura de los hombros.', 'Aprieta el abdomen.', 'Empuja hacia arriba y baja en 2 segundos.']),
    E('sentadilla-copa', 'Sentadilla copa', 'Pesas', 0, ['Piernas'], [], 'mancuernas', r(12), 'Mancuerna pegada al pecho.', ['Sujeta una mancuerna vertical con las dos manos.', 'Baja con el pecho arriba.', 'Sube empujando con los talones.']),
    E('peso-muerto', 'Peso muerto rumano', 'Pesas', 0, ['Piernas'], ['Espalda'], 'mancuernas', r(10), 'Espalda recta; lleva la cadera atrás.', ['De pie, con las mancuernas frente a los muslos.', 'Lleva la cadera atrás con las rodillas suaves.', 'Baja hasta media pierna y sube.'])
  ];
  const POR = Object.fromEntries(CAT.map(e => [e.id, e]));
  const familia = f => CAT.filter(e => e.familia === f).sort((a, b) => a.nivel - b.nivel);
  const DESCANSO = 60;
  const trabajo = e => e.seg ? e.seg : e.reps * 3 * (e.lado ? 2 : 1);
  const segundos = items => Math.max(0, items.reduce((t, i) => t + i.series * (trabajo(POR[i.id]) + DESCANSO), 0) - (items.length ? DESCANSO : 0));
  const minutos = items => Math.max(1, Math.round(segundos(items) / 60));
  const meta = (e, series) => (series || e.series) + ' × ' + (e.seg ? e.seg + ' s' : e.reps + (e.lado ? ' por lado' : ''));
  const puede = (e, equipo) => !e.equipo || equipo.includes(e.equipo);

  /* Arma una rutina. Nunca usa equipo que no esté marcado. pide = {zonas, sin, minutos, cuantos, equipo}. */
  function armar(pide, niveles) {
    const equipo = pide.equipo || [], sin = pide.sin || [];
    let zonas = (pide.zonas && pide.zonas.length ? pide.zonas : ['Cuerpo completo']); const todo = zonas.includes('Cuerpo completo');
    if (todo) zonas = ['Pecho', 'Espalda', 'Piernas', 'Abdomen', 'Hombro', 'Brazo'];
    zonas = zonas.filter(z => !sin.includes(z));
    const libre = e => puede(e, equipo) && !e.zonas.every(z => sin.includes(z));
    const actual = f => { const n = niveles[f] || 1, c = familia(f).filter(libre); return c.filter(e => e.nivel <= n).pop(); };
    const base = FAMILIAS.map(actual).filter(Boolean), pesas = CAT.filter(e => e.familia === 'Pesas' && libre(e));
    const vecinos = FAMILIAS.flatMap(f => familia(f).filter(e => libre(e) && Math.abs(e.nivel - (niveles[f] || 1)) === 1).sort((a, b) => a.nivel - b.nivel)); // para completar: un nivel menos o uno más
    const orden = [], mete = e => { if (e && !orden.includes(e)) orden.push(e); };
    const vuelta = (grupos) => { const colas = zonas.map(z => grupos(z)); for (let i = 0; colas.some(c => c.length > i); i++) colas.forEach(c => mete(c[i])); };
    vuelta(z => { const a = base.filter(e => e.zonas.includes(z)), b = pesas.filter(e => e.zonas.includes(z)), o = []; for (let i = 0; i < Math.max(a.length, b.length); i++) { if (a[i]) o.push(a[i]); if (b[i]) o.push(b[i]); } return o; });
    vuelta(z => vecinos.filter(e => e.zonas.includes(z)));
    vuelta(z => [...base, ...pesas].filter(e => e.mas.includes(z)));
    vuelta(z => vecinos.filter(e => e.mas.includes(z)));
    if (!orden.length) return { items: [], aviso: faltaEquipo(zonas, equipo) };
    const min = pide.minutos || 0, tope = min ? min * 60 : Infinity; let items = [], aviso = '';
    if (pide.cuantos) {
      items = orden.slice(0, pide.cuantos).map(e => ({ id: e.id, series: e.series }));
      if (items.length < pide.cuantos) aviso = 'Con esa zona y equipo sólo hay ' + items.length + (items.length === 1 ? ' ejercicio.' : ' ejercicios.');
      while (segundos(items) > tope && items.some(i => i.series > 1)) { const m = Math.max(...items.map(i => i.series)); for (let k = items.length - 1; k >= 0; k--) if (items[k].series === m) { items[k].series--; break; } }
      if (segundos(items) > tope) aviso = 'No caben en ' + min + ' min ni con una serie cada uno; te tomará unos ' + minutos(items) + ' min.';
    } else {
      for (const e of orden) { if (items.length >= (min ? 10 : 6)) break; const n = [...items, { id: e.id, series: e.series }]; if (segundos(n) <= tope) items = n; }
      if (!items.length) { const i = { id: orden[0].id, series: orden[0].series }; while (i.series > 1 && segundos([i]) > tope) i.series--; items = [i]; }
      if (min && segundos(items) < tope * .7) aviso = 'Con esa zona y equipo alcanza para unos ' + minutos(items) + ' min.';
    }
    return { items, aviso };
  }
  function faltaEquipo(zonas, equipo) {
    const f = [...new Set(CAT.filter(e => e.equipo && !equipo.includes(e.equipo) && e.zonas.some(z => zonas.includes(z))).map(e => e.equipo))];
    return f.length ? 'Para ' + lista(zonas) + ' necesitas ' + lista(f, 'o') + '. Márcalo si lo tienes o elige otra zona.' : 'No hay ejercicios con esas opciones.';
  }
  const lista = (a, c) => { a = a.map(x => x.toLowerCase()); return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ' + (c || 'y') + ' ' + a[a.length - 1]; };

  /* ---------- Cuadro de texto ---------- */
  const NUM = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, doce: 12, quince: 15, veinte: 20, veinticinco: 25, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60 };
  const PAL = {
    'Cuerpo completo': 'cuerpo completo|todo el cuerpo|cuerpo entero|de todo', 'Pecho': 'pecho|pectoral(?:es)?|empuje|flexion(?:es)?|lagartijas?', 'Espalda': 'espalda|dorsal(?:es)?|jalon|dominadas?|remo',
    'Hombro': 'hombros?', 'Brazo': 'brazos?|biceps|triceps|curl', 'Piernas': 'piernas?|gluteos?|cuadriceps|sentadillas?|zancadas?|muslos?|pantorrillas?', 'Abdomen': 'abdomen|abdominal(?:es)?|abs|core|panza|plancha'
  };
  const limpia = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  function entender(texto) {
    let t = ' ' + limpia(texto) + ' '; const o = { zonas: [], sin: [], minutos: 0, cuantos: 0, equipo: null, claro: false };
    t = t.replace(/ (treinta|cuarenta|cincuenta) y cinco /g, (_, a) => ' ' + (NUM[a] + 5) + ' ');
    if (/ hora y media /.test(t)) { o.minutos = 90; t = t.replace(/ (?:una |1 )?hora y media /, ' '); }
    else if (/ tres cuartos de hora /.test(t)) { o.minutos = 45; t = t.replace(/ tres cuartos de hora /, ' '); }
    else if (/ cuarto de hora /.test(t)) { o.minutos = 15; t = t.replace(/ (?:un )?cuarto de hora /, ' '); }
    else if (/ media hora /.test(t)) { o.minutos = 30; t = t.replace(/ media hora /, ' '); }
    t = t.replace(/ ([a-z]+)(?= )/g, (m, p) => NUM[p] && !/^un[ao]?$/.test(p) ? ' ' + NUM[p] : m);
    let m;
    if (!o.minutos && (m = t.match(/ (\d+) ?(?:minutos?|mins?|m) /))) o.minutos = +m[1];
    if (!o.minutos && (m = t.match(/ (una|1|2) horas? /))) o.minutos = (m[1] === 'una' ? 1 : +m[1]) * 60;
    if ((m = t.match(/ (\d+|un|una) (?:ejercicios?|movimientos?|rutinas de ejercicio) /))) o.cuantos = +m[1] || 1;
    else if ((m = t.match(new RegExp(' (\\d+) (?:de |para )?(?:' + Object.values(PAL).join('|') + ') ')))) o.cuantos = +m[1];
    // equipo: lo que se nombra en positivo es lo único que se usa; lo que se niega se quita
    const no = '(?:sin|no tengo|no hay|nada de|menos|excepto)(?: usar)?(?: las?| los?| el| mis?)? ';
    const eq = { barra: 'barras?', mancuernas: 'mancuernas?|pesas?|pesos?' };
    if (/ sin (?:nada de )?(?:equipo|aparatos?|material) | peso corporal | solo (?:mi|el) cuerpo /.test(t)) o.equipo = { solo: [], quita: [] };
    else {
      const solo = [], quita = [];
      for (const k in eq) { if (new RegExp(' ' + no + '(?:' + eq[k] + ') ').test(t)) quita.push(k); else if (new RegExp(' (?:' + eq[k] + ') ').test(t)) solo.push(k); }
      if (/ sin [a-z ]*?(?:barras?|mancuernas?|pesas?) ni /.test(t)) { ['barra', 'mancuernas'].forEach(k => { if (new RegExp(' ni (?:' + eq[k] + ') ').test(t)) { quita.push(k); const i = solo.indexOf(k); if (i >= 0) solo.splice(i, 1); } }); }
      if (solo.length || quita.length) o.equipo = { solo: solo.length ? solo : null, quita };
    }
    for (const z in PAL) {
      if (new RegExp(' ' + no + '(?:' + PAL[z] + ') ').test(t)) o.sin.push(z);
      else if (new RegExp(' (?:' + PAL[z] + ') ').test(t)) o.zonas.push(z);
    }
    o.minutos = o.minutos ? Math.max(5, Math.min(120, o.minutos)) : 0; o.cuantos = Math.min(12, o.cuantos);
    o.claro = !!(o.zonas.length || o.sin.length || o.minutos || o.cuantos || o.equipo);
    return o;
  }
  const equipoFinal = (pedido, marcado) => { // el texto nunca agrega equipo sin marcar
    if (!pedido) return { equipo: marcado, falta: [] };
    const base = pedido.solo ? pedido.solo : marcado;
    return { equipo: base.filter(x => marcado.includes(x) && !pedido.quita.includes(x)), falta: base.filter(x => !marcado.includes(x)) };
  };

  /* ---------- Niveles: sube con dos entrenamientos seguidos con todas las series ---------- */
  function progresar(niveles, rachas, hechos) { // hechos = [{id, series, listas}]
    const n = { ...niveles }, k = { ...rachas }, subio = [];
    for (const f of FAMILIAS) {
      const h = hechos.find(x => POR[x.id] && POR[x.id].familia === f && POR[x.id].nivel === (niveles[f] || 1) && x.intentadas > 0); if (!h) continue;
      k[f] = h.listas >= h.series ? (k[f] || 0) + 1 : 0;
      const tope = familia(f).length; if (n[f] >= tope) { k[f] = Math.min(2, k[f]); continue; }
      if (k[f] >= 2) { n[f] = (n[f] || 1) + 1; k[f] = 0; subio.push({ familia: f, nombre: familia(f)[n[f] - 1].nombre }); }
    }
    return { niveles: n, rachas: k, subio };
  }
  const api = { FAMILIAS, ZONAS, CAT, POR, familia, meta, minutos, segundos, armar, entender, equipoFinal, progresar, lista, DESCANSO };
  if (typeof module === 'object' && module.exports) module.exports = api; else raiz.Reglas = api;
})(typeof window === 'object' ? window : globalThis);
