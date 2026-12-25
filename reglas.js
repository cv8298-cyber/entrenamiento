/* Reglas de Entrenamiento: catálogo, niveles, armado de rutinas y lectura del cuadro de texto. Todo local, sin IA ni internet. */
(function (raiz) {
  'use strict';
  const FAMILIAS = ['Empuje', 'Jalón', 'Piernas', 'Abdomen'];
  const ZONAS = ['Cuerpo completo', 'Pecho', 'Espalda', 'Hombro', 'Brazo', 'Piernas', 'Abdomen', 'Cuello', 'Calentamiento', 'Elasticidad', 'Cardio'];
  const TIPOS = ['Calistenia', 'Pesas', 'Aparatos'];
  const NIVELES = ['', 'Principiante', 'Intermedio', 'Avanzado'];
  const EQUIPO = { barra: 'Barra fija', argollas: 'Argollas', mancuernas: 'Mancuernas', discos: 'Barra con discos', banco: 'Banco', poleas: 'Poleas', aparatos: 'Aparatos' }, EQ = Object.keys(EQUIPO);
  /* Catálogo: una sola fuente, los archivos zona-*.js. Cada ejercicio cuenta en una sola zona. */
  const Z = typeof module === 'object' && module.exports ? Object.assign({}, ...['pecho', 'espalda', 'hombro', 'brazo', 'piernas', 'abdomen', 'cuello', 'calentamiento', 'elasticidad', 'cardio'].map(z => require('./zona-' + z + '.js'))) : raiz.Zonas;
  const CAT = ZONAS.slice(1).flatMap(z => Z[z].map(x => { const { fig, ...e } = x, peso = e.sinPeso ? '' : e.equipo.includes('mancuernas') ? 'Peso por mancuerna' : e.equipo.includes('discos') ? 'Peso total de la barra' : e.equipo.some(q => q === 'poleas' || q === 'aparatos') ? 'Peso en el aparato' : ''; return { ...e, zona: z, zonas: [z], series: 3, peso, familia: e.familia || (peso ? 'Pesas' : 'Calistenia'), nivel: e.nivel || 0 }; }));
  const POR = Object.fromEntries(CAT.map(e => [e.id, e]));
  /* Cada ejercicio vive en un solo nivel de la familia de su músculo. Los de progresión conservan el suyo; los demás entran al primer nivel de su dificultad, salvo los que aquí van más arriba. */
  const MUSCULOS = { Pecho: 'Empuje', Hombro: 'Empuje', 'Tríceps': 'Empuje', Espalda: 'Jalón', Trapecio: 'Jalón', 'Espalda baja': 'Jalón', 'Bíceps': 'Jalón', Antebrazo: 'Jalón', Cuello: '', 'Cuádriceps': 'Piernas', Femoral: 'Piernas', 'Glúteo': 'Piernas', 'Aductores y abductores': 'Piernas', Pantorrilla: 'Piernas', Abdomen: 'Abdomen', Oblicuos: 'Abdomen', Calentamiento: '', Elasticidad: '', Cardio: '' };
  /* Los de músculo sin familia ('') no tienen progresión: su nivel es Principiante, Intermedio o Avanzado. */
  const PASA = { 'abduccion-polea': 'Aductores y abductores', 'abduccion-pie': 'Aductores y abductores', 'abduccion-maquina': 'Aductores y abductores' }, ALIAS = { Lumbar: 'Espalda baja' };
  /* Tipo: aparatos y poleas; mancuernas y barra con discos; o tu propio cuerpo. En un aparato donde sólo te apoyas, el peso es tu cuerpo. */
  const ASISTE = ['dominada-asistida', 'fondos-asistidos'];
  const tipoDe = e => e.equipo.includes('poleas') ? 'Aparatos' : e.equipo.includes('mancuernas') && !e.equipo.includes('aparatos') ? 'Pesas' : e.tipo || (ASISTE.includes(e.id) ? 'Aparatos' : e.sinPeso ? 'Calistenia' : e.equipo.some(q => q === 'poleas' || q === 'aparatos') ? 'Aparatos' : e.equipo.some(q => q === 'mancuernas' || q === 'discos') ? 'Pesas' : 'Calistenia');
  const SUBE = {
    2: 'flexion-banco press-piso press-banca-guiada press-inclinado-maquina elevacion-lateral elevacion-frontal rotacion-externa-polea pajaro-maquina fondos-silla patada-triceps fondos-maquina remo-mancuerna remo-argollas remo-una-mano-banco remo-polea-una-mano dominada-asistida encogimiento-barra curl-martillo curl-alternado curl-sentado curl-cuerda-polea zancada-atras sentadilla-copa subida-banco sentadilla-pared puente-banco peso-muerto-polea curl-femoral-polea sentadilla-sumo puente-mancuerna patada-polea sumo-mancuerna elevacion-talones puntas-sostener talones-sentado-mancuernas talones-maquina-sentado encogimiento-inverso encogimiento-polea pallof rodillas-paralelas inclinacion-lateral',
    3: 'press-alterno-piso aperturas-piso pullover-piso press-banco-mancuernas press-hombro elevacion-frontal-disco pajaros-mancuernas y-boca-abajo fondos-banco flexion-cerrada-rodillas press-cerrado-piso',
    5: 'flexion-mancuernas flexion-un-pie flexion-argollas-inclinada press-inclinado-barra press-declinado-barra aperturas-inclinadas aperturas-poleas-banco cruce-polea-baja cruce-una-mano flexion-pica press-militar-barra press-una-mano press-hombro-polea jalon-cara-argollas flexion-diamante press-cerrado extension-una-polea extension-una-cabeza' };
  const sube = Object.fromEntries(Object.entries(SUBE).flatMap(([n, t]) => t.split(' ').map(id => [id, +n])));
  for (const e of CAT) { e.tipo = tipoDe(e); e.musculo = e.musculo || PASA[e.id] || ALIAS[e.grupo] || (e.grupo in MUSCULOS ? e.grupo : e.zona); e.fam = MUSCULOS[e.musculo]; e.escalon = !e.fam ? e.dif : e.nivel || e.escalon || sube[e.id] || (e.fam === 'Empuje' ? [0, 1, 4, 6] : [0, 1, 3, 4])[e.dif]; }
  /* Lo que se muestra siempre es Principiante, Intermedio o Avanzado; la clasificación guardada (escalón) no cambia. */
  const nivelDe = e => !e.fam ? e.dif : e.fam === 'Empuje' ? Math.ceil(e.escalon / 2) : [0, 1, 2, 2, 3][e.escalon];
  const delNivel = (f, n) => { const o = Object.keys(MUSCULOS); return CAT.filter(e => e.fam === f && e.escalon === n).sort((a, b) => (a.nivel ? 0 : 1) - (b.nivel ? 0 : 1) || o.indexOf(a.musculo) - o.indexOf(b.musculo)); };
  const familia = f => CAT.filter(e => e.familia === f).sort((a, b) => a.nivel - b.nivel);
  const DESCANSO = 60;
  /* Un renglón de rutina puede traer sus propias repeticiones, segundos, peso y descanso; si no, valen los del ejercicio. */
  const cuanto = i => { const e = POR[i.id]; return e.seg ? i.seg || e.seg : i.reps || e.reps; };
  const descanso = i => i.descanso === undefined ? DESCANSO : i.descanso;
  const trabajo = i => POR[i.id].seg ? cuanto(i) * (POR[i.id].lado ? 2 : 1) : cuanto(i) * 3 * (POR[i.id].lado ? 2 : 1);
  /* ---------- Bloques: ejercicios seguidos con el mismo número en `bloque`. Comparten vueltas (series) y descanso. ---------- */
  const NOMBRE = n => n === 2 ? 'Superserie' : n === 3 ? 'Triserie' : n === 4 ? 'Cuatriserie' : 'Circuito', letra = k => k < 26 ? String.fromCharCode(65 + k) : 'Z' + (k - 25);
  /* Tramos de la rutina: [{ini, n}]; n = 1 es un ejercicio suelto. */
  function tramos(items) { const o = []; items.forEach((i, k) => { const u = o[o.length - 1]; if (k && i.bloque && items[k - 1].bloque === i.bloque) u.n++; else o.push({ ini: k, n: 1 }); }); return o; }
  const tramoDe = (items, k) => tramos(items).find(t => k >= t.ini && k < t.ini + t.n);
  /* Al salir de un bloque recupera las series y el descanso que tenía antes de unirse. */
  function suelta(i) { if (i.previo) { i.series = i.previo[0]; if (i.previo[1] === null) delete i.descanso; else i.descanso = i.previo[1]; } delete i.previo; delete i.bloque; return i; }
  /* Deja la rutina en regla: un bloque de uno vuelve a ser suelto y todos los de un bloque llevan las vueltas y el descanso del primero. */
  function arregla(items) {
    if (!items.some(i => i.bloque)) return items; let b = 0;
    for (const t of tramos(items)) { const g = items.slice(t.ini, t.ini + t.n); if (t.n < 2) { if (g[0].bloque) suelta(g[0]); continue; } b++; g.forEach(i => { i.bloque = b; i.series = g[0].series; i.descanso = descanso(g[0]); }); }
    return items;
  }
  const guardaPrevio = i => { if (!i.bloque) i.previo = [i.series, i.descanso === undefined ? null : i.descanso]; };
  /* El calentamiento va siempre primero y solo: no se mueve, no entra en bloques y nada queda arriba de él. */
  const esCal = i => !!i && !!POR[i.id] && POR[i.id].zona === 'Calentamiento', nCal = items => { let n = 0; while (esCal(items[n])) n++; return n; };
  function fija(items) { const c = items.filter(esCal); if (!c.length || (nCal(items) === c.length && !c.some(i => i.bloque))) return items; c.forEach(suelta); items.splice(0, items.length, ...c, ...items.filter(i => !esCal(i))); return arregla(items); }
  function une(items, k) { if (esCal(items[k]) || esCal(items[k + 1])) return items; // une el ejercicio k (o su bloque) con el siguiente (o su bloque)
    const a = tramoDe(items, k), c = tramoDe(items, k + 1); if (!a || !c || a === c || a.ini === c.ini) return items; const id = Math.max(0, ...items.map(i => i.bloque || 0)) + 1, g = items.slice(a.ini, c.ini + c.n), s = g[0].series, d = descanso(g[0]);
    g.forEach(i => { guardaPrevio(i); i.bloque = id; i.series = s; i.descanso = d; }); return arregla(items);
  }
  function separa(items, k) { // corta el bloque entre k y k + 1
    const t = tramoDe(items, k); if (!t || k + 1 >= t.ini + t.n) return items; const id = Math.max(...items.map(i => i.bloque || 0)) + 1; for (let j = k + 1; j < t.ini + t.n; j++) items[j].bloque = id; return arregla(items);
  }
  function mueve(items, k, d) { // dentro del bloque cambia de lugar; al salir pasa completo al otro lado de lo que sigue
    const j = k + d; if (j < 0 || j >= items.length || esCal(items[k]) !== esCal(items[j])) return items; const b = items[k].bloque; // 96: el calentamiento cambia de lugar sólo entre calentamientos
    if (b && items[j].bloque === b) { [items[k], items[j]] = [items[j], items[k]]; return arregla(items); }
    const t = tramoDe(items, j), x = suelta(items.splice(k, 1)[0]); items.splice(d > 0 ? j - 1 + t.n : t.ini, 0, x); return arregla(items);
  }
  /* Arrastrar: lleva n ejercicios desde k al hueco j (0 = antes del primero). `b` es el bloque donde cae; 0 = fuera de bloques. Un bloque completo nunca parte a otro. */
  function lleva(items, k, n, j, b) {
    if (k < 0 || n < 1 || k + n > items.length || j < 0 || j > items.length) return items; const c = nCal(items); if (esCal(items[k])) { if (n > 1 || k >= c) return items; b = 0; j = Math.min(j, c); } else j = Math.max(j, c); const g = items.slice(k, k + n), x = g[0], propio = n === 1 && b && x.bloque === b;
    if (n > 1) b = 0; if (!propio && !b) { const t = j < items.length && tramoDe(items, j); if (t && t.ini < j && !(t.ini === k && t.n === n)) j = j - t.ini < t.n / 2 ? t.ini : t.ini + t.n; }
    if (j >= k && j <= k + n && !(n === 1 && !propio && (x.bloque || b))) return items;
    if (n === 1 && !propio) { const d = b && items.find((i, q) => q !== k && i.bloque === b); if (b && !d) return items; suelta(x); if (d) { guardaPrevio(x); x.bloque = b; x.series = d.series; x.descanso = descanso(d); } }
    items.splice(k, n); items.splice(j > k ? Math.max(k, j - n) : j, 0, ...g); return arregla(items);
  }
  /* El calentamiento entra hasta arriba, después del calentamiento que ya esté. */
  function agrega(items, i) {
    if (!esCal(i)) { items.push(i); return items.length - 1; } const j = nCal(fija(items));
    items.splice(j, 0, i); return j;
  }
  const quita = (items, k) => { items.splice(k, 1); return arregla(items); };
  /* Orden al entrenar. Suelto: todas sus series. Bloque: una serie de cada uno y se repite. `pausa` es el descanso antes de lo que sigue; dentro de una vuelta no hay. */
  function sigue(items, i, s) {
    const t = tramoDe(items, i), it = items[i], d = descanso(it);
    if (i + 1 < t.ini + t.n) return { i: i + 1, s, pausa: 0 }; if (s + 1 < it.series) return { i: t.ini, s: s + 1, pausa: d };
    return i + 1 < items.length ? { i: i + 1, s: 0, pausa: d } : null;
  }
  function antes(items, i, s) {
    const t = tramoDe(items, i); if (i > t.ini) return { i: i - 1, s }; if (s) return { i: t.ini + t.n - 1, s: s - 1 }; return i ? { i: i - 1, s: items[i - 1].series - 1 } : null;
  }
  const donde = (items, i, s) => { const t = tramoDe(items, i), n = items[i].series; return t.n > 1 ? `${NOMBRE(t.n)} · ${letra(i - t.ini)} de ${t.n} · Vuelta ${s + 1} de ${n}` : `Ejercicio ${i + 1} de ${items.length} · Serie ${s + 1} de ${n}`; };
  const segundos = items => { if (!items.length) return 0; const t = tramos(items).reduce((t, g) => { const l = items.slice(g.ini, g.ini + g.n); return t + l[0].series * (l.reduce((a, i) => a + trabajo(i), 0) + descanso(l[0])); }, 0); return Math.max(0, t - descanso(items[items.length - 1])); };
  const minutos = items => Math.max(1, Math.round(segundos(items) / 60));
  const meta = (e, i) => { i = typeof i === 'object' ? i : { id: e.id, series: i || e.series }; return i.series + ' × ' + cuanto(i) + (e.seg ? ' s' : '') + (e.lado ? ' por lado' : ''); };
  const puede = (e, equipo) => e.equipo.every(q => equipo.includes(q)); // si pide dos equipos, hacen falta los dos

  /* Qué tan cerca está del nivel pedido: el suyo, luego el que sigue hacia arriba y al final los fáciles. */
  const PASO = { 1: [9, 0, 1, 4], 2: [9, 4, 0, 1], 3: [9, 4, 1, 0] };
  const vacia = () => ({ ultimas: {}, usos: {}, vetados: [] });
  const esActual = (e, niveles) => e.nivel > 0 && e.nivel === (niveles[e.familia] || 1);
  function lejos(e, dif, niveles) { if (e.nivel && e.nivel < (niveles[e.familia] || 1)) return 4; if (esActual(e, niveles) && e.dif >= dif) return 0; return PASO[dif][e.dif]; }
  function posibles(pide, mem) {
    const eq = pide.equipo || [], solo = pide.solo || null, quita = pide.quita || [], g = pide.grupos || [];
    return CAT.filter(e => puede(e, eq) && !mem.vetados.includes(e.id) && !e.equipo.some(q => quita.includes(q)) && (!solo || (solo.length ? e.equipo.some(q => solo.includes(q)) : !e.equipo.length)) && (!g.length || g.includes(e.grupo) || g.includes(e.musculo) || !CAT.some(x => x.zona === e.zona && (g.includes(x.grupo) || g.includes(x.musculo)))));
  }
  const orden = mem => { const v = Object.entries(mem.usos).sort((a, b) => a[1] - b[1]), m = new Map(v.map((x, k) => [x[0], 100 + 100 * (k + 1) / v.length])); return id => m.get(id) || 0; };

  /* Arma una rutina. Nunca usa equipo que no esté marcado ni lo que está en «No me gusta».
     pide = {zonas, sin, grupos, minutos, cuantos, equipo, solo, quita, nivel}. mem = {ultimas: {zona: ids}, usos: {id: turno}, vetados: ids}. */
  function armar(pide, niveles, mem) {
    mem = { ...vacia(), ...mem }; const sin = pide.sin || [], dif = pide.nivel || 1, uso = orden(mem);
    let zonas = pide.zonas && pide.zonas.length ? pide.zonas : ['Cuerpo completo'];
    if (zonas.includes('Cuerpo completo')) zonas = ['Pecho', 'Espalda', 'Piernas', 'Abdomen', 'Hombro', 'Brazo'];
    zonas = zonas.filter(z => !sin.includes(z)); const libres = posibles(pide, mem);
    /* Por zona: primero lo que no salió la última vez; reparte músculos y equipo. */
    const cola = z => {
      const ult = mem.ultimas[z] || [], o = [], g = {}, q = {}, c = libres.filter(e => e.zona === z).map(e => { const l = lejos(e, dif, niveles); return { e, ek: e.equipo.join(), fijo: (l >= 4 ? 4 : ult.includes(e.id) ? 2 + l : l) * 1e4 + uso(e.id) + (esActual(e, niveles) ? -250 : e.nivel ? 150 : 0) }; });
      while (c.length && o.length < 120) { // una rutina lleva 12 como máximo
        let m = 0, mc = Infinity;
        c.forEach((x, k) => { const v = x.fijo + (g[x.e.grupo] || 0) * 300 + (q[x.ek] || 0) * 60 + k * .1; if (v < mc) { mc = v; m = k; } });
        const { e, ek } = c.splice(m, 1)[0]; o.push(e); g[e.grupo] = (g[e.grupo] || 0) + 1; q[ek] = (q[ek] || 0) + 1;
      }
      return o;
    };
    const colas = zonas.map(cola), todos = []; for (let i = 0; colas.some(c => c.length > i); i++) colas.forEach(c => { if (c[i]) todos.push(c[i]); });
    if (!todos.length) return { items: [], aviso: faltaEquipo(zonas, pide, mem) };
    const min = pide.minutos || 0, tope = min ? min * 60 : Infinity; let items = [], aviso = '';
    if (pide.cuantos) {
      items = todos.slice(0, pide.cuantos).map(e => ({ id: e.id, series: e.series }));
      if (items.length < pide.cuantos) aviso = 'Con esa zona y equipo sólo hay ' + items.length + (items.length === 1 ? ' ejercicio.' : ' ejercicios.');
      while (segundos(items) > tope && items.some(i => i.series > 1)) { const m = Math.max(...items.map(i => i.series)); for (let k = items.length - 1; k >= 0; k--) if (items[k].series === m) { items[k].series--; break; } }
      if (segundos(items) > tope) aviso = 'No caben en ' + min + ' min ni con una serie cada uno; te tomará unos ' + minutos(items) + ' min.';
    } else {
      for (const e of todos) { if (items.length >= (min ? 12 : 6)) break; const n = [...items, { id: e.id, series: e.series }]; if (segundos(n) <= tope) items = n; }
      if (!items.length) { const i = { id: todos[0].id, series: todos[0].series }; while (i.series > 1 && segundos([i]) > tope) i.series--; items = [i]; }
      if (min && segundos(items) < tope * .7) aviso = 'Con esa zona y equipo alcanza para unos ' + minutos(items) + ' min.';
    }
    const otros = items.map(i => POR[i.id]).filter(e => nivelDe(e) !== dif && !esActual(e, niveles));
    if (otros.length) { const n = [...new Set(otros.map(nivelDe))].sort().map(d => otros.filter(e => nivelDe(e) === d).length + ' de ' + NIVELES[d]); aviso = (aviso ? aviso + ' ' : '') + 'Incluye ' + lista(n, 'y', 1) + ' para completar sin repetir.'; }
    return { items, aviso };
  }
  /* Otro ejercicio de la misma zona que no esté en la rutina: primero tu nivel y lo que hace más que no sale. */
  function otro(rutina, k, pide, niveles, mem) {
    mem = { ...vacia(), ...mem }; const e = POR[rutina[k].id], dif = pide.nivel || 1, uso = orden(mem), ya = rutina.map(i => i.id);
    const busca = p => posibles(p, mem).filter(x => x.zona === e.zona && !ya.includes(x.id)).map((x, i) => [lejos(x, dif, niveles) * 1e4 + uso(x.id) * 3 + (x.grupo === e.grupo ? 0 : 60) + (x.nivel && !esActual(x, niveles) ? 40 : 0) + i * .1, x]).sort((a, b) => a[0] - b[0]).map(x => x[1])[0];
    return busca({ ...pide, grupos: pide.grupos }) || busca({ equipo: pide.equipo }) || null;
  }
  /* Anota una rutina para que la siguiente de esas zonas sea distinta. */
  function recuerda(mem, items) {
    const m = { ...vacia(), ...mem, ultimas: { ...(mem && mem.ultimas) }, usos: { ...(mem && mem.usos) } }, n = Math.max(0, ...Object.values(m.usos)) + 1;
    for (const z of ZONAS.slice(1)) { const ids = items.filter(i => POR[i.id].zona === z).map(i => i.id); if (ids.length) m.ultimas[z] = ids; }
    items.forEach(i => { m.usos[i.id] = n; }); return m;
  }
  function faltaEquipo(zonas, pide, mem) {
    const eq = pide.equipo || [], c = CAT.filter(e => zonas.includes(e.zona)); if (!zonas.length) return 'Quitaste todas las zonas. Elige al menos una.';
    if (pide.solo && pide.solo.length) return 'No hay ejercicios de ' + lista(zonas) + ' sólo con ' + lista(pide.solo.map(q => EQUIPO[q])) + '.';
    if (c.some(e => puede(e, eq) && mem.vetados.includes(e.id))) return 'Los que quedan están en «No me gusta». Vuelve a activar alguno.';
    const f = [...new Set(c.filter(e => e.equipo.length === 1 && !eq.includes(e.equipo[0])).map(e => EQUIPO[e.equipo[0]]))];
    return f.length ? 'Para ' + lista(zonas) + ' necesitas ' + lista(f, 'o') + '. Márcalo si lo tienes o elige otra zona.' : 'No hay ejercicios con esas opciones.';
  }
  const lista = (a, c, igual) => { if (!igual) a = a.map(x => x.toLowerCase()); return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ' + (c || 'y') + ' ' + a[a.length - 1]; };

  /* ---------- Cuadro de texto ---------- */
  const NUM = { un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, doce: 12, quince: 15, veinte: 20, veinticinco: 25, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60 };
  const PAL = {
    'Cuerpo completo': 'cuerpo completo|todo el cuerpo|cuerpo entero|de todo', 'Pecho': 'pecho|pectoral(?:es)?|empuje|flexion(?:es)?|lagartijas?', 'Espalda': 'espalda(?: baja)?|dorsal(?:es)?|jalon|dominadas?|remo|trapecios?|lumbar(?:es)?',
    'Hombro': 'hombros?', 'Brazo': 'brazos?|biceps|triceps|curl|antebrazos?', 'Piernas': 'piernas?|gluteos?|cuadriceps|femoral(?:es)?|isquios?|sentadillas?|zancadas?|muslos?|pantorrillas?|aductor(?:es)?|abductor(?:es)?', 'Abdomen': 'abdomen|abdominal(?:es)?|abs|core|panza|plancha|oblicuos?',
    'Cuello': 'cuello|cervical(?:es)?', 'Calentamiento': 'calentamiento|calentar|movilidad', 'Elasticidad': 'elasticidad|estiramientos?|estirar(?:me)?|flexibilidad', 'Cardio': 'cardio'
  };
  const GRU = { 'Bíceps': 'biceps', 'Tríceps': 'triceps', 'Glúteo': 'gluteos?', 'Cuádriceps': 'cuadriceps', 'Femoral': 'femoral(?:es)?|isquios?', 'Pantorrilla': 'pantorrillas?', 'Antebrazo': 'antebrazos?', 'Trapecio': 'trapecios?', 'Espalda baja': 'espalda baja|lumbar(?:es)?', 'Oblicuos': 'oblicuos?', 'Aductores y abductores': 'aductor(?:es)?|abductor(?:es)?' };
  const limpia = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
  function entender(texto) {
    let t = ' ' + limpia(texto) + ' '; const o = { zonas: [], sin: [], grupos: [], minutos: 0, cuantos: 0, nivel: 0, equipo: null, claro: false };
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
    if ((m = t.match(/ (principiantes?|faciles|facil|basicos?|intermedi[oa]s?|avanzad[oa]s?|dificil(?:es)?) /))) o.nivel = /^(prin|fac|bas)/.test(m[1]) ? 1 : /^int/.test(m[1]) ? 2 : 3;
    // equipo: lo que se nombra en positivo es lo único que se usa; lo que se niega se quita. «barra» sola puede ser cualquiera de las dos.
    const no = '(?:sin|no tengo|no hay|nada de|menos|excepto)(?: usar)?(?: las?| los?| el| mis?)? ';
    let v = t.replace(/ barras? (?:con |de )?(?:discos?|olimpica|pesas?|pesada|larga) /g, ' #discos ').replace(/ barras? (?:fijas?|de dominadas?) /g, ' #barra ');
    const eq = [[['barra'], '#barra'], [['discos'], '#discos|discos?'], [['barra', 'discos'], 'barras?'], [['argollas'], 'argollas?|anillas?|aros?'], [['mancuernas'], 'mancuernas?'], [['mancuernas', 'discos'], 'pesas?|pesos?|peso libre'], [['banco'], 'bancos?|bancas?'], [['poleas'], 'poleas?|cables?'], [['aparatos'], 'aparatos?|maquinas?']];
    if (/ sin (?:nada de )?(?:equipo|material) | peso corporal | solo (?:mi|el) cuerpo | calistenia /.test(t)) o.equipo = { solo: [], quita: [] };
    else if (/ (?:con todo|tengo todo|todo el equipo) /.test(v)) o.equipo = { solo: null, quita: [], todo: true };
    else {
      const solo = [], quita = [], niega = / sin [a-z# ]*? ni /.test(v);
      for (const [ids, p] of eq) { if (new RegExp(' ' + no + '(?:' + p + ') ').test(v) || (niega && new RegExp(' ni (?:' + p + ') ').test(v))) quita.push(...ids); else if (new RegExp(' (?:' + p + ') ').test(v)) solo.push(ids); }
      if (solo.length || quita.length) o.equipo = { solo: solo.length ? solo : null, quita: [...new Set(quita)] };
    }
    for (const g in GRU) if (new RegExp(' (?:' + GRU[g] + ') ').test(t) && !new RegExp(' ' + no + '(?:' + GRU[g] + ') ').test(t)) o.grupos.push(g);
    for (const z in PAL) {
      if (new RegExp(' ' + no + '(?:' + PAL[z] + ') ').test(t)) o.sin.push(z);
      else if (new RegExp(' (?:' + PAL[z] + ') ').test(t)) o.zonas.push(z);
    }
    o.minutos = o.minutos ? Math.max(5, Math.min(120, o.minutos)) : 0; o.cuantos = Math.min(12, o.cuantos);
    o.claro = !!(o.nivel || o.zonas.length || o.sin.length || o.minutos || o.cuantos || o.equipo);
    return o;
  }
  /* Lo escrito contra lo marcado: qué se usa hoy y qué falta marcar. */
  const equipoFinal = (pedido, marcado) => {
    if (!pedido) return { equipo: marcado, solo: null, quita: [], falta: [] };
    if (pedido.todo) return { equipo: EQ, solo: null, quita: [], falta: EQ.filter(q => !marcado.includes(q)) };
    const falta = [], solo = pedido.solo && [...new Set(pedido.solo.flatMap(a => { const t = a.filter(q => marcado.includes(q)); if (t.length) return t; falta.push(a[0]); return [a[0]]; }))].filter(q => !pedido.quita.includes(q));
    return { equipo: (solo || marcado).filter(q => marcado.includes(q) && !pedido.quita.includes(q)), solo, quita: pedido.quita, falta: falta.filter(q => !pedido.quita.includes(q)) };
  };

  /* ---------- Pasar una rutina de un aparato a otro: texto que se copia y se pega. No sale a internet. ---------- */
  const b64 = { de: t => { const b = new TextEncoder().encode(t); let s = ''; b.forEach(x => { s += String.fromCharCode(x); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }, a: t => new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))) };
  const suma = t => { let h = 5381; for (const c of t) h = (h * 33 + c.charCodeAt(0)) >>> 0; return h.toString(36); };
  function renglon(i) { // un renglón limpio, o nada si no se conoce
    const e = i && POR[i.id]; if (!e) return null; const n = (v, a, b) => { v = Number(v); return Number.isFinite(v) ? Math.max(a, Math.min(b, v)) : null; }, o = { id: i.id, series: Math.round(n(i.series, 1, 10) || 3) };
    if (i.reps && !e.seg) o.reps = Math.round(n(i.reps, 1, 100) || e.reps); if (i.seg && e.seg) o.seg = Math.round(n(i.seg, 5, 600) || e.seg); if (e.peso && n(i.kg, 0, 500)) o.kg = Math.round(n(i.kg, 0, 500) * 2) / 2;
    if (i.descanso !== undefined && i.descanso !== null && n(i.descanso, 0, 600) !== null) o.descanso = Math.round(n(i.descanso, 0, 600));
    if (Number.isInteger(i.bloque) && i.bloque > 0 && i.bloque < 1000) { o.bloque = i.bloque; const p = i.previo; if (Array.isArray(p) && n(p[0], 1, 10) !== null) o.previo = [Math.round(n(p[0], 1, 10)), p[1] === null || p[1] === undefined || n(p[1], 0, 600) === null ? null : Math.round(n(p[1], 0, 600))]; }
    return o;
  }
  const dias = a => [...new Set((Array.isArray(a) ? a : []).map(Number).filter(d => Number.isInteger(d) && d >= 1 && d <= 7))].sort((x, y) => x - y); // 1 lunes … 7 domingo
  const renglones = a => arregla((Array.isArray(a) ? a : []).map(renglon).filter(Boolean));
  /* Hora de la rutina: se guarda «07:00» y se lee «7:00 a.m.». */
  const hora = h => { const m = /^(\d{1,2}):(\d{2})$/.exec(typeof h === 'string' ? h : ''); return m && +m[1] < 24 && +m[2] < 60 ? m[1].padStart(2, '0') + ':' + m[2] : ''; };
  const horaTxt = h => { h = hora(h); if (!h) return ''; const n = +h.slice(0, 2); return (n % 12 || 12) + h.slice(2) + (n < 12 ? ' a.m.' : ' p.m.'); };
  const empaca = r => { const d = dias(r.dias), h = hora(r.hora), c = b64.de(JSON.stringify({ n: r.nombre, i: r.items, ...(d.length ? { d } : {}), ...(h ? { h } : {}), ...(h && r.avisa ? { a: 1 } : {}) })); return 'Rutina «' + r.nombre + '» para Entrenamiento\nENTRENA1.' + c + '.' + suma(c); };
  /* Todo lo del aparato en un solo texto, para cambiar de página o de teléfono. */
  const empacaTodo = e => { const c = b64.de(JSON.stringify(e)); return 'Todo mi Entrenamiento\nENTRENATODO1.' + c + '.' + suma(c); };
  function traeTodo(t) { const m = String(t).replace(/\s+/g, '').match(/ENTRENATODO1\.([\w-]+)\.([0-9a-z]+)/); if (!m || suma(m[1]) !== m[2]) return null; try { const e = JSON.parse(b64.a(m[1])); return e && typeof e === 'object' && !Array.isArray(e) ? e : null; } catch (_) { return null; } }
  function desempaca(t) {
    const m = [String(t), String(t).replace(/\s+/g, '')].map(x => x.match(/ENTRENA1\.([\w-]+)\.([0-9a-z]+)/)).find(x => x && suma(x[1]) === x[2]); if (!m) return null; // el segundo intento es por si el correo partió el renglón
    try { const d = JSON.parse(b64.a(m[1])), a = Array.isArray(d.i) ? d.i : [], items = arregla(a.map(renglon).filter(Boolean).slice(0, 30)), h = hora(d.h); return items.length ? { nombre: String(d.n || 'Rutina').slice(0, 60), items, faltan: a.length - items.length, dias: dias(d.d), hora: h, avisa: !!(h && d.a) } : null; } catch (_) { return null; }
  }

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
  const api = { FAMILIAS, ZONAS, NIVELES, EQUIPO, EQ, CAT, POR, familia, meta, cuanto, descanso, minutos, segundos, puede, armar, otro, recuerda, entender, equipoFinal, empaca, desempaca, empacaTodo, traeTodo, renglon, limpia, progresar, lista, DESCANSO, MUSCULOS, TIPOS, dias, delNivel, nivelDe, NOMBRE, letra, tramos, tramoDe, arregla, une, lleva, agrega, fija, esCal, separa, mueve, quita, sigue, antes, donde, renglones, hora, horaTxt };
  if (typeof module === 'object' && module.exports) module.exports = api; else raiz.Reglas = api;
})(typeof window === 'object' ? window : globalThis);
