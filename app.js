/* Pantallas de Entrenamiento: la misma página en la Mac, el iPhone y el iPad. */
(function () {
  'use strict';
  const R = window.Reglas, F = window.Figuras, puente = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.entrenamiento84;
  const MAC = !!puente || /[?&]mac\b/.test(location.search), CLAVE = 'entrenamiento84', app = document.getElementById('app');
  document.body.className = MAC ? 'mac' : 'movil';
  const hoy = (d = new Date()) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const corta = k => { const [a, m, d] = k.split('-').map(Number); return new Date(a, m - 1, d, 12).toLocaleDateString('es-MX', { day: 'numeric', month: 'short' }).replace('.', ''); };
  const X = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nuevoId = () => { const a = new Uint8Array(8); crypto.getRandomValues(a); return [...a].map(x => x.toString(16).padStart(2, '0')).join(''); };

  /* ---------- Datos ---------- */
  const conDias = (r, a) => { const d = R.dias(a); if (d.length) r.dias = d; else delete r.dias; return r; }; // los días de la semana de una rutina: 1 lunes … 7 domingo
  const conHora = (r, x) => { const h = R.hora(x.hora); if (h) r.hora = h; else delete r.hora; if (h && x.avisa) r.avisa = true; else delete r.avisa; return r; }; // una sola hora por rutina; sin hora no hay alarma
  function sano(e) {
    e = e && typeof e === 'object' ? e : {}; const o = (x, d) => x && typeof x === 'object' && !Array.isArray(x) ? x : d, n = { ...e, version: 1 };
    n.niveles = {}; n.rachas = {}; for (const f of R.FAMILIAS) { const t = R.familia(f).length; n.niveles[f] = Math.min(t, Math.max(1, Math.round(o(e.niveles, {})[f]) || 1)); n.rachas[f] = Math.min(2, Math.max(0, Math.round(o(e.rachas, {})[f]) || 0)); }
    n.pesos = {}; for (const k in o(e.pesos, {})) { const p = e.pesos[k]; if (R.POR[k] && p && p.kg > 0 && p.kg <= 500) n.pesos[k] = { kg: +p.kg, dia: String(p.dia || hoy()) }; }
    const p = o(e.pide, {}); n.pide = { zonas: (Array.isArray(p.zonas) ? p.zonas : []).filter(z => R.ZONAS.includes(z)), sin: (Array.isArray(p.sin) ? p.sin : []).filter(z => R.ZONAS.includes(z)), minutos: Math.max(0, Math.min(120, +p.minutos || 0)), cuantos: Math.max(0, Math.min(12, +p.cuantos || 0)), equipo: R.EQ.filter(q => (Array.isArray(p.equipo) ? p.equipo : ['barra', 'mancuernas']).includes(q)), nivel: [1, 2, 3].includes(p.nivel) ? p.nivel : 1, solo: Array.isArray(p.solo) ? p.solo.filter(q => R.EQ.includes(q)) : null, quita: (Array.isArray(p.quita) ? p.quita : []).filter(q => R.EQ.includes(q)), grupos: (Array.isArray(p.grupos) ? p.grupos : []).filter(g => typeof g === 'string') };
    if (!n.pide.zonas.length) n.pide.zonas = ['Cuerpo completo']; if (!e.pide) { n.pide.minutos = 35; n.pide.cuantos = 6; }
    const items = R.renglones, txt = (x, d) => typeof x === 'string' && x.trim() ? x.slice(0, 60) : d;
    n.rutina = items(e.rutina); n.dia = String(e.dia || ''); n.historial = Array.isArray(e.historial) ? e.historial : []; n.avisos = Array.isArray(e.avisos) ? e.avisos : [];
    n.hecha = e.hecha && Array.isArray(e.hecha.zonas) ? e.hecha : null; // de qué es la rutina en pantalla
    n.mias = (Array.isArray(e.mias) ? e.mias : []).filter(m => m && typeof m.id === 'string').map(m => conHora(conDias({ ...m, nombre: txt(m.nombre, 'Mi rutina'), items: items(m.items) }, m.dias), m));
    n.borrador = e.borrador && typeof e.borrador === 'object' ? conHora(conDias({ id: e.borrador.id || null, nombre: typeof e.borrador.nombre === 'string' ? e.borrador.nombre.slice(0, 60) : '', items: items(e.borrador.items) }, e.borrador.dias), e.borrador) : null;
    const me = o(e.memoria, {}); n.memoria = { ultimas: {}, usos: {}, vetados: (Array.isArray(me.vetados) ? me.vetados : []).filter(k => R.POR[k]) };
    for (const z in o(me.ultimas, {})) if (Array.isArray(me.ultimas[z])) n.memoria.ultimas[z] = me.ultimas[z].filter(k => R.POR[k]); for (const k in o(me.usos, {})) if (R.POR[k] && me.usos[k] > 0) n.memoria.usos[k] = +me.usos[k];
    const s = o(e.sesion, null); n.sesion = null;
    if (s) { const it = items(s.items); if (it.length && s.i >= 0 && s.i < it.length) n.sesion = { ...s, items: it, s: Math.max(0, Math.min(it[s.i].series - 1, +s.s || 0)), hechas: it.map((_, k) => ({ listas: +((s.hechas || [])[k] || {}).listas || 0, intentadas: +((s.hechas || [])[k] || {}).intentadas || 0 })), fase: ['serie', 'descanso', 'tiempo'].includes(s.fase) ? s.fase : 'serie', hist: (Array.isArray(s.hist) ? s.hist : []).filter(h => h && it[h.i] && h.s >= 0 && h.s < it[h.i].series) }; }
    return n;
  }
  const bib0 = () => ({ q: '', zona: '', equipo: '', nivel: 0, mus: '', esc: 0, tipos: [], anim: false });
  let local = null; if (!puente) { try { local = JSON.parse(localStorage.getItem(CLAVE + (MAC ? '-mac' : ''))); } catch (_) { local = null; } }
  let E = sano(puente ? window.ESTADO84 : local);
  const ui = { pant: 'rutina', sel: 0, det: false, opciones: false, texto: '', dice: '', no: false, aviso: '', fam: 'Empuje', niv: 0, kg: {}, fin: null, base: null, guardar: null, bib: bib0(), info: null, nmus: '', dest: '', elige: null, sale: null, va: null, pip: 0, traer: null, dicho: '', ver: 60, error: puente && window.ERROR84 || '' };
  function guarda() {
    if (puente) { puente.postMessage({ tipo: 'guardar', estado: JSON.stringify(E) }); return; }
    try { localStorage.setItem(CLAVE + (MAC ? '-mac' : ''), JSON.stringify(E)); ui.error = ''; } catch (_) { ui.error = 'No se pudo guardar en este aparato.'; }
  }
  const arma = () => R.armar(E.pide, E.niveles, E.memoria);
  const pon = a => { E.rutina = R.fija(a.items); E.dia = hoy(); E.hecha = { zonas: E.pide.zonas, sin: E.pide.sin, grupos: E.pide.grupos }; ui.aviso = a.aviso; ui.sel = 0; ui.guardar = null; };
  const nueva = () => pon(arma());
  const anota = () => { if (E.rutina.length) E.memoria = R.recuerda(E.memoria, E.rutina); }; // para que la siguiente sea distinta
  /* Rutina del día: la que tiene marcado el día de hoy. Si no hay, se arma sola como siempre. */
  const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'], diaSem = () => (new Date().getDay() + 6) % 7 + 1, hoyHecha = id => E.historial.some(h => h && h.mia === id && h.dia === hoy());
  const tocan = () => E.mias.filter(m => m.items.length && (m.dias || []).includes(diaSem()));
  const ponMia = m => { E.rutina = R.fija(copiaDe(m.items)); E.dia = hoy(); E.hecha = { zonas: [...new Set(m.items.map(i => R.POR[i.id].zona))], nombre: m.nombre, mia: m.id }; ui.aviso = ''; ui.sel = 0; ui.guardar = null; };
  const inicia = () => { const m = tocan().find(x => !hoyHecha(x.id)); if (m) ponMia(m); else nueva(); };
  const otroDia = vacia => { if (E.sesion || (E.dia === hoy() && !(vacia && !E.rutina.length))) return false; anota(); inicia(); return true; };
  /* Después de cambiar una rutina o sus días: lo que se ve hoy queda al corriente. `id` es la que acaba de recibir el día. */
  function refrescaHoy(id) { const ve = E.hecha && E.hecha.mia, m = ve && E.mias.find(x => x.id === ve); if (ve) { if (m && tocan().includes(m)) ponMia(m); else inicia(); } else if (id && !hoyHecha(id)) { const n = tocan().find(x => x.id === id); if (n) ponMia(n); } }
  /* Un borrador vacío o igual a la rutina guardada no es un borrador: no se queda colgado. */
  /* 96: con cambios sin guardar no se sale del editor, ni se abre otra rutina, sin decidir ahí mismo. */
  const nomB = () => { const b = E.borrador, m = b.id && E.mias.find(x => x.id === b.id); return b.nombre.trim() || (m ? m.nombre : 'Rutina nueva sin nombre'); };
  const cambio = () => { const b = E.borrador, m = b && b.id && E.mias.find(x => x.id === b.id), j = r => JSON.stringify([(r.nombre || '').trim(), R.fija(copiaDe(r.items)), R.dias(r.dias), R.hora(r.hora), !!r.avisa]); return !!b && (m ? j(m) !== j(b) : !!(b.items.length || b.nombre.trim() || R.dias(b.dias).length || R.hora(b.hora))); };
  const pideSalir = (a, v) => { if (!cambio()) return false; ui.sale = { a, v }; ui.info = null; ui.elige = null; return true; };
  const sigueA = s => { if (s.a === 'abre') window.Entrenamiento84.abre(s.v); else if (s.a !== 'mias') ACC[s.a](s.v); };
  function saleUI() {
    if (!ui.sale || !E.borrador) return ''; const n = E.borrador.items.length;
    return `<div class="velo" data-a="saleC"><aside class="hoja sale" role="alertdialog" aria-label="¿Guardar o descartar?"><div><h2>¿Guardar o descartar?</h2><p>«${X(nomB())}» tiene cambios sin guardar.${n ? '' : ' Para guardarla agrega al menos un ejercicio.'}</p></div><div class="dosb"><button class="b" data-a="saleD">Descartar</button><button class="b p" id="saleG" data-a="saleG" ${n ? '' : 'disabled'}>Guardar</button></div><button class="b" data-a="saleN">Seguir editando</button></aside></div>`;
  }
  function sueltaB() { const b = E.borrador; if (!b) return; const m = b.id && E.mias.find(x => x.id === b.id), j = r => JSON.stringify([(r.nombre || '').trim(), R.fija(copiaDe(r.items)), R.dias(r.dias), R.hora(r.hora), !!r.avisa]); if (b.items.length && !(m && j(m) === j(b))) return; E.borrador = null; guarda(); }
  otroDia(true);

  /* ---------- Piezas ---------- */
  const fig = (id, modo, clase) => `<div class="${clase || 'fig'}"><canvas data-fig="${id}" data-modo="${modo || 'mov'}" role="img" aria-label="${X(R.POR[id].nombre)}${modo === 'ini' ? ', inicio' : modo === 'fin' ? ', final' : ', en movimiento'}"></canvas></div>`;
  /* 97: animación de ExerciseDB en lugar del dibujo grande. Se pide al verla, vive en memoria y nunca se guarda; si algo falla queda el dibujo. */
  const ANIMA = window.Animaciones95 || {}, conAnima = id => Object.hasOwn(ANIMA, id), vivas = new Map(), CREDITO = 'ExerciseDB V1, de AscendAPI.';
  const animada = (id, modo, clase) => conAnima(id) ? fig(id, modo, (clase || 'fig') + ' viva').replace('<div', `<div data-viva="${id}"`) : fig(id, modo, clase);
  const creditoUI = id => conAnima(id) ? `<p class="sub credito" data-credito="${id}" aria-live="polite"></p>` : '';
  let pedidas = [], pidiendo = false, pausa = 0;
  function anima() { // coloca las que ya llegaron y pide, de una en una, las que están a la vista
    const l = [...app.querySelectorAll('[data-viva]')], ahora = Date.now(), van = {}, faltan = []; if (!l.length) { vivas.forEach(v => { v.imgs = []; }); return; }
    for (const n of l) {
      const id = n.dataset.viva, k = van[id] = id in van ? van[id] + 1 : 0, c = n.getBoundingClientRect(), cerca = c.width && c.bottom > -150 && c.top < innerHeight + 150; let v = vivas.get(id);
      if (!v || (v.url && ahora > v.vence && !v.imgs.some(g => g.isConnected))) vivas.set(id, v = { imgs: [], otra: 0 });
      if (!v.url) { if (cerca && ahora >= v.otra) faltan.push([n.closest('.velo') ? 0 : 1, id]); continue; }
      let g = v.imgs[k]; if (!g && cerca) { g = v.imgs[k] = new Image(); g.draggable = false; g.referrerPolicy = 'no-referrer'; g.alt = R.POR[id].nombre + ', animación'; g.onload = () => { g.dataset.ok = '1'; anima(); }; g.onerror = () => { v.imgs = []; v.url = ''; v.falla = true; v.otra = Date.now() + 60000; anima(); }; g.src = v.url; }
      if (g) { if (g.parentNode !== n) n.append(g); n.classList.toggle('animada', g.dataset.ok === '1'); }
    }
    vivas.forEach((v, id) => { if (!(id in van)) v.imgs = []; });
    app.querySelectorAll('[data-credito]').forEach(n => { const v = vivas.get(n.dataset.credito) || {}, t = (v.imgs || []).some(g => g && g.dataset.ok) ? 'Animación: ' + CREDITO : v.falla ? 'No se pudo cargar la animación; se muestra el dibujo.' : 'Cargando la animación…'; if (n.textContent !== t) n.textContent = t; });
    pedidas = pedidas.filter(t => t > ahora - 15000); if (faltan.length && !pidiendo && ahora >= pausa && pedidas.length < 7) pideA(faltan.sort((a, b) => a[0] - b[0])[0][1]); // ExerciseDB corta si se le pregunta muy seguido
  }
  function pideA(id) {
    const v = vivas.get(id), corta = new AbortController(), reloj = setTimeout(() => corta.abort(), 10000); pidiendo = true; pedidas.push(Date.now());
    fetch('https://oss.exercisedb.dev/api/v1/exercises/' + ANIMA[id], { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: corta.signal }).then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => {
      const u = new URL(j.data.gifUrl); if (j.data.exerciseId !== ANIMA[id] || u.protocol !== 'https:' || !/(^|\.)exercisedb\.dev$/.test(u.hostname)) throw 0; v.url = u.href; v.vence = Date.now() + 3600000; v.falla = false;
    }).catch(() => { v.falla = true; v.otra = Date.now() + 60000; pausa = Date.now() + 3000; }).finally(() => { clearTimeout(reloj); pidiendo = false; anima(); });
  }
  addEventListener('online', () => { pausa = 0; vivas.forEach(v => { v.otra = 0; }); anima(); }); setInterval(() => { if (document.visibilityState === 'visible') anima(); }, 500);
  const pares = id => `<div class="pares"><div class="par">${fig(id, 'ini')}Inicio</div><div class="par">${fig(id, 'fin')}Final</div></div>`;
  const sub = e => e.zona + ' · ' + R.NIVELES[R.nivelDe(e)];
  const eqTxt = e => e.equipo.length ? e.equipo.map(q => R.EQUIPO[q]).join(' y ').replace(/ y ([A-Z])/g, (_, c) => ' y ' + c.toLowerCase()) : 'Sin equipo';
  const nEq = q => q.length === R.EQ.length ? 'Todo el equipo' : q.length ? R.lista(q.map(x => R.EQUIPO[x])).replace(/^./, c => c.toUpperCase()) : 'Sin equipo';
  const usa = p => p.solo ? p.solo.filter(q => !p.quita.includes(q)) : p.equipo.filter(q => !p.quita.includes(q));
  const zonaTxt = p => R.lista(p.zonas, 'y', true) + (p.grupos && p.grupos.length ? ' (' + R.lista(p.grupos) + ')' : '') + (p.sin.length ? ' sin ' + R.lista(p.sin) : '');
  const chip = (acc, v, on, txt) => `<button type="button" class="chip" data-a="${acc}" data-v="${X(v)}" aria-pressed="${on}">${X(txt || v)}</button>`;
  const kgDe = id => { if (ui.kg[id] !== undefined) return ui.kg[id]; const i = E.sesion && E.sesion.items.find(x => x.id === id && x.kg); return i ? i.kg : E.pesos[id] ? E.pesos[id].kg : 0; };
  function pesoUI(e) {
    if (!e.peso) return '';
    const u = E.pesos[e.id], k = kgDe(e.id);
    return `<div><b class="t">${e.peso}</b><div class="peso" style="margin-top:6px"><button class="b" data-a="kg" data-v="-1" data-id="${e.id}" aria-label="Un kilo menos">−</button><input inputmode="decimal" data-kg="${e.id}" value="${k || ''}" placeholder="0" aria-label="Kilos"><button class="b" data-a="kg" data-v="1" data-id="${e.id}" aria-label="Un kilo más">+</button><span>kg</span></div><div class="sub">${u ? 'Último: ' + u.kg + ' kg · ' + corta(u.dia) : 'Todavía sin peso registrado'}</div></div>`;
  }

  /* ---------- Rutina de hoy ---------- */
  const veces = i => { const e = R.POR[i.id]; return R.cuanto(i) + (e.seg ? ' segundos' : ' veces'); };
  const bloquesTxt = it => { const n = {}; R.tramos(it).forEach(t => { if (t.n > 1) n[R.NOMBRE(t.n)] = (n[R.NOMBRE(t.n)] || 0) + 1; }); const l = Object.keys(n).map(k => n[k] + ' ' + k.toLowerCase() + (n[k] > 1 ? 's' : '')); return l.length ? ' · ' + R.lista(l) : ''; };
  const resumen = it => { if (!it.length) return 'Sin ejercicios'; const p = new Set(it.map(i => !!R.POR[i.id].peso)), ser = [...new Set(it.map(i => i.series))]; return `${p.size === 2 ? 'Calistenia y pesas' : p.has(true) ? 'Pesas' : 'Calistenia'} · ${it.length} ${it.length === 1 ? 'ejercicio' : 'ejercicios'} · ${ser.length === 1 ? ser[0] + (ser[0] === 1 ? ' serie' : ' series') + (it.length > 1 ? ' cada uno' : '') : 'de ' + Math.min(...ser) + ' a ' + Math.max(...ser) + ' series'}${bloquesTxt(it)} · unos ${R.minutos(it)} min`; };
  const cabeza = () => E.hecha && E.hecha.nombre ? E.hecha.nombre : zonaTxt({ sin: [], ...(E.hecha || E.pide) });
  const diceHTML = () => { const p = E.pide; if (!ui.dice && !ui.texto && E.hecha && E.hecha.mia) return 'Es tu rutina para hoy, ' + new Date().toLocaleDateString('es-MX', { weekday: 'long' }) + horaDe(mia(E.hecha.mia)).replace(/\.$/, '') + '. Si prefieres otra, escríbela o abre Opciones.'; return X(ui.dice || zonaTxt(p) + ' · ' + R.NIVELES[p.nivel] + ' · ' + (p.minutos ? p.minutos + ' min' : 'sin límite de tiempo') + ' · ' + nEq(usa(p))) + (ui.aviso ? ' <b>' + X(ui.aviso) + '</b>' : ''); };
  const horaDe = m => m && m.hora ? (/^0?1:|^13:/.test(m.hora) ? ', a la ' : ', a las ') + R.horaTxt(m.hora) : '', conHoraN = m => m.nombre + (m.hora ? ' · ' + R.horaTxt(m.hora) : '');
  const conValor = (a, v) => v && !a.includes(v) ? [...a, v].sort((x, y) => x - y) : a; // si escribes 25 minutos, aparece y queda marcado el 25
  function opcionesHTML() {
    const p = E.pide, hoyS = [...(p.solo ? [p.solo.length ? 'Sólo con ' + R.lista(p.solo.map(q => R.EQUIPO[q])) : 'Sin equipo'] : []), ...p.quita.map(q => 'Sin ' + R.EQUIPO[q].toLowerCase()), ...p.sin.map(z => 'Sin ' + z.toLowerCase()), ...p.grupos.map(g => 'Sólo ' + g.toLowerCase())], v = E.memoria.vetados.length;
    return `<b>Zona</b><div class="chips">${R.ZONAS.map(z => chip('zona', z, p.zonas.includes(z))).join('')}</div>
        <b>Nivel</b><div class="chips">${[1, 2, 3].map(n => chip('dif', n, p.nivel === n, R.NIVELES[n])).join('')}</div>
        <b>Minutos</b><div class="chips">${chip('min', 0, !p.minutos, 'Sin límite')}${conValor([10, 15, 20, 30, 35, 45, 60], p.minutos).map(m => chip('min', m, p.minutos === m)).join('')}</div>
        <b>Ejercicios</b><div class="chips">${chip('cuantos', 0, !p.cuantos, 'Los que quepan')}${conValor([3, 4, 5, 6, 8, 10], p.cuantos).map(m => chip('cuantos', m, p.cuantos === m)).join('')}</div>
        <b>Equipo que tengo</b><div class="chips">${chip('equipo', 'todo', p.equipo.length === R.EQ.length, 'Tengo todo')}${chip('equipo', '', !p.equipo.length, 'Sin equipo')}${R.EQ.map(q => chip('equipo', q, p.equipo.includes(q), R.EQUIPO[q])).join('')}</div>
        ${hoyS.length ? `<b>Sólo para esta</b><div class="chips">${hoyS.map(t => `<button type="button" class="chip" data-a="quitaHoy" aria-pressed="true">${X(t)} ✕</button>`).join('')}</div>` : ''}
        ${v ? `<b>No me gusta</b><div class="chips"><button type="button" class="chip" data-a="vetados">${v} ${v === 1 ? 'ejercicio' : 'ejercicios'} · ver o activar</button></div>` : ''}`;
  }
  const guardarUI = () => ui.guardar === null ? '' : `<form class="nota guarda" data-a="guardarF"><label for="nombreR">Nombre</label><input id="nombreR" maxlength="60" value="${X(ui.guardar)}" autocomplete="off" enterkeyhint="done"><button class="b p" type="submit">Guardar</button><button class="b" type="button" data-a="noGuardar">Cancelar</button></form>`;
  const dichoUI = () => ui.dicho ? `<div class="nota bien" role="status"><span>${X(ui.dicho)}</span></div>` : '';
  const tocanUI = () => { const t = tocan(), ve = E.hecha && E.hecha.mia; return t.length && (t.length > 1 || t[0].id !== ve) ? `<div class="nota toca"><b>Hoy te toca:</b><div class="chips">${t.map(m => chip('ponHoy', m.id, m.id === ve, conHoraN(m) + (hoyHecha(m.id) ? ' · hecha ✓' : ''))).join('')}</div></div>` : ''; };
  const diasUI = (a, id) => `<div class="dias" role="group" aria-label="Días de la semana">${DIAS.map((d, k) => `<button type="button" class="chip" data-a="dia" data-v="${k + 1}" data-id="${id}" aria-pressed="${(a || []).includes(k + 1)}">${d}</button>`).join('')}</div>`;
  const elige = (h, id, ops, v, t) => `<select data-h="${h}" data-id="${id}" id="h-${h}-${id}" aria-label="${t}">${ops.map(([a, b]) => `<option value="${a}" ${String(v) === String(a) ? 'selected' : ''}>${b}</option>`).join('')}</select>`;
  function horaUI(r, id) {
    const h = R.hora(r.hora), n = h ? +h.slice(0, 2) : -1, falta = !h ? '' : r.avisa && !(r.dias || []).length ? 'Marca los días para que suene.' : r.avisa && !MAC ? 'Suena en tu Mac, si la rutina está ahí. Aquí no suena.' : '';
    return `<div class="hora"><span>Hora</span><div class="reloj">${elige('h', id, [['', 'Sin hora']].concat([...Array(12)].map((_, k) => [k + 1, k + 1])), h ? n % 12 || 12 : '', 'Hora')}${h ? '<b>:</b>' + elige('m', id, [...new Set([0, 15, 30, 45, +h.slice(3)])].sort((a, b) => a - b).map(k => [k, String(k).padStart(2, '0')]), +h.slice(3), 'Minutos') + elige('t', id, [[0, 'a.m.'], [1, 'p.m.']], n < 12 ? 0 : 1, 'a.m. o p.m.') : ''}</div><button type="button" class="avisa" role="switch" data-a="avisa" data-id="${id}" aria-checked="${!!(h && r.avisa)}" ${h ? '' : 'disabled'}><i aria-hidden="true"></i>Avisarme</button>${falta ? `<em>${falta}</em>` : ''}</div>`;
  }
  /* Al elegir la hora por primera vez queda en punto, p.m. y con «Avisarme» encendido; se ve ahí mismo y se puede cambiar.
     Los minutos van de 15 en 15; una hora guardada antes con otros minutos se respeta hasta que se cambia. */
  function ponHora(t) {
    const r = t.dataset.id ? mia(t.dataset.id) : E.borrador; if (!r) return; const a = R.hora(r.hora), k = t.dataset.h, v = t.value; let h = a ? +a.slice(0, 2) : 0, m = a ? +a.slice(3) : 0, tarde = a ? h >= 12 : true; h = h % 12;
    if (k === 'h') { if (!v) { conHora(r, {}); guarda(); return; } h = +v % 12; } else if (k === 'm') m = +v; else tarde = v === '1'; m -= m % 15;
    conHora(r, { hora: String(h + (tarde ? 12 : 0)).padStart(2, '0') + ':' + String(m).padStart(2, '0'), avisa: a ? r.avisa : true }); ui.dicho = ''; guarda();
  }
  function vRutina() {
    const it = E.rutina, s = E.sesion, e = it[ui.sel] && R.POR[it[ui.sel].id];
    return `<section class="pant">
      <header class="cab"><div><h1>Rutina de hoy · ${X(cabeza())}</h1><p class="sub">${resumen(it)}</p></div><div class="bot"><button class="b" data-a="guardar" ${it.length ? '' : 'disabled'}>Guardar</button><button class="b" data-a="mias">Mis rutinas</button><button class="b" data-a="niveles">Mis niveles</button><button class="b p" data-a="empezar" ${it.length ? '' : 'disabled'}>Empezar</button></div></header>
      ${ui.error ? `<div class="nota"><span class="dice no">${X(ui.error)}</span></div>` : ''}${guardarUI()}${dichoUI()}
      ${tocanUI()}${s ? `<div class="nota"><span><b>Tienes una rutina a la mitad.</b> ${X(R.POR[s.items[s.i].id].nombre)} · ${R.donde(s.items, s.i, s.s)}</span><button class="b p" data-a="continuar">Continuar</button><button class="b" data-a="descartar" data-seguro="¿Descartar? Toca otra vez">Descartar</button></div>` : ''}
      <form class="armar" data-a="armar"><div class="fila"><input id="texto" value="${X(ui.texto)}" placeholder="Escribe o dicta: «espalda con poleas en 30 minutos»" aria-label="Qué quieres entrenar" autocomplete="off" enterkeyhint="go"><button class="b" type="submit">Armar</button><button class="b" type="button" data-a="opciones" aria-expanded="${ui.opciones}">Opciones ${ui.opciones ? '▴' : '▾'}</button></div>
      <p class="dice ${ui.no ? 'no' : ''}" id="dice">${diceHTML()}</p>
      ${ui.opciones ? `<div class="op" id="op">${opcionesHTML()}</div>` : ''}</form>
      <div class="cuerpo"><div class="tarjetas">${it.map((i, k) => { const x = R.POR[i.id], t = R.tramoDe(it, k); return `<div class="tar ${k === ui.sel ? 'sel' : ''}">${t.n > 1 ? `<span class="et a une">${R.NOMBRE(t.n)} · ${R.letra(k - t.ini)}</span>` : ''}<button class="abre" data-a="ver" data-v="${k}" aria-label="${X(x.nombre)}: ver cómo se hace">${fig(i.id)}<span class="pie"><span><span class="nom">${x.nombre}</span><span class="fam">${sub(x)}</span></span><span class="meta">${R.meta(x, i)}</span></span></button><div class="mini"><button data-a="otro" data-v="${k}" aria-label="Cambiar ${X(x.nombre)} por otro">Cambiar</button><button data-a="vetar" data-v="${k}" aria-label="No me gusta ${X(x.nombre)}">No me gusta</button></div></div>`; }).join('')}</div>
      ${e ? detalle(e, it[ui.sel]) : ''}</div>
      <button class="b p abajo" data-a="empezar" ${it.length ? '' : 'disabled'}>Empezar</button></section>`;
  }
  function detalle(e, item) {
    let cambio = '';
    if (e.nivel) { const f = R.familia(e.familia), a = f[e.nivel - 2], b = f[e.nivel]; cambio = `<div class="cambio"><b class="t">Cambiar de nivel</b><button data-a="cambiar" data-v="-1" ${a ? '' : 'disabled'}>Más fácil <b>${a ? a.nombre : 'Es el primero'}</b></button><button data-a="cambiar" data-v="1" ${b ? '' : 'disabled'}>Más difícil <b>${b ? b.nombre : 'Es el último'}</b></button></div>`; }
    return `<aside class="det ${ui.det ? 'abierto' : ''}" aria-label="Detalle del ejercicio"><button class="b cerrar" data-a="cerrar">Cerrar</button><div><h2>${e.nombre}</h2><p class="sub">${sub(e)} · ${eqTxt(e)} · ${R.meta(e, item)}</p></div>${animada(e.id, 'mov', 'grande')}${creditoUI(e.id)}${pares(e.id)}<div><b class="t">Cómo se hace</b><ol>${e.pasos.map(x => `<li>${x}</li>`).join('')}</ol></div>${pesoUI(e)}<div class="dosb"><button class="b" data-a="otro" data-v="${ui.sel}">Cambiar</button><button class="b" data-a="vetar" data-v="${ui.sel}">No me gusta</button></div>${cambio}</aside>`;
  }

  /* ---------- Entrenando ---------- */
  const reloj = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const va = s => { const t = Math.max(0, Math.floor((Date.now() - (s.desde || Date.now())) / 1000)); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };
  const parte = s => Math.max(0, Math.min(100, (s.fin - Date.now()) / (s.largo || 60000) * 100)).toFixed(1) + '%';
  const resto = s => `<div class="resto" aria-hidden="true"><i id="resto" style="width:${parte(s)}"></i></div>`;
  function vEntrenando() {
    const s = E.sesion, it = s.items[s.i], e = R.POR[it.id], des = s.fase === 'descanso', ant = `<button class="b" data-a="anterior" ${s.i || s.s ? '' : 'disabled'}>‹ Anterior</button>`;
    const tramos = s.items.map((x, k) => `<i style="--v:${Math.min(100, Math.round(s.hechas[k].intentadas / x.series * 100))}%"></i>`).join('');
    const que = veces(it);
    const lado = des
      ? `<h1>Descanso</h1><p class="donde">${R.donde(s.items, s.i, s.s)}</p><p class="sub">Sigue: ${X(e.nombre)}</p><div class="enorme" id="reloj" role="timer">${reloj(s.fin - Date.now())}</div>${resto(s)}<p>${que + (e.lado ? ' por lado' : '')}${e.peso && kgDe(e.id) ? ' · ' + kgDe(e.id) + ' kg' : ''}</p><div class="acc"><div class="dos"><button class="b" data-a="mas15">+ 15 s</button><button class="b p" data-a="seguir">Seguir ya</button></div>${ant}</div>`
      : `<h1>${e.nombre}</h1><p class="donde">${R.donde(s.items, s.i, s.s)}</p><div class="enorme" ${s.fase === 'tiempo' ? 'id="reloj" role="timer"' : ''}>${s.fase === 'tiempo' ? reloj(s.fin - Date.now()) : que}</div>${s.fase === 'tiempo' ? resto(s) : `<p class="corre">Tiempo de esta serie: <b id="corre">${va(s)}</b></p>`}${e.lado ? '<p><b>Por lado:</b> primero uno y luego el otro.</p>' : ''}<p>${e.clave}</p>${pesoUI(e)}<div class="acc">${e.seg && s.fase === 'serie' ? `<button class="b p" data-a="cuenta">Empezar ${R.cuanto(it)} s</button>` : '<button class="b p" data-a="lista">Serie lista</button>'}<div class="dos atras">${ant}<button class="liga" data-a="incompleta">No la completé</button></div></div>`;
    return `<section class="pant"><header class="barra"><button class="b" data-a="salir">Salir</button><div class="tramos" aria-hidden="true">${tramos}</div></header><div class="ent"><div class="escena">${animada(e.id)}${creditoUI(e.id)}${ui.va ? `<p class="va" id="va" role="status">${X(ui.va.txt)}</p>` : ''}</div><div class="lado">${pares(e.id)}${lado}</div></div></section>`;
  }
  function empezar(items, nombre, mia) { items = R.fija(copiaDe(items)); items.forEach(i => { if (i.kg) ui.kg[i.id] = i.kg; }); E.sesion = { id: nuevoId(), nombre: nombre || undefined, ...(mia ? { mia } : {}), items: items.map(i => ({ ...i })), i: 0, s: 0, fase: 'serie', fin: 0, desde: Date.now(), hist: [], inicio: Date.now(), hechas: items.map(() => ({ listas: 0, intentadas: 0 })) }; ui.pant = 'entrenando'; ui.dicho = ''; ui.va = null; }
  const cronometra = (s, fase, seg) => { s.fase = fase; s.largo = seg * 1000; s.fin = Date.now() + s.largo; ui.pip = 0; };
  /* Al acabar el descanso sigue solo: la serie por repeticiones queda lista y la de segundos arranca su cuenta. */
  function arranca() {
    const s = E.sesion, it = s.items[s.i], e = R.POR[it.id]; s.desde = Date.now(); if (e.seg) cronometra(s, 'tiempo', R.cuanto(it)); else s.fase = 'serie';
    const t = R.tramoDe(s.items, s.i); ui.va = { t: Date.now(), txt: t.n > 1 && (s.s || s.i > t.ini) ? `¡Va la vuelta ${s.s + 1} de ${it.series}!` : t.n > 1 ? `Sigue ${R.NOMBRE(t.n).toLowerCase()}: ${e.nombre}` : s.s ? `¡Va la serie ${s.s + 1} de ${it.series}!` : `Siguiente ejercicio: ${e.nombre}` }; guarda();
  }
  function anterior() { // regresa a la serie previa y borra lo que se había anotado de ella
    const s = E.sesion; if (!s || !(s.i || s.s)) return; const u = s.hist.pop() || R.antes(s.items, s.i, s.s), i = u.i, k = u.s, h = s.hechas[i];
    h.intentadas = Math.max(0, h.intentadas - 1); h.listas = Math.min(h.intentadas, Math.max(0, h.listas - (u.b ? 1 : 0))); s.i = i; s.s = k; s.fase = 'serie'; s.fin = 0; s.desde = Date.now(); ui.va = null; guarda();
  }
  function serie(bien) {
    const s = E.sesion; if (!s || s.fase === 'descanso') return; const it = s.items[s.i], e = R.POR[it.id], h = s.hechas[s.i];
    h.intentadas++; if (bien) h.listas++; s.hist.push({ i: s.i, s: s.s, b: !!bien }); ui.va = null;
    if (e.peso && kgDe(e.id) > 0) E.pesos[e.id] = { kg: kgDe(e.id), dia: hoy() };
    const n = R.sigue(s.items, s.i, s.s); if (!n) return terminar(); const dentro = n.i > s.i && n.s === s.s && R.tramoDe(s.items, n.i).ini <= s.i; s.i = n.i; s.s = n.s;
    s.desde = Date.now(); if (!n.pausa) { s.fase = 'serie'; if (dentro) ui.va = { t: Date.now(), txt: 'Sin descanso: ' + R.POR[s.items[s.i].id].nombre }; guarda(); return; } cronometra(s, 'descanso', n.pausa); guarda();
  }
  function terminar() {
    const s = E.sesion, hechos = s.items.map((x, k) => ({ id: x.id, series: x.series, listas: s.hechas[k].listas, intentadas: s.hechas[k].intentadas, kg: E.pesos[x.id] && R.POR[x.id].peso ? E.pesos[x.id].kg : undefined }));
    // para subir de nivel sólo cuentan los ejercicios con sus repeticiones completas, no los que bajaste a mano
    const enteros = hechos.filter((x, k) => R.cuanto(s.items[k]) >= (R.POR[x.id].seg || R.POR[x.id].reps));
    const p = R.progresar(E.niveles, E.rachas, enteros), min = Math.max(1, Math.round((Date.now() - s.inicio) / 60000)), listas = hechos.reduce((a, x) => a + x.listas, 0), total = hechos.reduce((a, x) => a + x.series, 0);
    E.niveles = p.niveles; E.rachas = p.rachas; E.historial.push({ id: s.id, dia: hoy(), min, listas, total, hechos, ...(s.mia ? { mia: s.mia } : {}) }); if (E.historial.length > 1000) E.historial = E.historial.slice(-1000); E.memoria = R.recuerda(E.memoria, s.items); E.sesion = null;
    ui.fin = { id: s.id, dia: hoy(), n: hechos.length, min, listas, total, subio: p.subio, habito: puente ? { estado: 'espera' } : null, fig: s.items[s.items.length - 1].id }; ui.pant = 'fin';
    if (!puente) E.avisos = [...E.avisos, { id: s.id, dia: hoy(), n: hechos.length, min, abierto: false }].slice(-20);
    const antes = ui.aviso; inicia(); ui.aviso = antes; guarda(); suena(3);
    if (puente) puente.postMessage({ tipo: 'terminada', dia: hoy(), id: s.id });
  }
  /* iPhone y iPad: un Atajo anota la rutina en la lista «Entrenamiento» de Recordatorios; la Mac la lee ahí. */
  const ligaAtajo = a => 'shortcuts://run-shortcut?name=' + encodeURIComponent('Entrenamiento terminado') + '&input=text&text=' + encodeURIComponent(`Entrenamiento terminado · ${a.dia} · ${a.n} ejercicios · ${a.min} min · ${a.id}`);
  function vFin() {
    const f = ui.fin, h = f.habito, a = E.avisos.find(x => x.id === f.id); let aviso = '';
    if (h) aviso = { espera: '<div class="nota"><span>Marcando tu hábito…</span></div>', marcado: `<div class="nota bien"><span>✓ Hábito «${X(h.nombre)}» marcado hoy</span></div>`, ya: `<div class="nota bien"><span>✓ «${X(h.nombre)}» ya estaba marcado hoy; no se repite</span></div>`,
      libre: `<div class="nota"><span>Hoy no toca «${X(h.nombre)}» en tu programación. La rutina quedó guardada.</span></div>`, falta: '<div class="nota"><span>No encuentro el hábito «Entrenar». ¿Lo creo y lo marco hoy?</span><button class="b p" data-a="crear">Crear y marcar</button><button class="b" data-a="nocrear">No</button></div>',
      no: '<div class="nota"><span>No se creó el hábito. La rutina quedó guardada.</span></div>', error: `<div class="nota"><span class="dice no">${X(h.detalle || 'No se pudo marcar el hábito.')}</span></div>` }[h.estado] || '';
    else aviso = `<div class="nota"><span>${a && a.abierto ? 'Aviso enviado al Atajo. La Mac marcará el hábito cuando esté encendida.' : 'Para marcar el hábito en la Mac:'}</span><a class="b ${a && a.abierto ? '' : 'p'}" style="display:inline-flex;align-items:center;text-decoration:none" href="${a ? X(ligaAtajo(a)) : '#'}" data-a="avisar">${a && a.abierto ? 'Repetir aviso' : 'Avisar a la Mac'}</a></div>`;
    return `<section class="pant"><div class="fin">${fig(f.fig, 'mov', 'grande')}<h1>Rutina terminada</h1><p class="sub">${f.n} ${f.n === 1 ? 'ejercicio' : 'ejercicios'} · ${f.listas} de ${f.total} series completas · ${f.min} min</p>${f.subio.map(x => `<div class="nota bien"><span>Subiste de nivel en ${x.familia}: ${x.nombre}</span></div>`).join('')}${aviso}<button class="b" data-a="rutina">Volver a la rutina</button></div></section>`;
  }

  /* ---------- Mis niveles: ver no cambia nada; sólo «Entrenar en este nivel» ---------- */
  const barritas = f => { const n = E.niveles[f]; return `<div class="tramos" aria-hidden="true">${R.familia(f).map((_, k) => `<i style="--v:${k < n ? 100 : 0}%"></i>`).join('')}</div>`; };
  const vas = f => { const l = R.familia(f), n = E.niveles[f]; return `Vas en el nivel ${n} de ${l.length} · ${l[n - 1].nombre}`; };
  const estado = (e, n) => e.nivel < n ? ['v', 'Logrado'] : e.nivel === n ? ['a', 'Vas aquí'] : e.nivel === n + 1 ? ['', 'Sigue'] : ['', 'Después'];
  const volver = '<button class="b" data-a="rutina">Volver a la rutina</button>';
  const trabaja = e => e.grupo + (e.mas.length ? ' · ayuda ' + R.lista(e.mas).toLowerCase() : ''), tiempo = e => 'unos ' + R.minutos([{ id: e.id, series: e.series }]) + ' min', cuantos = n => n + (n === 1 ? ' ejercicio' : ' ejercicios');
  /* Con listas largas se dibujan de 60 en 60; al acercarse al final aparecen las siguientes. */
  let LOTE = null; const lote = (l, f) => { LOTE = { l, f, n: Math.min(l.length, ui.ver) }; return l.slice(0, LOTE.n).map(f).join('') + (LOTE.n < l.length ? '<i class="sigue" id="sigue"></i>' : ''); };
  function masCartas() { const n = document.getElementById('sigue'); if (!n || !LOTE || n.getBoundingClientRect().top > innerHeight + 500) return; const a = LOTE.n; LOTE.n = ui.ver = Math.min(LOTE.l.length, a + 60); n.insertAdjacentHTML('beforebegin', LOTE.l.slice(a, LOTE.n).map(LOTE.f).join('')); if (LOTE.n >= LOTE.l.length) n.remove(); }
  const carta = (e, uno, bot) => `<div class="tar"><button class="abre" data-a="info" data-v="${e.id}" aria-label="${X(e.nombre)}: ver cómo se hace">${fig(e.id)}<span class="nom">${e.nombre}</span>${conAnima(e.id) ? '<span class="marca">▶︎ Animación</span>' : ''}<span class="fam">${uno}</span><span class="fam">${eqTxt(e)}</span><span class="fam">${R.meta(e)} · ${tiempo(e)}</span></button><div class="mini">${bot}</div></div>`;
  /* «Agregar a rutina»: pregunta una vez a cuál y la recuerda mientras sigues escogiendo. */
  const destDe = k => { const b = E.borrador, m = k && E.mias.find(x => x.id === k); if (k === 'hoy') return { k, nombre: 'Rutina de hoy', items: E.rutina }; if (b && (k === 'bor' || b.id === k)) return { k: 'bor', nombre: (b.nombre || 'Rutina nueva') + ' (sin guardar)', items: b.items }; return m ? { k, nombre: m.nombre, items: m.items } : null; };
  const botSuma = e => { const d = destDe(ui.dest), ya = d && d.items.some(i => i.id === e.id); return `<button data-a="suma" data-v="${e.id}" class="${ya ? 'ya' : ''}" aria-label="${ya ? 'Agregar otra vez' : 'Agregar a rutina'}: ${X(e.nombre)}">${ya ? '✓ Agregado · otra vez' : 'Agregar a rutina'}</button>`; };
  const destUI = () => { const d = destDe(ui.dest); return (d ? `<div class="nota dest" role="status"><span>Agregando a <b>${X(d.nombre)}</b> · ${cuantos(d.items.length)}</span><button class="b" data-a="cambiaDest">Cambiar</button><button class="b" data-a="verDest">Ver rutina</button></div>` : '') + dichoUI(); };
  function eligeUI() {
    if (ui.elige === null) return ''; const e = R.POR[ui.elige], b = E.borrador, op = (k, t, x) => `<button class="b dop" data-a="ponDest" data-v="${k}"><b>${X(t)}</b><span>${x}</span></button>`;
    return `<div class="velo" data-a="cierraElige"><aside class="hoja" role="dialog" aria-label="Elegir rutina"><div class="hcab"><div><h2>¿A qué rutina${e ? ' lo agrego' : ' agrego'}?</h2><p class="sub">${e ? e.nombre + '. ' : ''}Los siguientes irán a la misma.</p></div><button class="b" data-a="cierraElige">Cerrar</button></div>${op('hoy', 'Rutina de hoy', cuantos(E.rutina.length))}${b ? op('bor', destDe('bor').nombre, cuantos(b.items.length)) : op('nueva', 'Rutina nueva', 'La armas ahora y le pones nombre al guardar')}${E.mias.filter(m => !b || b.id !== m.id).map(m => op(m.id, m.nombre, cuantos(m.items.length))).join('')}</aside></div>`;
  }
  function suma(id) {
    let d = destDe(ui.dest); if (!d) { ui.elige = id; ui.info = null; return; } if (d.k === 'hoy' && otroDia()) d = destDe('hoy');
    ui.dicho = ''; ui.info = null; if (d.items.length >= 30) { ui.dicho = 'El máximo son 30 ejercicios por rutina.'; return; } const i = { id, series: R.POR[id].series }; if (E.pesos[id] && d.k !== 'hoy') i.kg = E.pesos[id].kg; R.agrega(d.items, i); guarda();
  }
  function vNiveles() {
    const f = ui.fam, l = R.familia(f), n = E.niveles[f]; if (ui.niv) return vNivel(l[ui.niv - 1], l, n);
    return `<section class="pant"><header class="cab"><div><h1>Mis niveles</h1><p class="sub">Toca un nivel para ver todos sus ejercicios y agregarlos a tu rutina. Verlo no cambia tu avance.</p></div><div class="bot">${volver}</div></header>
      <div class="fams">${R.FAMILIAS.map(x => `<button class="fa ${x === f ? 'sel' : ''}" data-a="fam" data-v="${x}" aria-pressed="${x === f}"><span>${x}<em>${E.niveles[x]} de ${R.familia(x).length}</em></span>${barritas(x)}</button>`).join('')}</div>
      <p class="vas"><b>${f}:</b> ${vas(f)}</p>
      <div class="nivs">${l.map(e => { const et = estado(e, n); return `<button class="tar ${e.nivel === n ? 'sel' : ''}" data-a="niv" data-v="${e.nivel}"><span class="arr"><span>Nivel ${e.nivel}</span><span class="et ${et[0]}">${et[1]}</span></span>${fig(e.id)}<span class="ntx"><span class="nom" data-n="Nivel ${e.nivel}">${e.nombre}</span><span class="fam">${trabaja(e)}</span><span class="fam">${eqTxt(e)} · ${tiempo(e)}</span><span class="hay">${cuantos(R.delNivel(f, e.nivel).length)}</span></span></button>`; }).join('')}</div></section>`;
  }
  function vNivel(e, l, n) {
    const et = estado(e, n), f = e.familia, act = l[n - 1], ra = Math.min(1, E.rachas[f]), regla = 'completa todas tus series dos entrenamientos seguidos', falta = e.nivel < n ? 'Ya lo lograste. Puedes volver a entrenarlo cuando quieras.' : e.nivel === n ? (l[n] ? `Vas aquí. Para subir a ${l[n].nombre}, ${regla}. Llevas ${ra} de 2.` : 'Es el último nivel y ya estás en él. Sigue completando tus series.') : e.nivel === n + 1 ? `Te falta un paso: ${regla} de ${act.nombre}. Llevas ${ra} de 2.` : `Te faltan ${e.nivel - n} niveles. En cada uno, ${regla}. Ahora vas en ${act.nombre} (${ra} de 2).`;
    const fl = (d, t) => { const o = l[e.nivel - 1 + d]; return `<button class="b flecha" data-a="niv" data-v="${o ? o.nivel : ''}" ${o ? '' : 'disabled'}>${d < 0 ? '‹ ' : ''}${t}${d > 0 ? ' ›' : ''}</button>`; };
    const todos = R.delNivel(f, e.nivel), mus = Object.keys(R.MUSCULOS).filter(m => R.MUSCULOS[m] === f), cu = m => todos.filter(x => x.musculo === m).length, ve = todos.filter(x => !ui.nmus || x.musculo === ui.nmus);
    return `<section class="pant"><header class="cab"><div><h1>${e.nombre}</h1><p class="sub">${f} · nivel ${e.nivel} de ${l.length} <span class="et ${et[0]}">${et[1]}</span></p></div><div class="bot"><button class="b" data-a="niv" data-v="0">Todos los niveles</button>${volver}</div></header>
      <div class="nivel"><div class="datos"><div class="escena"><span class="et a">Principal</span>${fig(e.id)}</div>${pares(e.id)}<dl class="ficha"><div><dt>Trabaja</dt><dd>${trabaja(e)}</dd></div><div><dt>Equipo</dt><dd>${eqTxt(e)}</dd></div><div><dt>Meta</dt><dd>${R.meta(e)} · ${tiempo(e)}</dd></div><div><dt>En este nivel</dt><dd>${cuantos(todos.length)}</dd></div></dl><div class="dosb"><button class="b p si" data-a="suma" data-v="${e.id}">Agregar a rutina</button>${innerWidth < 700 || (!MAC && innerHeight > innerWidth) ? `<button class="b" data-a="baja">Ver los ${todos.length} ejercicios</button>` : ''}</div><div><b class="t">Cómo se hace</b><ol>${e.pasos.map(x => `<li>${x}</li>`).join('')}</ol></div><p>${e.clave}</p><div class="nota"><span><b>Qué falta para llegar:</b> ${falta}</span></div>
      ${e.nivel === n ? '' : `<button class="b" data-a="entrenarNivel" data-v="${e.nivel}" data-seguro="¿Cambiar tu nivel de ${n} a ${e.nivel}? Toca otra vez">Entrenar en este nivel</button>`}</div>
      <div class="grupo"><h2>Ejercicios de este nivel</h2>${mus.length > 1 ? `<div class="chips">${chip('nmus', '', !ui.nmus, 'Todos (' + todos.length + ')')}${mus.map(m => chip('nmus', m, ui.nmus === m, m + ' (' + cu(m) + ')')).join('')}</div>` : ''}${destUI()}<div class="res"><div class="bib">${lote(ve, x => carta(x, x.nivel ? '<b class="prin">Principal</b> · ' + x.grupo : x.musculo === x.grupo ? x.musculo : x.musculo === 'Abdomen' || x.grupo.startsWith(x.musculo) ? x.grupo : x.musculo + ' · ' + x.grupo.toLowerCase(), botSuma(x)))}</div></div></div></div>
      <footer class="flechas">${fl(-1, 'Nivel anterior')}<span class="vas">${vas(f)}</span>${fl(1, 'Nivel siguiente')}</footer></section>`;
  }

  /* ---------- Mis rutinas ---------- */
  const zonasDe = it => [...new Set(it.map(i => R.POR[i.id].zona))].join(', ');
  function vMias() {
    return `<section class="pant"><header class="cab"><div><h1>Mis rutinas</h1><p class="sub">${E.mias.length ? E.mias.length + (E.mias.length === 1 ? ' guardada' : ' guardadas') + ' en este aparato' : 'Arma una a tu gusto o guarda una automática.'}</p></div><div class="bot"><button class="b" data-a="biblioteca">Ver ejercicios</button><button class="b" data-a="traer">Traer rutina</button><button class="b p si" data-a="nuevaR">Nueva rutina</button>${volver}</div></header>
      ${ui.traer !== null ? traerUI() : ''}${dichoUI()}
      ${E.borrador ? `<div class="nota"><span><b>Dejaste a medias «${X(nomB())}».</b> ${E.borrador.items.length} ${E.borrador.items.length === 1 ? 'ejercicio' : 'ejercicios'}</span><button class="b p" data-a="seguirR">Seguir</button><button class="b" data-a="tirarR" data-seguro="¿Descartar cambios? Toca otra vez">Descartar</button></div>` : ''}
      <div class="lista">${E.mias.map(m => `<article class="mia"><div class="mfigs">${m.items.slice(0, 4).map(i => fig(i.id, 'ini')).join('')}</div><div class="mtxt"><h2>${X(m.nombre)}</h2><p class="sub">${X(zonasDe(m.items))}</p><p class="sub">${resumen(m.items)}</p>${diasUI(m.dias, m.id)}${horaUI(m, m.id)}</div><div class="macc"><button class="b p si" data-a="empezarR" data-v="${m.id}" data-seguro="Se pierde la anterior: toca otra vez" ${m.items.length ? '' : 'disabled'}>Empezar</button><button class="b" data-a="editarR" data-v="${m.id}">Editar</button><button class="b" data-a="duplicarR" data-v="${m.id}">Duplicar</button><button class="b" data-a="enviarR" data-v="${m.id}">Copiar para otro aparato</button><button class="b" data-a="borrarR" data-v="${m.id}" data-seguro="¿Borrar? Toca otra vez">Borrar</button></div></article>`).join('') || `<div class="vacio"><p>Aún no tienes rutinas propias.</p><button class="b p si" data-a="nuevaR">Crear la primera</button></div>`}${todoUI()}</div></section>`;
  }
  const cuanto = e => `${e.mias.length} ${e.mias.length === 1 ? 'rutina' : 'rutinas'} y ${e.historial.length} ${e.historial.length === 1 ? 'entrenamiento' : 'entrenamientos'} en el historial`;
  const todoUI = () => MAC ? '' : `<div class="nota todo"><span><b>¿Cambias de aparato o de página?</b> Lleva todo junto: rutinas, días, horas, niveles, pesos e historial.</span><button class="b" data-a="copiaTodo">Copiar todo</button><button class="b" data-a="traer">Traer todo</button></div>`;
  function traerUI() {
    if (ui.traer.todo) return `<div class="nota traer"><span><b>Trae todo:</b> ${cuanto(ui.traer.todo)}. ${E.mias.length || E.historial.length ? `Reemplaza lo de esta página: ${cuanto(E)}.` : 'Aquí todavía no hay nada tuyo.'}</span><button class="b p" data-a="traeTodo" data-seguro="¿Reemplazar? Toca otra vez">Traer todo</button><button class="b" data-a="noTraer">Cancelar</button></div>`;
    const t = ui.traer, d = t.r, igual = d && E.mias.find(m => m.nombre === d.nombre);
    return `<div class="nota traer"><span>${d ? `<b>${X(d.nombre)}</b> · ${resumen(d.items)}${d.faltan ? ' · ' + d.faltan + ' que esta versión no conoce' : ''}` : '<b>Trae una rutina de tu Mac, iPhone o iPad.</b> Allá toca «Copiar para otro aparato» y aquí pégala.'}${t.mal ? ` <b class="dice no">${X(t.mal)}</b>` : ''}</span>
      ${d ? `${igual ? `<button class="b" data-a="traerOk" data-v="cambia">Reemplazar «${X(igual.nombre)}»</button>` : ''}<button class="b p" data-a="traerOk">${igual ? 'Guardar como otra' : 'Guardar'}</button>` : `<textarea id="pega" rows="2" aria-label="Pega aquí la rutina" placeholder="Pega aquí el texto de la rutina">${X(t.t)}</textarea>${navigator.clipboard && navigator.clipboard.readText && !puente ? '<button class="b p" data-a="pegar">Pegar</button>' : ''}`}<button class="b" data-a="noTraer">Cancelar</button></div>`;
  }
  const campo = (k, c, t, v, u) => `<div class="campo"><span>${t}</span><div><button data-a="ed" data-k="${k}" data-c="${c}" data-v="-1" aria-label="Menos ${t.toLowerCase()}">−</button><input id="e-${c}-${k}" inputmode="decimal" data-ed="${c}" data-k="${k}" value="${v}" aria-label="${t}"><button data-a="ed" data-k="${k}" data-c="${c}" data-v="1" aria-label="Más ${t.toLowerCase()}">+</button></div>${u ? `<em>${u}</em>` : ''}</div>`;
  const ancho = () => innerWidth >= 1000, ASA = '<i class="asa" title="Arrastra para cambiar el orden" aria-hidden="true"></i>';
  /* Un ejercicio del editor; dentro de un bloque lleva letra y sus vueltas y descanso están en el encabezado del bloque. */
  function renUI(l, k, t) {
    const i = l[k], e = R.POR[i.id], b = t.n > 1, c = R.esCal(i); return `<article class="ren${c ? ' fijo' : ''}" data-k="${k}"><div class="rcab">${ASA}<button class="rfig" data-a="info" data-v="${e.id}" aria-label="Ver ${X(e.nombre)}">${animada(e.id, 'ini')}</button><span><span class="nom">${b ? R.letra(k - t.ini) : k + 1}. ${e.nombre}</span><span class="fam">${sub(e)}${c ? ' · <b class="prim">siempre arriba</b>' : ''}</span></span><div class="rbot"><button data-a="mueve" data-k="${k}" data-v="-1" ${k && R.esCal(l[k - 1]) === c ? '' : 'disabled'} aria-label="Subir">↑</button><button data-a="mueve" data-k="${k}" data-v="1" ${k < l.length - 1 && R.esCal(l[k + 1]) === c ? '' : 'disabled'} aria-label="Bajar">↓</button><button data-a="quitaI" data-k="${k}">Quitar</button></div></div>
        <div class="campos">${b ? '' : campo(k, 'series', 'Series', i.series)}${campo(k, e.seg ? 'seg' : 'reps', e.seg ? 'Segundos' : 'Repeticiones', R.cuanto(i), e.lado ? 'por lado' : '')}${e.peso ? campo(k, 'kg', 'Peso (kg)', i.kg || 0) : ''}${b ? '' : campo(k, 'descanso', 'Descanso (s)', R.descanso(i))}</div></article>`;
  }
  function ordenUI(l) {
    const T = R.tramos(l), forma = k => { const t = R.tramoDe(l, k), s = R.tramoDe(l, k + 1), a = t.ini && R.tramoDe(l, t.ini - 1); return t.n > 1 || s.n > 1 ? ' · hace ' + R.NOMBRE(t.n + s.n) : a && a.n > 1 ? ' · otra Superserie' : ''; };
    const liga = (k, junto) => k < l.length - 1 && !R.esCal(l[k]) ? `<div class="union"><button data-a="${junto ? 'separa' : 'une'}" data-k="${k}" aria-label="${junto ? 'Separar' : 'Unir'} ${X(R.POR[l[k].id].nombre)} ${junto ? 'de' : 'con'} ${X(R.POR[l[k + 1].id].nombre)}">${junto ? 'Separar' : 'Unir con el siguiente' + forma(k)}</button></div>` : '';
    return T.map(t => t.n < 2 ? renUI(l, t.ini, t) + liga(t.ini) : `<section class="bloque" data-k="${t.ini}" data-n="${t.n}" data-b="${l[t.ini].bloque}" aria-label="${R.NOMBRE(t.n)}"><div class="bcab">${ASA}<div class="btit"><h2>${R.NOMBRE(t.n)}</h2><p class="sub">Una serie de cada uno sin descanso; descansas al terminar la vuelta.</p></div><div class="campos">${campo(t.ini, 'series', 'Vueltas', l[t.ini].series)}${campo(t.ini, 'descanso', 'Descanso (s)', R.descanso(l[t.ini]))}</div></div>${[...Array(t.n)].map((_, j) => renUI(l, t.ini + j, t) + (j < t.n - 1 ? liga(t.ini + j, true) : '')).join('')}${liga(t.ini + t.n - 1)}</section>`).join('');
  }
  function vEditor() {
    const b = E.borrador; R.fija(b.items);
    return `<section class="pant"><header class="cab"><div class="nomR"><label for="nomB">Nombre de la rutina</label><input id="nomB" maxlength="60" value="${X(b.nombre)}" placeholder="Por ejemplo: Pecho del lunes" autocomplete="off" enterkeyhint="done"><div class="cuando"><span>Días</span>${diasUI(b.dias, '')}</div>${horaUI(b, '')}</div><div class="bot"><button class="b" data-a="mias">Salir</button><button class="b p si" data-a="guardarR" ${b.items.length ? '' : 'disabled'}>Guardar rutina</button>${volver}</div></header>
      ${dichoUI()}<div class="taller ${ancho() ? '' : 'uno'}"><div class="lista" id="orden"><p class="sub">${b.items.length ? resumen(b.items) : 'Todavía no hay ejercicios.'}${b.items.some(i => conAnima(i.id)) ? '<br>Animaciones: ' + CREDITO : ''}</p>${ordenUI(b.items)}
        ${ancho() ? '' : '<button class="b p si" data-a="agregar">Agregar ejercicios</button>'}</div>${ancho() ? `<div class="lateral">${bibUI(true)}</div>` : ''}</div></section>`;
  }

  /* ---------- Biblioteca ---------- */
  const filtra = () => { const b = ui.bib, q = R.limpia(b.q).split(' ').filter(Boolean); return R.CAT.filter(e => (agregando() ? (!b.mus || e.musculo === b.mus) : (!b.zona || e.zona === b.zona) && (!b.nivel || R.nivelDe(e) === b.nivel)) && (!b.anim || conAnima(e.id)) && (!b.tipos.length || b.tipos.includes(e.tipo)) && (!b.equipo || (b.equipo === 'nogusta' ? E.memoria.vetados.includes(e.id) : b.equipo === 'mio' ? R.puede(e, E.pide.equipo) : b.equipo === 'nada' ? !e.equipo.length : e.equipo.includes(b.equipo))) && (!q.length || (t => q.every(p => t.includes(' ' + p) || (p.length > 3 && t.includes(p))))(' ' + R.limpia([e.nombre, e.zona, e.musculo, e.grupo, R.NIVELES[R.nivelDe(e)], e.tipo, eqTxt(e)].join(' '))))); };
  const eleg = (k, v, ops, t) => `<select id="f-${k}" data-f="${k}" aria-label="${t}">${ops.map(([a, b]) => `<option value="${a}" ${String(v) === String(a) ? 'selected' : ''}>${b}</option>`).join('')}</select>`;
  function resHTML(agrega) {
    const b = ui.bib, busca = !!R.limpia(b.q), base = filtra(), en = E.borrador ? E.borrador.items.map(i => i.id) : []; let l = base, pasos = '';
    if (agrega && !b.mus && !busca) return `<p class="paso"><b>1. Elige la zona</b> · ${cuantos(base.length)}</p><div class="muss">${Object.keys(R.MUSCULOS).filter(m => R.CAT.some(e => e.musculo === m)).map(m => { const x = base.filter(e => e.musculo === m), z = R.CAT.find(e => e.musculo === m).zona; return `<button class="mus" data-a="mus" data-v="${m}" ${x.length ? '' : 'disabled'}>${fig((x.find(e => e.dif === 1) || x[0] || R.CAT.find(e => e.musculo === m)).id, 'fin')}<span><b>${m}</b><span>${cuantos(x.length)}</span>${z === m ? '' : `<span>${z}</span>`}</span></button>`; }).join('')}</div>`;
    if (agrega && b.mus) { // con texto se busca en todos los niveles del músculo
      const f = R.MUSCULOS[b.mus], pasosN = f ? R.familia(f).map(x => [x.nivel, `Nivel ${x.nivel}${x.nivel === E.niveles[f] ? ' · vas aquí' : ''}`]) : [1, 2, 3].map(n => [n, R.NIVELES[n]]); if (b.esc && !busca) l = base.filter(e => e.escalon === b.esc);
      pasos = `<div class="paso"><button class="b" data-a="mus" data-v="">‹ Zonas</button><b>${b.mus}</b></div>${busca ? '' : `<p class="paso"><b>2. Elige el nivel</b>${f ? ` · vas en el ${E.niveles[f]}` : ''}</p><div class="chips">${pasosN.map(([n, t]) => chip('esc', n, b.esc === n, `${t} (${base.filter(e => e.escalon === n).length})`)).join('')}${chip('esc', 0, !b.esc, 'Todos (' + base.length + ')')}</div>`}`;
    }
    return `${pasos}<p class="sub">${cuantos(l.length)}</p><div class="bib">${lote(l, e => { const no = E.memoria.vetados.includes(e.id); return carta(e, e.musculo + ' · ' + R.NIVELES[R.nivelDe(e)] + ' · ' + e.tipo.toLowerCase(), `${agrega ? `<button data-a="mete" data-v="${e.id}" class="${en.includes(e.id) ? 'ya' : ''}">${en.includes(e.id) ? '✓ Agregado · otra vez' : 'Agregar'}</button>` : `<button data-a="gusto" data-v="${e.id}" class="${no ? 'ya' : ''}">${no ? 'Volver a activar' : 'No me gusta'}</button>`}`); }) || `<p class="vacio">Nada con esos filtros. Prueba con otro nivel, equipo o zona.</p>`}</div>`;
  }
  function bibUI(agrega) {
    const b = ui.bib; return `<div class="filtros"><input id="busca" type="search" value="${X(b.q)}" placeholder="Buscar: press, remo, glúteo…" aria-label="Buscar ejercicio" autocomplete="off" enterkeyhint="search">${agrega ? '' : eleg('zona', b.zona, [['', 'Todas las zonas (' + R.CAT.length + ')'], ...R.ZONAS.slice(1).map(z => [z, z + ' (' + R.CAT.filter(e => e.zona === z).length + ')'])], 'Zona')}${eleg('equipo', b.equipo, [['', 'Todo el equipo'], ['mio', 'El que tengo'], ['nada', 'Sin equipo'], ...R.EQ.map(q => [q, R.EQUIPO[q]]), ['nogusta', 'No me gusta']], 'Equipo')}<div class="chips tipos" role="group" aria-label="Tipo de ejercicio">${chip('tipo', '', !b.tipos.length, 'Todos')}${R.TIPOS.map(t => chip('tipo', t, b.tipos.includes(t))).join('')}${Object.keys(ANIMA).length ? chip('anim', '', b.anim, '▶︎ Con animación') : ''}</div>${agrega ? '' : eleg('nivel', b.nivel, [[0, 'Todos los niveles'], [1, R.NIVELES[1]], [2, R.NIVELES[2]], [3, R.NIVELES[3]]], 'Nivel')}</div><div class="res" id="res">${resHTML(agrega)}</div>`;
  }
  const agregando = () => ui.pant === 'editor' || (ui.pant === 'biblioteca' && ui.agrega);
  const vBiblioteca = () => `<section class="pant"><header class="cab"><div><h1>${ui.agrega ? 'Agregar ejercicios' : 'Ejercicios'}</h1><p class="sub">${ui.agrega ? `Llevas ${E.borrador.items.length} en «${X(E.borrador.nombre || 'Mi rutina')}»` : 'Toca uno para ver cómo se hace.'}</p></div><div class="bot">${ui.agrega ? '<button class="b p si" data-a="listoB">Listo</button>' : '<button class="b" data-a="mias">Mis rutinas</button>'}${volver}</div></header>${bibUI(ui.agrega)}</section>`;
  function infoUI() {
    const e = R.POR[ui.info]; if (!e) return ''; const no = E.memoria.vetados.includes(e.id);
    return `<div class="velo" data-a="cierraInfo"><aside class="hoja" role="dialog" aria-label="${X(e.nombre)}"><div class="hcab"><div><h2>${e.nombre}</h2><p class="sub">${sub(e)} · ${eqTxt(e)} · ${R.meta(e)}</p></div><button class="b" data-a="cierraInfo">Cerrar</button></div>${animada(e.id, 'mov', 'grande')}${creditoUI(e.id)}${pares(e.id)}<div><b class="t">Cómo se hace</b><ol>${e.pasos.map(x => `<li>${x}</li>`).join('')}</ol></div><p>${e.clave}</p><div class="dosb">${agregando() ? `<button class="b p" data-a="mete" data-v="${e.id}">Agregar</button>` : `<button class="b p" data-a="suma" data-v="${e.id}">Agregar a rutina</button>`}<button class="b" data-a="gusto" data-v="${e.id}">${no ? 'Volver a activar' : 'No me gusta'}</button></div></aside></div>`;
  }

  /* ---------- Acciones ---------- */
  function ponNivel(f, n) { E.niveles[f] = n; E.rachas[f] = 0; }
  /* El texto y los botones dicen siempre lo mismo: al escribir se marcan los botones; al tocar un botón se borra el texto. */
  function lee() {
    const q = R.entender(ui.texto); if (!ui.base) ui.base = JSON.parse(JSON.stringify(E.pide)); const p = { ...ui.base, solo: null, quita: [], grupos: [] };
    if (!q.claro) { E.pide = { ...ui.base }; return { q }; }
    if (q.zonas.length || q.sin.length) { p.zonas = q.zonas.length ? q.zonas : ['Cuerpo completo']; p.sin = q.sin; } else if (q.grupos.length) p.sin = [];
    p.grupos = q.grupos; if (q.minutos || q.cuantos) { p.minutos = q.minutos; p.cuantos = q.cuantos; } if (q.nivel) p.nivel = q.nivel;
    const eq = R.equipoFinal(q.equipo, p.equipo); p.solo = eq.solo; p.quita = eq.quita; p.equipo = R.EQ.filter(x => p.equipo.includes(x) || eq.falta.includes(x)); E.pide = p;
    ui.dice = 'Entendí: ' + [p.cuantos ? p.cuantos + (p.cuantos === 1 ? ' ejercicio' : ' ejercicios') : '', zonaTxt(p).replace(/ y /g, ' o '), R.NIVELES[p.nivel], p.minutos ? p.minutos + ' min' : '', nEq(usa(p))].filter(Boolean).join(' · ') + '.' + (eq.falta.length ? ' Marqué en tu equipo: ' + R.lista(eq.falta.map(x => R.EQUIPO[x])) + '.' : ''); ui.no = false; return { q };
  }
  function armaTexto() {
    const t = document.getElementById('texto'); ui.texto = t ? t.value : ui.texto; ui.dicho = '';
    if (!ui.texto.trim()) { ui.dice = ''; ui.no = false; anota(); nueva(); guarda(); return; } // sin texto: otra distinta con los botones
    const { q } = lee(); if (!q.claro) { ui.no = true; ui.aviso = ''; ui.dice = 'No entendí. Elige abajo la zona, los minutos y el equipo.'; ui.opciones = true; return; }
    ui.base = null; anota(); const a = arma(); ui.no = !a.items.length; if (a.items.length) pon(a); else { ui.aviso = a.aviso; ui.opciones = true; } guarda();
  }
  let espera = 0; const enVivo = () => { clearTimeout(espera); espera = setTimeout(() => { if (ui.pant !== 'rutina') return; ui.aviso = ''; const { q } = lee(); if (!q.claro) ui.dice = ''; const d = document.getElementById('dice'), o = document.getElementById('op'); if (d) { d.classList.remove('no'); d.innerHTML = diceHTML() + (q.claro ? ' <b>Toca Armar.</b>' : ''); } if (o) o.innerHTML = opcionesHTML(); }, 350); };
  const opcion = (f, deja) => { clearTimeout(espera); if (ui.texto.trim()) { const t = document.getElementById('texto'); if (t) ui.texto = t.value; lee(); } ui.base = null; ui.texto = ''; if (!deja) { E.pide.sin = []; E.pide.grupos = []; } f(E.pide); ui.dice = ''; ui.no = false; ui.dicho = ''; nueva(); guarda(); };
  const mia = id => E.mias.find(m => m.id === id), copiaDe = x => JSON.parse(JSON.stringify(x)), libre = n => { let k = 2, t = n; while (E.mias.some(m => m.nombre === t)) t = n.slice(0, 54) + ' (' + k++ + ')'; return t; };
  const TOPE = { series: [1, 10, 1], reps: [1, 100, 1], seg: [5, 600, 5], kg: [0, 500, 1], descanso: [0, 600, 15] };
  function pone(k, c, v) { const i = E.borrador.items[k], [a, b] = TOPE[c]; if (!i) return; v = Math.max(a, Math.min(b, Number.isFinite(v) ? v : a)); i[c] = c === 'kg' ? Math.round(v * 2) / 2 : Math.round(v); if (i.bloque && (c === 'series' || c === 'descanso')) E.borrador.items.forEach(x => { if (x.bloque === i.bloque) x[c] = i[c]; }); if (c === 'kg' && !i.kg) delete i.kg; guarda(); }
  function copia(texto, listo) { // la Mac copia por su lado; en iPhone y iPad basta un área de texto si no hay portapapeles
    const ok = b => { ui.dicho = b ? listo || 'Copiada. En el otro aparato abre Mis rutinas › Traer rutina y pégala. Si no aparece, mándatela por Notas o Mensajes.' : 'No se pudo copiar.'; if (ui.pant === 'mias') pinta(); };
    if (puente) { puente.postMessage({ tipo: 'copiar', texto }); return; } const viejo = () => { const t = document.createElement('textarea'); t.value = texto; t.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.appendChild(t); t.select(); t.setSelectionRange(0, texto.length); let b = false; try { b = document.execCommand('copy'); } catch (_) { b = false; } t.remove(); ok(b); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(() => ok(true), viejo); else viejo();
  }
  const leeTraida = t => { ui.traer.t = t; ui.traer.todo = null; const x = R.traeTodo(t); if (x) { ui.traer.r = null; ui.traer.mal = MAC ? 'Eso trae todo un iPhone o iPad. En la Mac sólo se traen rutinas sueltas.' : ''; if (!MAC) ui.traer.todo = sano(x); return; } ui.traer.r = R.desempaca(t); ui.traer.mal = ui.traer.r || !t.trim() ? '' : 'Ese texto no trae una rutina completa. Cópiala otra vez.'; };
  function veta(id, no) { const v = E.memoria.vetados.filter(x => x !== id); E.memoria = { ...E.memoria, vetados: no ? [...v, id] : v }; }
  const enLugar = (i, id) => ({ id, series: i.series, ...(i.bloque ? { descanso: i.descanso, bloque: i.bloque, ...(i.previo ? { previo: i.previo } : {}) } : {}) }); // cambiar un ejercicio no deshace su bloque
  function cambia(k) { const i = E.rutina[k], n = R.otro(E.rutina, k, E.pide, E.niveles, E.memoria); ui.aviso = ''; ui.dicho = ''; if (!n) return null; const t = Math.max(0, ...Object.values(E.memoria.usos)) + 1; E.memoria = { ...E.memoria, usos: { ...E.memoria.usos, [i.id]: t } }; E.rutina = E.rutina.map((x, j) => j === k ? enLugar(i, n.id) : x); return n; }
  const ACC = {
    niveles() { ui.pant = 'niveles'; ui.niv = 0; ui.dicho = ''; }, rutina() { if (agregando() && pideSalir('rutina')) return; ui.pant = 'rutina'; ui.det = false; ui.dicho = ''; ui.traer = null; if (otroDia()) guarda(); }, ponHoy(v) { const m = mia(v); if (!m) return; ponMia(m); ui.dicho = ''; ui.dice = ''; ui.texto = ''; ui.no = false; guarda(); },
    empezar() { if (!E.rutina.length) return; if (E.sesion && !confirma('empezar')) return; empezar(E.rutina, E.hecha && E.hecha.nombre, E.hecha && E.hecha.mia); guarda(); despierta(); },
    continuar() { ui.pant = 'entrenando'; if (E.sesion.fase === 'descanso' && E.sesion.fin < Date.now()) E.sesion.fase = 'serie'; E.sesion.desde = Date.now(); ui.va = null; despierta(); }, descartar() { if (!confirma('descartar')) return; E.sesion = null; guarda(); },
    salir() { if (E.sesion.fase === 'tiempo') E.sesion.fase = 'serie'; ui.pant = 'rutina'; ui.dicho = ''; guarda(); duerme(); },
    opciones() { ui.opciones = !ui.opciones; }, ver(v) { ui.sel = +v; ui.det = true; }, cerrar() { ui.det = false; },
    zona(v) { opcion(p => { if (v === 'Cuerpo completo') p.zonas = [v]; else { p.zonas = p.zonas.filter(z => z !== 'Cuerpo completo'); p.zonas = p.zonas.includes(v) ? p.zonas.filter(z => z !== v) : [...p.zonas, v]; if (!p.zonas.length) p.zonas = ['Cuerpo completo']; } }); },
    min(v) { opcion(p => { p.minutos = p.minutos === +v ? 0 : +v; }, 1); }, cuantos(v) { opcion(p => { p.cuantos = +v; }, 1); }, dif(v) { opcion(p => { p.nivel = +v; }, 1); },
    equipo(v) { opcion(p => { p.solo = null; p.quita = []; p.equipo = v === 'todo' ? [...R.EQ] : !v ? [] : R.EQ.filter(x => x === v ? !p.equipo.includes(x) : p.equipo.includes(x)); }, 1); },
    quitaHoy() { opcion(p => { p.solo = null; p.quita = []; }); }, vetados() { ui.bib = { ...bib0(), equipo: 'nogusta' }; ui.agrega = false; ui.pant = 'biblioteca'; },
    otro(v) { const k = +v, n = cambia(k); if (n) ui.sel = k; else ui.aviso = 'No hay otro ejercicio de ' + R.POR[E.rutina[k].id].zona.toLowerCase() + ' con tu equipo.'; guarda(); },
    vetar(v) { const k = +v, e = R.POR[E.rutina[k].id]; veta(e.id, true); const n = cambia(k); if (!n) { R.quita(E.rutina, k); ui.sel = 0; ui.det = false; } ui.dicho = `«${e.nombre}» ya no saldrá. Lo reactivas en Opciones › No me gusta.`; guarda(); },
    guardar() { ui.guardar = E.hecha && E.hecha.nombre || cabeza(); }, noGuardar() { ui.guardar = null; },
    saleG() { const s = ui.sale; if (!s || !E.borrador.items.length) return; ui.sale = null; ACC.guardarR(); sigueA(s); }, saleD() { const s = ui.sale; if (!s) return; ui.sale = null; E.borrador = null; ui.pant = 'mias'; ui.dicho = ''; guarda(); sigueA(s); }, saleC() { ui.sale = null; }, saleN() { ui.sale = null; if (!agregando()) ACC.seguirR(); },
    mias() { if (agregando() && pideSalir('mias')) return; ui.pant = 'mias'; ui.dicho = ''; ui.traer = null; ui.info = null; }, biblioteca() { ui.pant = 'biblioteca'; ui.agrega = false; ui.dicho = ''; ui.bib = bib0(); },
    nuevaR() { if (pideSalir('nuevaR')) return; E.borrador = { id: null, nombre: '', items: [] }; ui.bib = bib0(); ui.dicho = ''; ui.pant = 'editor'; guarda(); },
    seguirR() { ui.pant = 'editor'; ui.dicho = ''; ui.bib = bib0(); }, tirarR() { if (!confirma('tirarR')) return; E.borrador = null; ui.dicho = ''; guarda(); },
    dia(v, b) { const r = b.dataset.id ? mia(b.dataset.id) : E.borrador, d = +v; if (!r) return; const a = r.dias || [], pone = !a.includes(d); conDias(r, pone ? [...a, d] : a.filter(x => x !== d)); if (b.dataset.id) { ui.dicho = ''; if (d === diaSem()) refrescaHoy(pone ? r.id : ''); } guarda(); },
    editarR(v) { const m = mia(v); if (E.borrador && E.borrador.id !== v && pideSalir('editarR', v)) return; if (!E.borrador || E.borrador.id !== v) E.borrador = conHora(conDias({ id: m.id, nombre: m.nombre, items: copiaDe(m.items) }, m.dias), m); ui.bib = bib0(); ui.dicho = ''; ui.pant = 'editor'; guarda(); },
    guardarR() { const b = E.borrador; if (!b.items.length) return; const n = b.nombre.trim() || 'Rutina de ' + zonasDe(b.items).toLowerCase(), m = b.id && mia(b.id), tocaba = !!m && tocan().includes(m); if (m) { m.items = b.items; m.nombre = n === m.nombre ? n : libre(n); m.editada = hoy(); conHora(conDias(m, b.dias), b); } else E.mias.push(conHora(conDias({ id: nuevoId(), nombre: libre(n), items: b.items, creada: hoy() }, b.dias), b)); const g = m || E.mias[E.mias.length - 1]; if (ui.dest === 'bor') ui.dest = g.id; E.borrador = null; refrescaHoy(tocaba ? '' : g.id); ui.pant = 'mias'; ui.dicho = 'Rutina guardada.'; guarda(); },
    duplicarR(v) { const m = mia(v); E.mias.splice(E.mias.indexOf(m) + 1, 0, conHora(conDias({ ...copiaDe(m), id: nuevoId(), nombre: libre(m.nombre), creada: hoy() }, []), {})); // sin días ni hora: así no se duplica la alarma
      ui.dicho = 'Rutina duplicada.'; guarda(); },
    borrarR(v) { if (!confirma('borrarR', v)) return; const m = mia(v); E.mias = E.mias.filter(x => x !== m); if (E.borrador && E.borrador.id === v) E.borrador = null; refrescaHoy(); ui.dicho = `«${m.nombre}» se borró.`; guarda(); },
    empezarR(v) { const m = mia(v); if (!m || !m.items.length) return; if (E.sesion && !confirma('empezarR', v)) return; empezar(m.items, m.nombre, m.id); guarda(); despierta(); },
    copiaTodo() { copia(R.empacaTodo(E), `Copiado todo: ${cuanto(E)}. En la otra página abre Mis rutinas › Traer todo y pégalo.`); }, traeTodo() { const x = ui.traer && ui.traer.todo; if (!x || ((E.mias.length || E.historial.length) && !confirma('traeTodo'))) return; E = x; ui.traer = null; ui.kg = {}; ui.dest = ''; ui.sel = 0; ui.dicho = `Listo: ${cuanto(E)}.`; guarda(); },
    enviarR(v) { copia(R.empaca(mia(v))); }, traer() { ui.traer = { t: '', r: null, mal: '' }; ui.dicho = ''; }, noTraer() { ui.traer = null; },
    pegar() { navigator.clipboard.readText().then(t => { if (ui.traer) { leeTraida(t); if (!t.trim()) ui.traer.mal = 'No hay nada copiado.'; pinta(); } }, () => { if (ui.traer) { ui.traer.mal = 'Mantén presionado el recuadro y toca Pegar.'; pinta(); } }); },
    traerOk(v) { const d = ui.traer.r, m = v && E.mias.find(x => x.nombre === d.nombre); const tocaba = !!m && tocan().includes(m); if (m) { m.items = d.items; m.editada = hoy(); if (d.dias.length) m.dias = d.dias; if (d.hora) conHora(m, d); } else E.mias.push(conHora(conDias({ id: nuevoId(), nombre: libre(d.nombre), items: d.items, creada: hoy() }, d.dias), d)); const g = m || E.mias[E.mias.length - 1]; refrescaHoy(tocaba ? '' : g.id); ui.traer = null; ui.dicho = `«${d.nombre}» quedó en Mis rutinas.`; guarda(); },
    agregar() { ui.agrega = true; ui.pant = 'biblioteca'; }, listoB() { ui.pant = 'editor'; }, info(v) { ui.info = v; }, cierraInfo() { ui.info = null; },
    mete(v) { if (E.borrador.items.length >= 30) { ui.dicho = 'El máximo son 30 ejercicios por rutina.'; return; } const e = R.POR[v], i = { id: v, series: e.series }; if (E.pesos[v]) i.kg = E.pesos[v].kg; if (R.agrega(E.borrador.items, i) < E.borrador.items.length - 1) ui.sube = 1; ui.info = null; guarda(); },
    gusto(v) { veta(v, !E.memoria.vetados.includes(v)); guarda(); }, quitaI(_, b) { R.quita(E.borrador.items, +b.dataset.k); guarda(); }, une(_, b) { R.une(E.borrador.items, +b.dataset.k); guarda(); }, separa(_, b) { R.separa(E.borrador.items, +b.dataset.k); guarda(); },
    avisa(_, b) { const r = b.dataset.id ? mia(b.dataset.id) : E.borrador; if (!r || !r.hora) return; conHora(r, { hora: r.hora, avisa: !r.avisa }); ui.dicho = ''; guarda(); },
    mueve(v, b) { R.mueve(E.borrador.items, +b.dataset.k, +v); guarda(); },
    ed(v, b) { const c = b.dataset.c, k = +b.dataset.k, i = E.borrador.items[k], e = R.POR[i.id], a = c === 'series' ? i.series : c === 'kg' ? i.kg || 0 : c === 'descanso' ? R.descanso(i) : R.cuanto(i), p = c === 'kg' && !e.equipo.includes('mancuernas') ? 2.5 : TOPE[c][2]; pone(k, c, a + v * p); },
    cambiar(v) { const it = E.rutina[ui.sel], e = R.POR[it.id], b = R.familia(e.familia)[e.nivel - 1 + +v]; if (!b) return; ponNivel(e.familia, b.nivel); const j = E.rutina.findIndex(x => x.id === b.id); if (j >= 0) ui.sel = j; else E.rutina[ui.sel] = enLugar(it, b.id); guarda(); },
    kg(v, b) { const id = b.dataset.id; ui.kg[id] = Math.max(0, Math.min(500, Math.round((kgDe(id) + +v) * 2) / 2)); },
    suma, baja() { setTimeout(() => { const g = app.querySelector('.grupo'); if (g) g.scrollIntoView({ block: 'start' }); }, 0); }, cambiaDest() { ui.elige = ''; }, cierraElige() { ui.elige = null; }, nmus(v) { ui.nmus = v; ui.ver = 60; }, anterior,
    ponDest(v) { if (v === 'nueva') { if (!E.borrador) E.borrador = { id: null, nombre: '', items: [] }; v = 'bor'; } ui.dest = v; const id = ui.elige; ui.elige = null; if (id) suma(id); else guarda(); },
    verDest() { const d = destDe(ui.dest); if (!d) return; if (d.k === 'hoy') ACC.rutina(); else if (d.k === 'bor') { ui.bib = bib0(); ui.dicho = ''; ui.pant = 'editor'; } else { ACC.mias(); ACC.editarR(d.k); } },
    mus(v) { ui.bib.mus = v; ui.bib.esc = !v ? 0 : R.MUSCULOS[v] ? E.niveles[R.MUSCULOS[v]] : E.pide.nivel; ui.bib.arriba = 1; }, esc(v) { ui.bib.esc = +v; ui.bib.arriba = 1; },
    anim() { ui.bib.anim = !ui.bib.anim; ui.bib.arriba = 1; },
    tipo(v) { const t = ui.bib.tipos; ui.bib.tipos = !v ? [] : R.TIPOS.filter(x => x === v ? !t.includes(x) : t.includes(x)); if (ui.bib.tipos.length === R.TIPOS.length) ui.bib.tipos = []; ui.bib.arriba = 1; },
    fam(v) { ui.fam = v; ui.niv = 0; ui.nmus = ''; }, niv(v) { ui.niv = +v || 0; ui.dicho = ''; }, entrenarNivel(v) { if (!confirma('entrenarNivel', v)) return; ponNivel(ui.fam, +v); if (!E.sesion && !(E.hecha && E.hecha.mia)) nueva(); guarda(); },
    cuenta() { cronometra(E.sesion, 'tiempo', R.cuanto(E.sesion.items[E.sesion.i])); ui.va = null; guarda(); }, lista() { serie(true); }, incompleta() { serie(false); },
    mas15() { E.sesion.fin = Math.max(Date.now(), E.sesion.fin) + 15000; E.sesion.largo = Math.max(E.sesion.largo || 0, E.sesion.fin - Date.now()); ui.pip = 0; guarda(); }, seguir() { arranca(); },
    crear() { ui.fin.habito = { estado: 'espera' }; puente.postMessage({ tipo: 'crear', dia: ui.fin.dia, id: ui.fin.id }); }, nocrear() { ui.fin.habito = { estado: 'no' }; },
    avisar() { const a = E.avisos.find(x => x.id === ui.fin.id); if (a) { a.abierto = true; guarda(); } }
  };
  /* Confirmación con segundo toque, sin ventanas del sistema. */
  let seguro = null; function confirma(k, v) { v = v || ''; if (seguro && seguro.k === k && seguro.v === v && Date.now() - seguro.t < 5000) { seguro = null; return true; } seguro = { k, v, t: Date.now() }; setTimeout(() => { if (seguro && Date.now() - seguro.t >= 5000) { seguro = null; pinta(); } }, 5050); return false; }

  const RUEDAS = ['.tarjetas', '.nivs', '.det', '.cuerpo', '.lista', '.res', '.hoja', '.datos', '.nivel', '.taller', '.op'];
  function pinta() {
    const f = document.activeElement, foco = f && f.id && 'selectionStart' in f ? [f.id, f.selectionStart, f.selectionEnd] : null, top = RUEDAS.map(q => { const n = app.querySelector(q); return [q, n ? n.scrollTop : 0]; }), antes = app.dataset.p;
    if (ui.pant === 'entrenando' && !E.sesion) ui.pant = 'rutina'; if (ui.pant === 'editor' && !E.borrador) ui.pant = 'mias'; if (ui.pant === 'biblioteca' && ui.agrega && !E.borrador) ui.agrega = false; if (ui.pant === 'biblioteca' && ui.agrega && ancho()) ui.pant = 'editor';
    if (ui.pant === 'mias' || ui.pant === 'rutina') sueltaB(); const p = ui.pant + (ui.pant === 'niveles' ? ui.fam + ui.niv : ''); if (antes !== p || ui.bib.arriba) ui.ver = 60;
    app.innerHTML = { rutina: vRutina, entrenando: vEntrenando, niveles: vNiveles, fin: vFin, mias: vMias, editor: vEditor, biblioteca: vBiblioteca }[ui.pant]() + infoUI() + eligeUI() + saleUI(); app.dataset.p = p;
    if (antes === p) top.forEach(([q, y]) => { const n = app.querySelector(q); if (n) n.scrollTop = y; }); if (ui.bib.arriba) { ui.bib.arriba = 0; const n = document.getElementById('res'); if (n) n.scrollTop = 0; }
    if (ui.sale && !app.contains(document.activeElement)) { const g = app.querySelector('#saleG:not([disabled])'); if (g) g.focus({ preventScroll: true }); }
    if (ui.sube) { ui.sube = 0; const n = document.getElementById('orden'); if (n) n.scrollTop = 0; } if (foco && antes === p) { const t = document.getElementById(foco[0]); if (t) { t.focus({ preventScroll: true }); try { t.setSelectionRange(foco[1], foco[2]); } catch (_) { /* no es de texto */ } } }
    if (seguro && Date.now() - seguro.t < 5000) app.querySelectorAll(`[data-a="${seguro.k}"]`).forEach(n => { if ((n.dataset.v || '') === seguro.v) n.textContent = n.dataset.seguro || 'Se pierde la anterior: toca otra vez'; });
    anima(); dibuja(performance.now());
  }
  const refresca = () => { const n = document.getElementById('res'); if (n) { ui.ver = 60; n.innerHTML = resHTML(agregando()); n.scrollTop = 0; dibuja(performance.now()); } };
  app.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (!b || b.tagName === 'FORM' || b.disabled || (b.classList.contains('velo') && ev.target !== b)) return; prepara(); if (b.tagName !== 'A') ev.preventDefault(); const f = ACC[b.dataset.a]; if (f) { f(b.dataset.v, b); pinta(); } });
  /* Arrastrar en el editor: con el asa (ratón o dedo) o, con ratón, desde cualquier parte libre del encabezado. Las flechas siguen igual. */
  let jala = null;
  const linea = document.createElement('div'); linea.className = 'linea';
  const caja = n => { const r = n.getBoundingClientRect(), d = jala && jala.va && n === jala.nodo ? jala.dy : 0; return { top: r.top - d, bottom: r.bottom - d, medio: (r.top + r.bottom) / 2 - d }; };
  function hueco(y) { // dónde caería: {j, b} y a qué altura va la línea
    const o = document.getElementById('orden'), filas = [...o.children].filter(n => n.matches(jala.nodo.matches('.fijo') ? '.ren.fijo' : '.ren:not(.fijo),.bloque')); let l = filas, b = 0, dentro = null;
    if (jala.n < 2 && !jala.nodo.matches('.bloque,.fijo')) { dentro = filas.find(n => { const r = caja(n); return n.matches('.bloque') && y > r.top + 10 && y < r.bottom - 10; }); if (dentro) { l = [...dentro.querySelectorAll('.ren')]; b = +dentro.dataset.b; } }
    const q = l.findIndex(n => y < caja(n).medio), n = q < 0 ? l[l.length - 1] : l[q], j = +n.dataset.k + (q < 0 ? +(n.dataset.n || 1) : 0), a = q > 0 ? l[q - 1] : null;
    return { j, b, y: q < 0 ? caja(n).bottom + 5 : a ? (caja(a).bottom + caja(n).top) / 2 : caja(n).top - 5, dentro: !!dentro };
  }
  function sueltaJ(hazlo) {
    const s = jala; jala = null; if (!s) return; cancelAnimationFrame(s.cuadro); linea.remove(); app.classList.remove('arrastra'); if (!s.va) return; s.nodo.classList.remove('llevado'); s.nodo.style.transform = '';
    if (hazlo && s.a && s.nodo.isConnected && E.borrador) { const l = E.borrador.items, antes = JSON.stringify(l); R.lleva(l, s.k, s.n, s.a.j, s.a.b); if (JSON.stringify(l) !== antes) guarda(); pinta(); }
  }
  function sigueJ() {
    const s = jala; if (!s || !s.va) return; if (!s.nodo.isConnected) { sueltaJ(false); return; }
    const o = document.getElementById('orden'), v = s.rueda.getBoundingClientRect(), arriba = Math.max(0, v.top), abajo = Math.min(innerHeight, v.bottom), p = s.y < arriba + 50 ? -9 : s.y > abajo - 50 ? 9 : 0; if (p) s.rueda.scrollTop += p;
    s.dy = s.y - s.y0 + s.rueda.scrollTop - s.r0; s.nodo.style.transform = `translateY(${s.dy}px)`; s.a = hueco(s.y);
    linea.className = 'linea' + (s.a.dentro ? ' dentro' : ''); linea.style.top = s.a.y - o.getBoundingClientRect().top + o.scrollTop + 'px'; if (linea.parentNode !== o) o.appendChild(linea); s.cuadro = requestAnimationFrame(sigueJ);
  }
  app.addEventListener('pointerdown', ev => {
    if (ui.pant !== 'editor' || jala || ev.button || !ev.isPrimary) return; const asa = ev.target.closest('.asa'), cab = asa || (ev.pointerType === 'mouse' && !ev.target.closest('button,input,select,.campos') && ev.target.closest('.rcab,.bcab')); if (!cab) return;
    const nodo = cab.closest('.ren') || cab.closest('.bloque'); if (!nodo) return; let rueda = nodo.parentNode; while (rueda !== app && !(/auto|scroll/.test(getComputedStyle(rueda).overflowY) && rueda.scrollHeight > rueda.clientHeight)) rueda = rueda.parentNode; if (rueda === app) rueda = document.scrollingElement;
    ev.preventDefault(); jala = { id: ev.pointerId, nodo, k: +nodo.dataset.k, n: +(nodo.dataset.n || 1), y0: ev.clientY, y: ev.clientY, dy: 0, rueda, r0: rueda.scrollTop, va: false };
  });
  addEventListener('pointermove', ev => { const s = jala; if (!s || ev.pointerId !== s.id) return; s.y = ev.clientY; if (!s.va && Math.abs(s.y - s.y0) > 5) { s.va = true; s.nodo.classList.add('llevado'); app.classList.add('arrastra'); sigueJ(); } });
  addEventListener('pointerup', ev => { if (jala && ev.pointerId === jala.id) { jala.y = ev.clientY; if (jala.va) { cancelAnimationFrame(jala.cuadro); jala.a = hueco(jala.y); } sueltaJ(true); } });
  addEventListener('pointercancel', () => sueltaJ(false)); addEventListener('blur', () => sueltaJ(false)); addEventListener('keydown', ev => { if (ev.key === 'Escape' && jala) sueltaJ(false); });
  app.addEventListener('submit', ev => { ev.preventDefault(); clearTimeout(espera); if (ev.target.dataset.a === 'guardarF') { const n = document.getElementById('nombreR').value.trim() || cabeza(); E.mias.push({ id: nuevoId(), nombre: libre(n.slice(0, 60)), items: copiaDe(E.rutina), creada: hoy() }); ui.guardar = null; ui.dicho = `«${E.mias[E.mias.length - 1].nombre}» quedó en Mis rutinas.`; guarda(); pinta(); return; } armaTexto(); const t = document.getElementById('texto'); if (t && !MAC) t.blur(); pinta(); });
  app.addEventListener('input', ev => { const t = ev.target; if (t.id === 'texto') { ui.texto = t.value; enVivo(); } if (t.id === 'nombreR') ui.guardar = t.value; if (t.id === 'nomB') { E.borrador.nombre = t.value; guarda(); } if (t.id === 'busca') { ui.bib.q = t.value; refresca(); } if (t.id === 'pega') { leeTraida(t.value); if (ui.traer.r || ui.traer.todo) pinta(); }
    if (t.dataset.ed) { const v = parseFloat(t.value.replace(',', '.')); if (Number.isFinite(v)) pone(+t.dataset.k, t.dataset.ed, v); } if (t.dataset.kg) { const v = parseFloat(t.value.replace(',', '.')); ui.kg[t.dataset.kg] = v > 0 && v <= 500 ? v : 0; } });

  app.addEventListener('change', ev => { const t = ev.target; if (t.dataset.f) { ui.bib[t.dataset.f] = t.dataset.f === 'nivel' ? +t.value : t.value; refresca(); } else if (t.dataset.h) { ponHora(t); setTimeout(pinta, 0); } else if (t.dataset.ed || t.id === 'pega') setTimeout(pinta, 0); });

  /* ---------- Reloj, sonido y pantalla encendida ---------- */
  let audio = null; const prepara = () => { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); } catch (_) { audio = null; } };
  function suena(n, tono) { if (!audio) return; try { for (let k = 0; k < n; k++) { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + k * .22; o.frequency.value = tono || (k === n - 1 ? 880 : 660); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.25, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .18); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .2); } } catch (_) { /* sin sonido */ } }
  let candado = null; async function despierta() { try { if (navigator.wakeLock && !candado) { candado = await navigator.wakeLock.request('screen'); candado.addEventListener('release', () => { candado = null; }); } } catch (_) { candado = null; } }
  const duerme = () => { if (candado) { candado.release(); candado = null; } };
  setInterval(() => {
    const s = E.sesion; if (!s || ui.pant !== 'entrenando') return; const letra = (id, t) => { const n = document.getElementById(id); if (n && n.textContent !== t) n.textContent = t; return n; };
    if (ui.va && Date.now() - ui.va.t > 4000) { ui.va = null; const v = document.getElementById('va'); if (v) v.remove(); }
    if (s.fase === 'serie') { letra('corre', va(s)); return; } const q = s.fin - Date.now();
    if (q > 0) { const r = letra('reloj', reloj(q)), b = document.getElementById('resto'), k = Math.ceil(q / 1000); if (b) b.style.width = parte(s); if (k <= 3 && k !== ui.pip) { ui.pip = k; suena(1, 660); } if (r) r.classList.toggle('ya', k <= 3); return; }
    suena(2); try { if (navigator.vibrate) navigator.vibrate([250, 120, 250]); } catch (_) { /* sin vibración */ }
    if (s.fase === 'tiempo') serie(true); else if (q < -5000) { s.fase = 'serie'; s.desde = Date.now(); guarda(); } else arranca(); // si el aparato estuvo dormido no arranca una cuenta a solas
    pinta(); if (!E.sesion) duerme();
  }, 200);
  /* Sólo se pintan las figuras a la vista o por llegar; las que quedan lejos sueltan su memoria (el iPhone la tiene contada). */
  function dibuja(ms, vivo) {
    masCartas(); const v = innerHeight, l = [...app.querySelectorAll('canvas')].map(c => [c, c.getBoundingClientRect()]);
    for (const [c, r] of l) {
      const m = c.dataset.modo, id = c.dataset.fig, ya = c.dataset.ok === '1';
      if (!r.width || r.bottom < -500 || r.top > v + 500) { if (ya) { c.width = c.height = 0; c.dataset.ok = ''; } continue; }
      if (vivo && ya && (m !== 'mov' || r.bottom <= 0 || r.top >= v)) continue;
      if (m === 'mov') { const f = F.fase(id, ms); F.pinta(c, id, f.t, f.a); } else F.pinta(c, id, m === 'fin' ? 1 : 0); c.dataset.ok = '1';
    }
  }
  let ult = 0; const cuadro = ms => { if (ms - ult > 30) { ult = ms; dibuja(ms, true); } requestAnimationFrame(cuadro); };
  let cambioT = 0; addEventListener('resize', () => { clearTimeout(cambioT); cambioT = setTimeout(pinta, 80); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (ui.pant === 'entrenando') despierta(); if (ui.pant === 'rutina' && otroDia()) { guarda(); pinta(); } } });

  window.Entrenamiento84 = {
    habito(r) { if (ui.fin && (!r.id || r.id === ui.fin.id)) { ui.fin.habito = r; if (ui.pant === 'fin') pinta(); } },
    guardado(r) { const m = r.ok ? '' : 'No se guardó: ' + r.detalle; if (m !== ui.error) { ui.error = m; if (ui.pant === 'rutina') pinta(); } },
    visible() { if (ui.pant === 'rutina' && otroDia()) guarda(); pinta(); },
    /* Desde Pendientes: abre esa rutina. Si toca hoy queda como «Rutina de hoy»; si es de otro día se abre para verla. */
    abre(id) { const m = E.mias.find(x => x.id === id); if (!m) return; if (agregando() && (tocan().includes(m) || E.borrador.id !== id) && pideSalir('abre', id)) { pinta(); return; } if (ui.pant === 'entrenando' && E.sesion) { if (E.sesion.mia === id) return; ACC.salir(); } /* lo que ibas haciendo queda «a la mitad» */ ui.info = null; ui.elige = null; if (tocan().includes(m)) { ACC.rutina(); if (!E.hecha || E.hecha.mia !== id) { ponMia(m); guarda(); } } else { ui.traer = null; ACC.editarR(id); } pinta(); },
    /* Desde Alarmas: abre sus días, hora y «Avisarme». */
    edita(id) { if (!E.mias.some(x => x.id === id)) return; if (ui.pant === 'entrenando' && E.sesion) ACC.salir(); ui.info = null; ui.elige = null; ui.traer = null; ACC.editarR(id); pinta(); },
    copiado(r) { ui.dicho = r.ok ? 'Copiada. En el iPhone o iPad abre Entrenamiento desde su ícono › Mis rutinas › Traer rutina › Pegar. Si no aparece, mándatela por Notas o Mensajes.' : 'No se pudo copiar.'; if (ui.pant === 'mias') pinta(); },
    prueba: () => ({ E, ui })
  };
  if (!MAC && 'serviceWorker' in navigator && location.protocol.startsWith('http')) { // se actualiza sola: baja lo nuevo y se recarga cuando no interrumpe
    const habia = !!navigator.serviceWorker.controller; let toca = false; const recarga = () => { if (toca && !E.sesion && ['rutina', 'mias', 'niveles', 'fin'].includes(ui.pant) && !ui.texto && ui.guardar === null && ui.traer === null && !ui.sale) { toca = false; location.reload(); } };
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia) { toca = true; recarga(); } }); setInterval(recarga, 3000);
    navigator.serviceWorker.register('sw.js').then(g => { document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') g.update().catch(() => {}); }); }).catch(() => {});
  }
  if (!MAC && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  pinta(); requestAnimationFrame(cuadro);
})();
