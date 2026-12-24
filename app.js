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
  function sano(e) {
    e = e && typeof e === 'object' ? e : {}; const o = (x, d) => x && typeof x === 'object' && !Array.isArray(x) ? x : d, n = { ...e, version: 1 };
    n.niveles = {}; n.rachas = {}; for (const f of R.FAMILIAS) { const t = R.familia(f).length; n.niveles[f] = Math.min(t, Math.max(1, Math.round(o(e.niveles, {})[f]) || 1)); n.rachas[f] = Math.min(2, Math.max(0, Math.round(o(e.rachas, {})[f]) || 0)); }
    n.pesos = {}; for (const k in o(e.pesos, {})) { const p = e.pesos[k]; if (R.POR[k] && p && p.kg > 0 && p.kg <= 500) n.pesos[k] = { kg: +p.kg, dia: String(p.dia || hoy()) }; }
    const p = o(e.pide, {}); n.pide = { zonas: (Array.isArray(p.zonas) ? p.zonas : []).filter(z => R.ZONAS.includes(z)), sin: (Array.isArray(p.sin) ? p.sin : []).filter(z => R.ZONAS.includes(z)), minutos: Math.max(0, Math.min(120, +p.minutos || 0)), cuantos: Math.max(0, Math.min(12, +p.cuantos || 0)), equipo: R.EQ.filter(q => (Array.isArray(p.equipo) ? p.equipo : ['barra', 'mancuernas']).includes(q)), nivel: [1, 2, 3].includes(p.nivel) ? p.nivel : 1, solo: Array.isArray(p.solo) ? p.solo.filter(q => R.EQ.includes(q)) : null, quita: (Array.isArray(p.quita) ? p.quita : []).filter(q => R.EQ.includes(q)), grupos: (Array.isArray(p.grupos) ? p.grupos : []).filter(g => typeof g === 'string') };
    if (!n.pide.zonas.length) n.pide.zonas = ['Cuerpo completo']; if (!e.pide) { n.pide.minutos = 35; n.pide.cuantos = 6; }
    const items = a => (Array.isArray(a) ? a : []).map(R.renglon).filter(Boolean), txt = (x, d) => typeof x === 'string' && x.trim() ? x.slice(0, 60) : d;
    n.rutina = items(e.rutina); n.dia = String(e.dia || ''); n.historial = Array.isArray(e.historial) ? e.historial : []; n.avisos = Array.isArray(e.avisos) ? e.avisos : [];
    n.hecha = e.hecha && Array.isArray(e.hecha.zonas) ? e.hecha : null; // de qué es la rutina en pantalla
    n.mias = (Array.isArray(e.mias) ? e.mias : []).filter(m => m && typeof m.id === 'string').map(m => ({ ...m, nombre: txt(m.nombre, 'Mi rutina'), items: items(m.items) }));
    n.borrador = e.borrador && typeof e.borrador === 'object' ? { id: e.borrador.id || null, nombre: typeof e.borrador.nombre === 'string' ? e.borrador.nombre.slice(0, 60) : '', items: items(e.borrador.items) } : null;
    const me = o(e.memoria, {}); n.memoria = { ultimas: {}, usos: {}, vetados: (Array.isArray(me.vetados) ? me.vetados : []).filter(k => R.POR[k]) };
    for (const z in o(me.ultimas, {})) if (Array.isArray(me.ultimas[z])) n.memoria.ultimas[z] = me.ultimas[z].filter(k => R.POR[k]); for (const k in o(me.usos, {})) if (R.POR[k] && me.usos[k] > 0) n.memoria.usos[k] = +me.usos[k];
    const s = o(e.sesion, null); n.sesion = null;
    if (s) { const it = items(s.items); if (it.length && s.i >= 0 && s.i < it.length) n.sesion = { ...s, items: it, s: Math.max(0, Math.min(it[s.i].series - 1, +s.s || 0)), hechas: it.map((_, k) => ({ listas: +((s.hechas || [])[k] || {}).listas || 0, intentadas: +((s.hechas || [])[k] || {}).intentadas || 0 })), fase: ['serie', 'descanso', 'tiempo'].includes(s.fase) ? s.fase : 'serie' }; }
    return n;
  }
  let local = null; if (!puente) { try { local = JSON.parse(localStorage.getItem(CLAVE + (MAC ? '-mac' : ''))); } catch (_) { local = null; } }
  let E = sano(puente ? window.ESTADO84 : local);
  const ui = { pant: 'rutina', sel: 0, det: false, opciones: false, texto: '', dice: '', no: false, aviso: '', fam: 'Empuje', niv: 0, kg: {}, fin: null, base: null, guardar: null, bib: { q: '', zona: '', equipo: '', nivel: 0 }, info: null, traer: null, dicho: '', error: puente && window.ERROR84 || '' };
  function guarda() {
    if (puente) { puente.postMessage({ tipo: 'guardar', estado: JSON.stringify(E) }); return; }
    try { localStorage.setItem(CLAVE + (MAC ? '-mac' : ''), JSON.stringify(E)); ui.error = ''; } catch (_) { ui.error = 'No se pudo guardar en este aparato.'; }
  }
  const arma = () => R.armar(E.pide, E.niveles, E.memoria);
  const pon = a => { E.rutina = a.items; E.dia = hoy(); E.hecha = { zonas: E.pide.zonas, sin: E.pide.sin, grupos: E.pide.grupos }; ui.aviso = a.aviso; ui.sel = 0; ui.guardar = null; };
  const nueva = () => pon(arma());
  const anota = () => { if (E.rutina.length) E.memoria = R.recuerda(E.memoria, E.rutina); }; // para que la siguiente sea distinta
  if (!E.sesion && (E.dia !== hoy() || !E.rutina.length)) { anota(); nueva(); }

  /* ---------- Piezas ---------- */
  const fig = (id, modo, clase) => `<div class="${clase || 'fig'}"><canvas data-fig="${id}" data-modo="${modo || 'mov'}" role="img" aria-label="${X(R.POR[id].nombre)}${modo === 'ini' ? ', inicio' : modo === 'fin' ? ', final' : ', en movimiento'}"></canvas></div>`;
  const pares = id => `<div class="pares"><div class="par">${fig(id, 'ini')}Inicio</div><div class="par">${fig(id, 'fin')}Final</div></div>`;
  const sub = e => e.zona + (e.nivel ? ' · ' + e.familia + ', nivel ' + e.nivel : ' · ' + R.NIVELES[e.dif]);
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
  const resumen = it => { if (!it.length) return 'Sin ejercicios'; const p = new Set(it.map(i => !!R.POR[i.id].peso)), ser = [...new Set(it.map(i => i.series))]; return `${p.size === 2 ? 'Calistenia y pesas' : p.has(true) ? 'Pesas' : 'Calistenia'} · ${it.length} ${it.length === 1 ? 'ejercicio' : 'ejercicios'} · ${ser.length === 1 ? ser[0] + (ser[0] === 1 ? ' serie' : ' series') + (it.length > 1 ? ' cada uno' : '') : 'de ' + Math.min(...ser) + ' a ' + Math.max(...ser) + ' series'} · unos ${R.minutos(it)} min`; };
  const cabeza = () => E.hecha && E.hecha.nombre ? E.hecha.nombre : zonaTxt({ sin: [], ...(E.hecha || E.pide) });
  const diceHTML = () => { const p = E.pide; return X(ui.dice || zonaTxt(p) + ' · ' + R.NIVELES[p.nivel] + ' · ' + (p.minutos ? p.minutos + ' min' : 'sin límite de tiempo') + ' · ' + nEq(usa(p))) + (ui.aviso ? ' <b>' + X(ui.aviso) + '</b>' : ''); };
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
  function vRutina() {
    const it = E.rutina, s = E.sesion, e = it[ui.sel] && R.POR[it[ui.sel].id];
    return `<section class="pant">
      <header class="cab"><div><h1>Rutina de hoy · ${X(cabeza())}</h1><p class="sub">${resumen(it)}</p></div><div class="bot"><button class="b" data-a="guardar" ${it.length ? '' : 'disabled'}>Guardar</button><button class="b" data-a="mias">Mis rutinas</button><button class="b" data-a="niveles">Mis niveles</button><button class="b p" data-a="empezar" ${it.length ? '' : 'disabled'}>Empezar</button></div></header>
      ${ui.error ? `<div class="nota"><span class="dice no">${X(ui.error)}</span></div>` : ''}${guardarUI()}${dichoUI()}
      ${s ? `<div class="nota"><span><b>Tienes una rutina a la mitad.</b> ${X(R.POR[s.items[s.i].id].nombre)} · ejercicio ${s.i + 1} de ${s.items.length}</span><button class="b p" data-a="continuar">Continuar</button><button class="b" data-a="descartar" data-seguro="¿Descartar? Toca otra vez">Descartar</button></div>` : ''}
      <form class="armar" data-a="armar"><div class="fila"><input id="texto" value="${X(ui.texto)}" placeholder="Escribe o dicta: «espalda con poleas en 30 minutos»" aria-label="Qué quieres entrenar" autocomplete="off" enterkeyhint="go"><button class="b" type="submit">Armar</button><button class="b" type="button" data-a="opciones" aria-expanded="${ui.opciones}">Opciones ${ui.opciones ? '▴' : '▾'}</button></div>
      <p class="dice ${ui.no ? 'no' : ''}" id="dice">${diceHTML()}</p>
      ${ui.opciones ? `<div class="op" id="op">${opcionesHTML()}</div>` : ''}</form>
      <div class="cuerpo"><div class="tarjetas">${it.map((i, k) => { const x = R.POR[i.id]; return `<div class="tar ${k === ui.sel ? 'sel' : ''}"><button class="abre" data-a="ver" data-v="${k}" aria-label="${X(x.nombre)}: ver cómo se hace">${fig(i.id)}<span class="pie"><span><span class="nom">${x.nombre}</span><span class="fam">${sub(x)}</span></span><span class="meta">${R.meta(x, i)}</span></span></button><div class="mini"><button data-a="otro" data-v="${k}" aria-label="Cambiar ${X(x.nombre)} por otro">Cambiar</button><button data-a="vetar" data-v="${k}" aria-label="No me gusta ${X(x.nombre)}">No me gusta</button></div></div>`; }).join('')}</div>
      ${e ? detalle(e, it[ui.sel]) : ''}</div>
      <button class="b p abajo" data-a="empezar" ${it.length ? '' : 'disabled'}>Empezar</button></section>`;
  }
  function detalle(e, item) {
    let cambio = '';
    if (e.nivel) { const f = R.familia(e.familia), a = f[e.nivel - 2], b = f[e.nivel]; cambio = `<div class="cambio"><b class="t">Cambiar de nivel</b><button data-a="cambiar" data-v="-1" ${a ? '' : 'disabled'}>Más fácil <b>${a ? a.nombre : 'Es el primero'}</b></button><button data-a="cambiar" data-v="1" ${b ? '' : 'disabled'}>Más difícil <b>${b ? b.nombre : 'Es el último'}</b></button></div>`; }
    return `<aside class="det ${ui.det ? 'abierto' : ''}" aria-label="Detalle del ejercicio"><button class="b cerrar" data-a="cerrar">Cerrar</button><div><h2>${e.nombre}</h2><p class="sub">${sub(e)} · ${eqTxt(e)} · ${R.meta(e, item)}</p></div>${fig(e.id, 'mov', 'grande')}${pares(e.id)}<div><b class="t">Cómo se hace</b><ol>${e.pasos.map(x => `<li>${x}</li>`).join('')}</ol></div>${pesoUI(e)}<div class="dosb"><button class="b" data-a="otro" data-v="${ui.sel}">Cambiar</button><button class="b" data-a="vetar" data-v="${ui.sel}">No me gusta</button></div>${cambio}</aside>`;
  }

  /* ---------- Entrenando ---------- */
  const reloj = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function vEntrenando() {
    const s = E.sesion, it = s.items[s.i], e = R.POR[it.id], des = s.fase === 'descanso';
    const tramos = s.items.map((x, k) => `<i style="--v:${k < s.i ? 100 : k === s.i ? Math.round(s.s / x.series * 100) : 0}%"></i>`).join('');
    const que = veces(it);
    const lado = des
      ? `<h1>Descanso</h1><p class="sub">Sigue: ${X(e.nombre)} · serie ${s.s + 1} de ${it.series}</p><div class="enorme" id="reloj" role="timer">${reloj(s.fin - Date.now())}</div><p>${que + (e.lado ? ' por lado' : '')}${e.peso && kgDe(e.id) ? ' · ' + kgDe(e.id) + ' kg' : ''}</p><div class="acc"><div class="dos"><button class="b" data-a="mas15">+ 15 s</button><button class="b p" data-a="seguir">Seguir ya</button></div></div>`
      : `<h1>${e.nombre}</h1><p class="sub">Serie ${s.s + 1} de ${it.series}</p><div class="enorme" ${s.fase === 'tiempo' ? 'id="reloj" role="timer"' : ''}>${s.fase === 'tiempo' ? reloj(s.fin - Date.now()) : que}</div>${e.lado ? '<p><b>Por lado:</b> primero uno y luego el otro.</p>' : ''}<p>${e.clave}</p>${pesoUI(e)}<div class="acc">${e.seg && s.fase === 'serie' ? `<button class="b p" data-a="cuenta">Empezar ${R.cuanto(it)} s</button>` : '<button class="b p" data-a="lista">Serie lista</button>'}<button class="liga" data-a="incompleta">No la completé</button></div>`;
    return `<section class="pant"><header class="barra"><button class="b" data-a="salir">Salir</button><div class="tramos" aria-hidden="true">${tramos}</div><span class="cuenta">${MAC || innerWidth >= 700 ? 'Ejercicio ' : ''}${s.i + 1} de ${s.items.length}</span></header><div class="ent"><div class="escena">${fig(e.id)}</div><div class="lado">${pares(e.id)}${lado}</div></div></section>`;
  }
  function empezar(items, nombre) { items.forEach(i => { if (i.kg) ui.kg[i.id] = i.kg; }); E.sesion = { id: nuevoId(), nombre: nombre || undefined, items: items.map(i => ({ ...i })), i: 0, s: 0, fase: 'serie', fin: 0, inicio: Date.now(), hechas: items.map(() => ({ listas: 0, intentadas: 0 })) }; ui.pant = 'entrenando'; ui.dicho = ''; }
  function serie(bien) {
    const s = E.sesion; if (!s || s.fase === 'descanso') return; const it = s.items[s.i], e = R.POR[it.id], h = s.hechas[s.i];
    h.intentadas++; if (bien) h.listas++;
    const pausa = R.descanso(it); if (e.peso && kgDe(e.id) > 0) E.pesos[e.id] = { kg: kgDe(e.id), dia: hoy() };
    if (s.s + 1 < it.series) s.s++; else if (s.i + 1 < s.items.length) { s.i++; s.s = 0; } else return terminar();
    if (!pausa) { s.fase = 'serie'; guarda(); return; } s.fase = 'descanso'; s.fin = Date.now() + pausa * 1000; guarda();
  }
  function terminar() {
    const s = E.sesion, hechos = s.items.map((x, k) => ({ id: x.id, series: x.series, listas: s.hechas[k].listas, intentadas: s.hechas[k].intentadas, kg: E.pesos[x.id] && R.POR[x.id].peso ? E.pesos[x.id].kg : undefined }));
    // para subir de nivel sólo cuentan los ejercicios con sus repeticiones completas, no los que bajaste a mano
    const enteros = hechos.filter((x, k) => R.cuanto(s.items[k]) >= (R.POR[x.id].seg || R.POR[x.id].reps));
    const p = R.progresar(E.niveles, E.rachas, enteros), min = Math.max(1, Math.round((Date.now() - s.inicio) / 60000)), listas = hechos.reduce((a, x) => a + x.listas, 0), total = hechos.reduce((a, x) => a + x.series, 0);
    E.niveles = p.niveles; E.rachas = p.rachas; E.historial.push({ id: s.id, dia: hoy(), min, listas, total, hechos }); if (E.historial.length > 1000) E.historial = E.historial.slice(-1000); E.memoria = R.recuerda(E.memoria, s.items); E.sesion = null;
    ui.fin = { id: s.id, dia: hoy(), n: hechos.length, min, listas, total, subio: p.subio, habito: puente ? { estado: 'espera' } : null, fig: s.items[s.items.length - 1].id }; ui.pant = 'fin';
    if (!puente) E.avisos = [...E.avisos, { id: s.id, dia: hoy(), n: hechos.length, min, abierto: false }].slice(-20);
    const antes = ui.aviso; nueva(); ui.aviso = antes; guarda(); suena(3);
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
  function vNiveles() {
    const f = ui.fam, l = R.familia(f), n = E.niveles[f]; if (ui.niv) return vNivel(l[ui.niv - 1], l, n);
    return `<section class="pant"><header class="cab"><div><h1>Mis niveles</h1><p class="sub">Toca cualquier nivel para ver cómo se hace. Verlo no cambia tu avance.</p></div><div class="bot">${volver}</div></header>
      <div class="fams">${R.FAMILIAS.map(x => `<button class="fa ${x === f ? 'sel' : ''}" data-a="fam" data-v="${x}" aria-pressed="${x === f}"><span>${x}<em>${E.niveles[x]} de ${R.familia(x).length}</em></span>${barritas(x)}</button>`).join('')}</div>
      <p class="vas"><b>${f}:</b> ${vas(f)}</p>
      <div class="nivs">${l.map(e => { const et = estado(e, n); return `<button class="tar ${e.nivel === n ? 'sel' : ''}" data-a="niv" data-v="${e.nivel}"><span class="arr"><span>Nivel ${e.nivel}</span><span class="et ${et[0]}">${et[1]}</span></span>${fig(e.id)}<span class="nom" data-n="Nivel ${e.nivel}">${e.nombre}</span></button>`; }).join('')}</div></section>`;
  }
  function vNivel(e, l, n) {
    const et = estado(e, n), f = e.familia, act = l[n - 1], ra = Math.min(1, E.rachas[f]), regla = 'completa todas tus series dos entrenamientos seguidos', falta = e.nivel < n ? 'Ya lo lograste. Puedes volver a entrenarlo cuando quieras.' : e.nivel === n ? (l[n] ? `Vas aquí. Para subir a ${l[n].nombre}, ${regla}. Llevas ${ra} de 2.` : 'Es el último nivel y ya estás en él. Sigue completando tus series.') : e.nivel === n + 1 ? `Te falta un paso: ${regla} de ${act.nombre}. Llevas ${ra} de 2.` : `Te faltan ${e.nivel - n} niveles. En cada uno, ${regla}. Ahora vas en ${act.nombre} (${ra} de 2).`;
    const fl = (d, t) => { const o = l[e.nivel - 1 + d]; return `<button class="b flecha" data-a="niv" data-v="${o ? o.nivel : ''}" ${o ? '' : 'disabled'}>${d < 0 ? '‹ ' : ''}${t}${d > 0 ? ' ›' : ''}</button>`; };
    return `<section class="pant"><header class="cab"><div><h1>${e.nombre}</h1><p class="sub">${f} · nivel ${e.nivel} de ${l.length} <span class="et ${et[0]}">${et[1]}</span></p></div><div class="bot"><button class="b" data-a="niv" data-v="0">Todos los niveles</button>${volver}</div></header>
      <div class="nivel"><div class="escena">${fig(e.id)}</div><div class="datos">${pares(e.id)}<p class="cuantas"><b>${R.meta(e)}</b> <span>${eqTxt(e)}</span></p><div><b class="t">Cómo se hace</b><ol>${e.pasos.map(x => `<li>${x}</li>`).join('')}</ol></div><p>${e.clave}</p><div class="nota"><span><b>Qué falta para llegar:</b> ${falta}</span></div>
      ${e.nivel === n ? '' : `<button class="b" data-a="entrenarNivel" data-v="${e.nivel}" data-seguro="¿Cambiar tu nivel de ${n} a ${e.nivel}? Toca otra vez">Entrenar en este nivel</button>`}</div></div>
      <footer class="flechas">${fl(-1, 'Nivel anterior')}<span class="vas">${vas(f)}</span>${fl(1, 'Nivel siguiente')}</footer></section>`;
  }

  /* ---------- Mis rutinas ---------- */
  const zonasDe = it => [...new Set(it.map(i => R.POR[i.id].zona))].join(', ');
  function vMias() {
    return `<section class="pant"><header class="cab"><div><h1>Mis rutinas</h1><p class="sub">${E.mias.length ? E.mias.length + (E.mias.length === 1 ? ' guardada' : ' guardadas') + ' en este aparato' : 'Arma una a tu gusto o guarda una automática.'}</p></div><div class="bot"><button class="b" data-a="biblioteca">Ver ejercicios</button><button class="b" data-a="traer">Traer rutina</button><button class="b p si" data-a="nuevaR">Nueva rutina</button>${volver}</div></header>
      ${ui.traer !== null ? traerUI() : ''}${dichoUI()}
      ${E.borrador ? `<div class="nota"><span><b>Tienes una rutina sin guardar.</b> ${X(E.borrador.nombre || 'Sin nombre')} · ${E.borrador.items.length} ${E.borrador.items.length === 1 ? 'ejercicio' : 'ejercicios'}</span><button class="b p" data-a="seguirR">Seguir</button><button class="b" data-a="tirarR" data-seguro="¿Descartar cambios? Toca otra vez">Descartar</button></div>` : ''}
      <div class="lista">${E.mias.map(m => `<article class="mia"><div class="mfigs">${m.items.slice(0, 4).map(i => fig(i.id, 'ini')).join('')}</div><div class="mtxt"><h2>${X(m.nombre)}</h2><p class="sub">${X(zonasDe(m.items))}</p><p class="sub">${resumen(m.items)}</p></div><div class="macc"><button class="b p si" data-a="empezarR" data-v="${m.id}" data-seguro="Se pierde la anterior: toca otra vez" ${m.items.length ? '' : 'disabled'}>Empezar</button><button class="b" data-a="editarR" data-v="${m.id}">Editar</button><button class="b" data-a="duplicarR" data-v="${m.id}">Duplicar</button><button class="b" data-a="enviarR" data-v="${m.id}">Copiar para otro aparato</button><button class="b" data-a="borrarR" data-v="${m.id}" data-seguro="¿Borrar? Toca otra vez">Borrar</button></div></article>`).join('') || `<div class="vacio"><p>Aún no tienes rutinas propias.</p><button class="b p si" data-a="nuevaR">Crear la primera</button></div>`}</div></section>`;
  }
  function traerUI() {
    const t = ui.traer, d = t.r, igual = d && E.mias.find(m => m.nombre === d.nombre);
    return `<div class="nota traer"><span>${d ? `<b>${X(d.nombre)}</b> · ${resumen(d.items)}${d.faltan ? ' · ' + d.faltan + ' que esta versión no conoce' : ''}` : '<b>Trae una rutina de tu Mac, iPhone o iPad.</b> Allá toca «Copiar para otro aparato» y aquí pégala.'}${t.mal ? ` <b class="dice no">${X(t.mal)}</b>` : ''}</span>
      ${d ? `${igual ? `<button class="b" data-a="traerOk" data-v="cambia">Reemplazar «${X(igual.nombre)}»</button>` : ''}<button class="b p" data-a="traerOk">${igual ? 'Guardar como otra' : 'Guardar'}</button>` : `<textarea id="pega" rows="2" aria-label="Pega aquí la rutina" placeholder="Pega aquí el texto de la rutina">${X(t.t)}</textarea>${navigator.clipboard && navigator.clipboard.readText && !puente ? '<button class="b p" data-a="pegar">Pegar</button>' : ''}`}<button class="b" data-a="noTraer">Cancelar</button></div>`;
  }
  const campo = (k, c, t, v, u) => `<div class="campo"><span>${t}</span><div><button data-a="ed" data-k="${k}" data-c="${c}" data-v="-1" aria-label="Menos ${t.toLowerCase()}">−</button><input id="e-${c}-${k}" inputmode="decimal" data-ed="${c}" data-k="${k}" value="${v}" aria-label="${t}"><button data-a="ed" data-k="${k}" data-c="${c}" data-v="1" aria-label="Más ${t.toLowerCase()}">+</button></div>${u ? `<em>${u}</em>` : ''}</div>`;
  const ancho = () => innerWidth >= 1000;
  function vEditor() {
    const b = E.borrador;
    return `<section class="pant"><header class="cab"><div class="nomR"><label for="nomB">Nombre de la rutina</label><input id="nomB" maxlength="60" value="${X(b.nombre)}" placeholder="Por ejemplo: Pecho del lunes" autocomplete="off" enterkeyhint="done"></div><div class="bot"><button class="b" data-a="mias">Salir</button><button class="b p si" data-a="guardarR" ${b.items.length ? '' : 'disabled'}>Guardar rutina</button>${volver}</div></header>
      ${dichoUI()}<div class="taller ${ancho() ? '' : 'uno'}"><div class="lista" id="orden"><p class="sub">${b.items.length ? resumen(b.items) : 'Todavía no hay ejercicios.'}</p>${b.items.map((i, k) => { const e = R.POR[i.id]; return `<article class="ren"><div class="rcab"><button class="rfig" data-a="info" data-v="${e.id}" aria-label="Ver ${X(e.nombre)}">${fig(e.id, 'ini')}</button><span><span class="nom">${k + 1}. ${e.nombre}</span><span class="fam">${sub(e)}</span></span><div class="rbot"><button data-a="mueve" data-k="${k}" data-v="-1" ${k ? '' : 'disabled'} aria-label="Subir">↑</button><button data-a="mueve" data-k="${k}" data-v="1" ${k < b.items.length - 1 ? '' : 'disabled'} aria-label="Bajar">↓</button><button data-a="quitaI" data-k="${k}">Quitar</button></div></div>
        <div class="campos">${campo(k, 'series', 'Series', i.series)}${campo(k, e.seg ? 'seg' : 'reps', e.seg ? 'Segundos' : 'Repeticiones', R.cuanto(i), e.lado ? 'por lado' : '')}${e.peso ? campo(k, 'kg', 'Peso (kg)', i.kg || 0) : ''}${campo(k, 'descanso', 'Descanso (s)', R.descanso(i))}</div></article>`; }).join('')}
        ${ancho() ? '' : '<button class="b p si" data-a="agregar">Agregar ejercicios</button>'}</div>${ancho() ? `<div class="lateral">${bibUI(true)}</div>` : ''}</div></section>`;
  }

  /* ---------- Biblioteca ---------- */
  const filtra = () => { const b = ui.bib, q = R.limpia(b.q).split(' ').filter(Boolean); return R.CAT.filter(e => (!b.zona || e.zona === b.zona) && (!b.nivel || e.dif === b.nivel) && (!b.equipo || (b.equipo === 'nogusta' ? E.memoria.vetados.includes(e.id) : b.equipo === 'mio' ? R.puede(e, E.pide.equipo) : b.equipo === 'nada' ? !e.equipo.length : e.equipo.includes(b.equipo))) && (!q.length || (t => q.every(p => t.includes(' ' + p) || (p.length > 3 && t.includes(p))))(' ' + R.limpia([e.nombre, e.zona, e.grupo, R.NIVELES[e.dif], eqTxt(e)].join(' '))))); };
  const eleg = (k, v, ops, t) => `<select id="f-${k}" data-f="${k}" aria-label="${t}">${ops.map(([a, b]) => `<option value="${a}" ${String(v) === String(a) ? 'selected' : ''}>${b}</option>`).join('')}</select>`;
  function resHTML(agrega) {
    const l = filtra(), en = E.borrador ? E.borrador.items.map(i => i.id) : [];
    return `<p class="sub">${l.length} ${l.length === 1 ? 'ejercicio' : 'ejercicios'}</p><div class="bib">${l.map(e => { const no = E.memoria.vetados.includes(e.id); return `<div class="tar"><button class="abre" data-a="info" data-v="${e.id}" aria-label="${X(e.nombre)}: ver cómo se hace">${fig(e.id)}<span class="nom">${e.nombre}</span><span class="fam">${e.zona} · ${R.NIVELES[e.dif]}</span><span class="fam">${eqTxt(e)}</span></button><div class="mini">${agrega ? `<button data-a="mete" data-v="${e.id}" class="${en.includes(e.id) ? 'ya' : ''}">${en.includes(e.id) ? '✓ Agregado · otra vez' : 'Agregar'}</button>` : `<button data-a="gusto" data-v="${e.id}" class="${no ? 'ya' : ''}">${no ? 'Volver a activar' : 'No me gusta'}</button>`}</div></div>`; }).join('') || '<p class="vacio">Nada con esos filtros. Prueba con otra zona, equipo o nivel.</p>'}</div>`;
  }
  function bibUI(agrega) {
    const b = ui.bib; return `<div class="filtros"><input id="busca" type="search" value="${X(b.q)}" placeholder="Buscar: press, remo, glúteo…" aria-label="Buscar ejercicio" autocomplete="off" enterkeyhint="search">${eleg('zona', b.zona, [['', 'Todas las zonas'], ...R.ZONAS.slice(1).map(z => [z, z])], 'Zona')}${eleg('equipo', b.equipo, [['', 'Todo el equipo'], ['mio', 'El que tengo'], ['nada', 'Sin equipo'], ...R.EQ.map(q => [q, R.EQUIPO[q]]), ['nogusta', 'No me gusta']], 'Equipo')}${eleg('nivel', b.nivel, [[0, 'Todos los niveles'], [1, R.NIVELES[1]], [2, R.NIVELES[2]], [3, R.NIVELES[3]]], 'Nivel')}</div><div class="res" id="res">${resHTML(agrega)}</div>`;
  }
  const agregando = () => ui.pant === 'editor' || (ui.pant === 'biblioteca' && ui.agrega);
  const vBiblioteca = () => `<section class="pant"><header class="cab"><div><h1>${ui.agrega ? 'Agregar ejercicios' : 'Ejercicios'}</h1><p class="sub">${ui.agrega ? `Llevas ${E.borrador.items.length} en «${X(E.borrador.nombre || 'Mi rutina')}»` : 'Toca uno para ver cómo se hace.'}</p></div><div class="bot">${ui.agrega ? '<button class="b p si" data-a="listoB">Listo</button>' : '<button class="b" data-a="mias">Mis rutinas</button>'}${volver}</div></header>${bibUI(ui.agrega)}</section>`;
  function infoUI() {
    const e = R.POR[ui.info]; if (!e) return ''; const no = E.memoria.vetados.includes(e.id);
    return `<div class="velo" data-a="cierraInfo"><aside class="hoja" role="dialog" aria-label="${X(e.nombre)}"><div class="hcab"><div><h2>${e.nombre}</h2><p class="sub">${sub(e)} · ${eqTxt(e)} · ${R.meta(e)}</p></div><button class="b" data-a="cierraInfo">Cerrar</button></div>${fig(e.id, 'mov', 'grande')}${pares(e.id)}<div><b class="t">Cómo se hace</b><ol>${e.pasos.map(x => `<li>${x}</li>`).join('')}</ol></div><p>${e.clave}</p><div class="dosb">${agregando() ? `<button class="b p" data-a="mete" data-v="${e.id}">Agregar</button>` : ''}<button class="b" data-a="gusto" data-v="${e.id}">${no ? 'Volver a activar' : 'No me gusta'}</button></div></aside></div>`;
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
  function pone(k, c, v) { const i = E.borrador.items[k], [a, b] = TOPE[c]; if (!i) return; v = Math.max(a, Math.min(b, Number.isFinite(v) ? v : a)); i[c] = c === 'kg' ? Math.round(v * 2) / 2 : Math.round(v); if (c === 'kg' && !i.kg) delete i.kg; guarda(); }
  function copia(texto) { // la Mac copia por su lado; en iPhone y iPad basta un área de texto si no hay portapapeles
    const ok = b => { ui.dicho = b ? 'Copiada. En el otro aparato abre Mis rutinas › Traer rutina y pégala. Si no aparece, mándatela por Notas o Mensajes.' : 'No se pudo copiar.'; if (ui.pant === 'mias') pinta(); };
    if (puente) { puente.postMessage({ tipo: 'copiar', texto }); return; } const viejo = () => { const t = document.createElement('textarea'); t.value = texto; t.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.appendChild(t); t.select(); t.setSelectionRange(0, texto.length); let b = false; try { b = document.execCommand('copy'); } catch (_) { b = false; } t.remove(); ok(b); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(() => ok(true), viejo); else viejo();
  }
  const leeTraida = t => { ui.traer.t = t; ui.traer.r = R.desempaca(t); ui.traer.mal = ui.traer.r || !t.trim() ? '' : 'Ese texto no trae una rutina completa. Cópiala otra vez.'; };
  function veta(id, no) { const v = E.memoria.vetados.filter(x => x !== id); E.memoria = { ...E.memoria, vetados: no ? [...v, id] : v }; }
  function cambia(k) { const i = E.rutina[k], n = R.otro(E.rutina, k, E.pide, E.niveles, E.memoria); ui.aviso = ''; ui.dicho = ''; if (!n) return null; const t = Math.max(0, ...Object.values(E.memoria.usos)) + 1; E.memoria = { ...E.memoria, usos: { ...E.memoria.usos, [i.id]: t } }; E.rutina = E.rutina.map((x, j) => j === k ? { id: n.id, series: i.series } : x); return n; }
  const ACC = {
    niveles() { ui.pant = 'niveles'; ui.niv = 0; ui.dicho = ''; }, rutina() { ui.pant = 'rutina'; ui.det = false; ui.dicho = ''; ui.traer = null; if (!E.sesion && E.dia !== hoy()) { anota(); nueva(); guarda(); } },
    empezar() { if (!E.rutina.length) return; if (E.sesion && !confirma('empezar')) return; empezar(E.rutina); guarda(); despierta(); },
    continuar() { ui.pant = 'entrenando'; if (E.sesion.fase === 'descanso' && E.sesion.fin < Date.now()) E.sesion.fase = 'serie'; despierta(); }, descartar() { if (!confirma('descartar')) return; E.sesion = null; guarda(); },
    salir() { if (E.sesion.fase === 'tiempo') E.sesion.fase = 'serie'; ui.pant = 'rutina'; ui.dicho = ''; guarda(); duerme(); },
    opciones() { ui.opciones = !ui.opciones; }, ver(v) { ui.sel = +v; ui.det = true; }, cerrar() { ui.det = false; },
    zona(v) { opcion(p => { if (v === 'Cuerpo completo') p.zonas = [v]; else { p.zonas = p.zonas.filter(z => z !== 'Cuerpo completo'); p.zonas = p.zonas.includes(v) ? p.zonas.filter(z => z !== v) : [...p.zonas, v]; if (!p.zonas.length) p.zonas = ['Cuerpo completo']; } }); },
    min(v) { opcion(p => { p.minutos = p.minutos === +v ? 0 : +v; }, 1); }, cuantos(v) { opcion(p => { p.cuantos = +v; }, 1); }, dif(v) { opcion(p => { p.nivel = +v; }, 1); },
    equipo(v) { opcion(p => { p.solo = null; p.quita = []; p.equipo = v === 'todo' ? [...R.EQ] : !v ? [] : R.EQ.filter(x => x === v ? !p.equipo.includes(x) : p.equipo.includes(x)); }, 1); },
    quitaHoy() { opcion(p => { p.solo = null; p.quita = []; }); }, vetados() { ui.bib = { q: '', zona: '', equipo: 'nogusta', nivel: 0 }; ui.agrega = false; ui.pant = 'biblioteca'; },
    otro(v) { const k = +v, n = cambia(k); if (n) ui.sel = k; else ui.aviso = 'No hay otro ejercicio de ' + R.POR[E.rutina[k].id].zona.toLowerCase() + ' con tu equipo.'; guarda(); },
    vetar(v) { const k = +v, e = R.POR[E.rutina[k].id]; veta(e.id, true); const n = cambia(k); if (!n) { E.rutina = E.rutina.filter((_, j) => j !== k); ui.sel = 0; ui.det = false; } ui.dicho = `«${e.nombre}» ya no saldrá. Lo reactivas en Opciones › No me gusta.`; guarda(); },
    guardar() { ui.guardar = E.hecha && E.hecha.nombre || cabeza(); }, noGuardar() { ui.guardar = null; },
    mias() { ui.pant = 'mias'; ui.dicho = ''; ui.traer = null; ui.info = null; }, biblioteca() { ui.pant = 'biblioteca'; ui.agrega = false; ui.dicho = ''; ui.bib = { q: '', zona: '', equipo: '', nivel: 0 }; },
    nuevaR() { if (!E.borrador || E.borrador.items.length === 0) E.borrador = { id: null, nombre: '', items: [] }; else if (!confirma('nuevaR')) { ui.dicho = 'Tienes una rutina sin guardar. Toca otra vez «Nueva rutina» para descartarla, o «Seguir» para terminarla.'; return; } else E.borrador = { id: null, nombre: '', items: [] }; ui.bib = { q: '', zona: '', equipo: 'mio', nivel: 0 }; ui.dicho = ''; ui.pant = 'editor'; guarda(); },
    seguirR() { ui.pant = 'editor'; }, tirarR() { if (!confirma('tirarR')) return; E.borrador = null; guarda(); },
    editarR(v) { const m = mia(v); if (E.borrador && E.borrador.id !== v && E.borrador.items.length) { ui.dicho = 'Primero guarda o descarta la rutina que dejaste a medias.'; return; } if (!E.borrador || E.borrador.id !== v) E.borrador = { id: m.id, nombre: m.nombre, items: copiaDe(m.items) }; ui.bib = { q: '', zona: '', equipo: 'mio', nivel: 0 }; ui.dicho = ''; ui.pant = 'editor'; guarda(); },
    guardarR() { const b = E.borrador; if (!b.items.length) return; const n = b.nombre.trim() || 'Rutina de ' + zonasDe(b.items).toLowerCase(), m = b.id && mia(b.id); if (m) { m.items = b.items; m.nombre = n === m.nombre ? n : libre(n); m.editada = hoy(); } else E.mias.push({ id: nuevoId(), nombre: libre(n), items: b.items, creada: hoy() }); E.borrador = null; ui.pant = 'mias'; ui.dicho = 'Rutina guardada.'; guarda(); },
    duplicarR(v) { const m = mia(v); E.mias.splice(E.mias.indexOf(m) + 1, 0, { ...copiaDe(m), id: nuevoId(), nombre: libre(m.nombre), creada: hoy() }); ui.dicho = 'Rutina duplicada.'; guarda(); },
    borrarR(v) { if (!confirma('borrarR', v)) return; const m = mia(v); E.mias = E.mias.filter(x => x !== m); if (E.borrador && E.borrador.id === v) E.borrador = null; ui.dicho = `«${m.nombre}» se borró.`; guarda(); },
    empezarR(v) { const m = mia(v); if (!m || !m.items.length) return; if (E.sesion && !confirma('empezarR', v)) return; empezar(m.items, m.nombre); guarda(); despierta(); },
    enviarR(v) { copia(R.empaca(mia(v))); }, traer() { ui.traer = { t: '', r: null, mal: '' }; ui.dicho = ''; }, noTraer() { ui.traer = null; },
    pegar() { navigator.clipboard.readText().then(t => { if (ui.traer) { leeTraida(t); if (!t.trim()) ui.traer.mal = 'No hay nada copiado.'; pinta(); } }, () => { if (ui.traer) { ui.traer.mal = 'Mantén presionado el recuadro y toca Pegar.'; pinta(); } }); },
    traerOk(v) { const d = ui.traer.r, m = v && E.mias.find(x => x.nombre === d.nombre); if (m) { m.items = d.items; m.editada = hoy(); } else E.mias.push({ id: nuevoId(), nombre: libre(d.nombre), items: d.items, creada: hoy() }); ui.traer = null; ui.dicho = `«${d.nombre}» quedó en Mis rutinas.`; guarda(); },
    agregar() { ui.agrega = true; ui.pant = 'biblioteca'; }, listoB() { ui.pant = 'editor'; }, info(v) { ui.info = v; }, cierraInfo() { ui.info = null; },
    mete(v) { if (E.borrador.items.length >= 30) { ui.dicho = 'El máximo son 30 ejercicios por rutina.'; return; } const e = R.POR[v], i = { id: v, series: e.series }; if (E.pesos[v]) i.kg = E.pesos[v].kg; E.borrador.items.push(i); ui.info = null; guarda(); },
    gusto(v) { veta(v, !E.memoria.vetados.includes(v)); guarda(); }, quitaI(_, b) { E.borrador.items.splice(+b.dataset.k, 1); guarda(); },
    mueve(v, b) { const k = +b.dataset.k, i = E.borrador.items, j = k + +v; if (j < 0 || j >= i.length) return; [i[k], i[j]] = [i[j], i[k]]; guarda(); },
    ed(v, b) { const c = b.dataset.c, k = +b.dataset.k, i = E.borrador.items[k], e = R.POR[i.id], a = c === 'series' ? i.series : c === 'kg' ? i.kg || 0 : c === 'descanso' ? R.descanso(i) : R.cuanto(i), p = c === 'kg' && !e.equipo.includes('mancuernas') ? 2.5 : TOPE[c][2]; pone(k, c, a + v * p); },
    cambiar(v) { const it = E.rutina[ui.sel], e = R.POR[it.id], b = R.familia(e.familia)[e.nivel - 1 + +v]; if (!b) return; ponNivel(e.familia, b.nivel); const j = E.rutina.findIndex(x => x.id === b.id); if (j >= 0) ui.sel = j; else E.rutina[ui.sel] = { id: b.id, series: it.series }; guarda(); },
    kg(v, b) { const id = b.dataset.id; ui.kg[id] = Math.max(0, Math.min(500, Math.round((kgDe(id) + +v) * 2) / 2)); },
    fam(v) { ui.fam = v; ui.niv = 0; }, niv(v) { ui.niv = +v || 0; }, entrenarNivel(v) { if (!confirma('entrenarNivel', v)) return; ponNivel(ui.fam, +v); if (!E.sesion) nueva(); guarda(); },
    cuenta() { E.sesion.fase = 'tiempo'; E.sesion.fin = Date.now() + R.cuanto(E.sesion.items[E.sesion.i]) * 1000; guarda(); }, lista() { serie(true); }, incompleta() { serie(false); },
    mas15() { E.sesion.fin = Math.max(Date.now(), E.sesion.fin) + 15000; guarda(); }, seguir() { E.sesion.fase = 'serie'; guarda(); },
    crear() { ui.fin.habito = { estado: 'espera' }; puente.postMessage({ tipo: 'crear', dia: ui.fin.dia, id: ui.fin.id }); }, nocrear() { ui.fin.habito = { estado: 'no' }; },
    avisar() { const a = E.avisos.find(x => x.id === ui.fin.id); if (a) { a.abierto = true; guarda(); } }
  };
  /* Confirmación con segundo toque, sin ventanas del sistema. */
  let seguro = null; function confirma(k, v) { v = v || ''; if (seguro && seguro.k === k && seguro.v === v && Date.now() - seguro.t < 5000) { seguro = null; return true; } seguro = { k, v, t: Date.now() }; setTimeout(() => { if (seguro && Date.now() - seguro.t >= 5000) { seguro = null; pinta(); } }, 5050); return false; }

  const RUEDAS = ['.tarjetas', '.nivs', '.det', '.cuerpo', '.lista', '.res', '.hoja', '.datos', '.nivel', '.taller', '.op'];
  function pinta() {
    const f = document.activeElement, foco = f && f.id && 'selectionStart' in f ? [f.id, f.selectionStart, f.selectionEnd] : null, top = RUEDAS.map(q => { const n = app.querySelector(q); return [q, n ? n.scrollTop : 0]; }), antes = app.dataset.p;
    if (ui.pant === 'entrenando' && !E.sesion) ui.pant = 'rutina'; if (ui.pant === 'editor' && !E.borrador) ui.pant = 'mias'; if (ui.pant === 'biblioteca' && ui.agrega && !E.borrador) ui.agrega = false; if (ui.pant === 'biblioteca' && ui.agrega && ancho()) ui.pant = 'editor';
    app.innerHTML = { rutina: vRutina, entrenando: vEntrenando, niveles: vNiveles, fin: vFin, mias: vMias, editor: vEditor, biblioteca: vBiblioteca }[ui.pant]() + infoUI(); const p = ui.pant + (ui.pant === 'niveles' ? ui.niv : ''); app.dataset.p = p;
    if (antes === p) top.forEach(([q, y]) => { const n = app.querySelector(q); if (n) n.scrollTop = y; });
    if (foco && antes === p) { const t = document.getElementById(foco[0]); if (t) { t.focus({ preventScroll: true }); try { t.setSelectionRange(foco[1], foco[2]); } catch (_) { /* no es de texto */ } } }
    if (seguro && Date.now() - seguro.t < 5000) app.querySelectorAll(`[data-a="${seguro.k}"]`).forEach(n => { if ((n.dataset.v || '') === seguro.v) n.textContent = n.dataset.seguro || (seguro.k === 'nuevaR' ? '¿Descartar la otra? Toca otra vez' : 'Se pierde la anterior: toca otra vez'); });
    dibuja(performance.now());
  }
  const refresca = () => { const n = document.getElementById('res'); if (n) { n.innerHTML = resHTML(agregando()); n.scrollTop = 0; dibuja(performance.now()); } };
  app.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (!b || b.tagName === 'FORM' || b.disabled || (b.classList.contains('velo') && ev.target !== b)) return; prepara(); if (b.tagName !== 'A') ev.preventDefault(); const f = ACC[b.dataset.a]; if (f) { f(b.dataset.v, b); pinta(); } });
  app.addEventListener('submit', ev => { ev.preventDefault(); clearTimeout(espera); if (ev.target.dataset.a === 'guardarF') { const n = document.getElementById('nombreR').value.trim() || cabeza(); E.mias.push({ id: nuevoId(), nombre: libre(n.slice(0, 60)), items: copiaDe(E.rutina), creada: hoy() }); ui.guardar = null; ui.dicho = `«${E.mias[E.mias.length - 1].nombre}» quedó en Mis rutinas.`; guarda(); pinta(); return; } armaTexto(); const t = document.getElementById('texto'); if (t && !MAC) t.blur(); pinta(); });
  app.addEventListener('input', ev => { const t = ev.target; if (t.id === 'texto') { ui.texto = t.value; enVivo(); } if (t.id === 'nombreR') ui.guardar = t.value; if (t.id === 'nomB') { E.borrador.nombre = t.value; guarda(); } if (t.id === 'busca') { ui.bib.q = t.value; refresca(); } if (t.id === 'pega') { leeTraida(t.value); if (ui.traer.r) pinta(); }
    if (t.dataset.ed) { const v = parseFloat(t.value.replace(',', '.')); if (Number.isFinite(v)) pone(+t.dataset.k, t.dataset.ed, v); } if (t.dataset.kg) { const v = parseFloat(t.value.replace(',', '.')); ui.kg[t.dataset.kg] = v > 0 && v <= 500 ? v : 0; } });

  app.addEventListener('change', ev => { const t = ev.target; if (t.dataset.f) { ui.bib[t.dataset.f] = t.dataset.f === 'nivel' ? +t.value : t.value; refresca(); } else if (t.dataset.ed || t.id === 'pega') setTimeout(pinta, 0); });

  /* ---------- Reloj, sonido y pantalla encendida ---------- */
  let audio = null; const prepara = () => { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); } catch (_) { audio = null; } };
  function suena(n) { if (!audio) return; try { for (let k = 0; k < n; k++) { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + k * .22; o.frequency.value = k === n - 1 ? 880 : 660; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.25, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .18); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .2); } } catch (_) { /* sin sonido */ } }
  let candado = null; async function despierta() { try { if (navigator.wakeLock && !candado) { candado = await navigator.wakeLock.request('screen'); candado.addEventListener('release', () => { candado = null; }); } } catch (_) { candado = null; } }
  const duerme = () => { if (candado) { candado.release(); candado = null; } };
  setInterval(() => {
    const s = E.sesion; if (!s || ui.pant !== 'entrenando' || s.fase === 'serie') return; const q = s.fin - Date.now(), r = document.getElementById('reloj');
    if (q > 0) { const t = reloj(q); if (r && r.textContent !== t) r.textContent = t; return; }
    suena(2); if (s.fase === 'tiempo') serie(true); else { s.fase = 'serie'; guarda(); } pinta(); if (!E.sesion) duerme();
  }, 200);
  function dibuja(ms) { app.querySelectorAll('canvas').forEach(c => { const m = c.dataset.modo, id = c.dataset.fig; if (m === 'mov') { const f = F.fase(id, ms); F.pinta(c, id, f.t, f.a); } else F.pinta(c, id, m === 'fin' ? 1 : 0); }); }
  let ult = 0; const cuadro = ms => { if (ms - ult > 30) { ult = ms; const v = innerHeight; app.querySelectorAll('canvas[data-modo=mov]').forEach(c => { const r = c.getBoundingClientRect(); if (r.width && r.bottom > 0 && r.top < v) { const f = F.fase(c.dataset.fig, ms); F.pinta(c, c.dataset.fig, f.t, f.a); } }); } requestAnimationFrame(cuadro); };
  let cambioT = 0; addEventListener('resize', () => { clearTimeout(cambioT); cambioT = setTimeout(pinta, 80); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (ui.pant === 'entrenando') despierta(); if (!E.sesion && ui.pant === 'rutina' && E.dia !== hoy()) { anota(); nueva(); guarda(); pinta(); } } });

  window.Entrenamiento84 = {
    habito(r) { if (ui.fin && (!r.id || r.id === ui.fin.id)) { ui.fin.habito = r; if (ui.pant === 'fin') pinta(); } },
    guardado(r) { const m = r.ok ? '' : 'No se guardó: ' + r.detalle; if (m !== ui.error) { ui.error = m; if (ui.pant === 'rutina') pinta(); } },
    visible() { if (!E.sesion && ui.pant === 'rutina' && E.dia !== hoy()) { anota(); nueva(); guarda(); } pinta(); },
    copiado(r) { ui.dicho = r.ok ? 'Copiada. En el iPhone o iPad abre Entrenamiento desde su ícono › Mis rutinas › Traer rutina › Pegar. Si no aparece, mándatela por Notas o Mensajes.' : 'No se pudo copiar.'; if (ui.pant === 'mias') pinta(); },
    prueba: () => ({ E, ui })
  };
  if (!MAC && 'serviceWorker' in navigator && location.protocol.startsWith('http')) { // se actualiza sola: baja lo nuevo y se recarga cuando no interrumpe
    const habia = !!navigator.serviceWorker.controller; let toca = false; const recarga = () => { if (toca && !E.sesion && ['rutina', 'mias', 'niveles', 'fin'].includes(ui.pant) && !ui.texto && ui.guardar === null && ui.traer === null) { toca = false; location.reload(); } };
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia) { toca = true; recarga(); } }); setInterval(recarga, 3000);
    navigator.serviceWorker.register('sw.js').then(g => { document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') g.update().catch(() => {}); }); }).catch(() => {});
  }
  if (!MAC && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  pinta(); requestAnimationFrame(cuadro);
})();
