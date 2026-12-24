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
    n.pesos = {}; for (const k in o(e.pesos, {})) { const p = e.pesos[k]; if (R.POR[k] && p && p.kg > 0 && p.kg <= 200) n.pesos[k] = { kg: +p.kg, dia: String(p.dia || hoy()) }; }
    const p = o(e.pide, {}); n.pide = { zonas: (Array.isArray(p.zonas) ? p.zonas : []).filter(z => R.ZONAS.includes(z)), sin: (Array.isArray(p.sin) ? p.sin : []).filter(z => R.ZONAS.includes(z)), minutos: Math.max(0, Math.min(120, +p.minutos || 0)), cuantos: Math.max(0, Math.min(12, +p.cuantos || 0)), equipo: (Array.isArray(p.equipo) ? p.equipo : ['barra', 'mancuernas']).filter(q => q === 'barra' || q === 'mancuernas') };
    if (!n.pide.zonas.length) n.pide.zonas = ['Cuerpo completo']; if (!e.pide) { n.pide.minutos = 35; n.pide.cuantos = 6; }
    const items = a => (Array.isArray(a) ? a : []).filter(i => i && R.POR[i.id]).map(i => ({ id: i.id, series: Math.max(1, Math.min(6, +i.series || 3)) }));
    n.rutina = items(e.rutina); n.dia = String(e.dia || ''); n.historial = Array.isArray(e.historial) ? e.historial : []; n.avisos = Array.isArray(e.avisos) ? e.avisos : [];
    const s = o(e.sesion, null); n.sesion = null;
    if (s) { const it = items(s.items); if (it.length && s.i >= 0 && s.i < it.length) n.sesion = { ...s, items: it, s: Math.max(0, Math.min(it[s.i].series - 1, +s.s || 0)), hechas: it.map((_, k) => ({ listas: +((s.hechas || [])[k] || {}).listas || 0, intentadas: +((s.hechas || [])[k] || {}).intentadas || 0 })), fase: ['serie', 'descanso', 'tiempo'].includes(s.fase) ? s.fase : 'serie' }; }
    return n;
  }
  let local = null; if (!puente) { try { local = JSON.parse(localStorage.getItem(CLAVE + (MAC ? '-mac' : ''))); } catch (_) { local = null; } }
  let E = sano(puente ? window.ESTADO84 : local);
  const ui = { pant: 'rutina', sel: 0, det: false, opciones: false, texto: '', dice: '', no: false, aviso: '', fam: 'Empuje', niv: 0, kg: {}, fin: null, error: puente && window.ERROR84 || '' };
  function guarda() {
    if (puente) { puente.postMessage({ tipo: 'guardar', estado: JSON.stringify(E) }); return; }
    try { localStorage.setItem(CLAVE + (MAC ? '-mac' : ''), JSON.stringify(E)); ui.error = ''; } catch (_) { ui.error = 'No se pudo guardar en este aparato.'; }
  }
  const nueva = () => { const a = R.armar(E.pide, E.niveles); E.rutina = a.items; E.dia = hoy(); ui.aviso = a.aviso; ui.sel = 0; };
  if (!E.sesion && (E.dia !== hoy() || !E.rutina.length)) { nueva(); }

  /* ---------- Piezas ---------- */
  const fig = (id, modo, clase) => `<div class="${clase || 'fig'}"><canvas data-fig="${id}" data-modo="${modo || 'mov'}" role="img" aria-label="${X(R.POR[id].nombre)}${modo === 'ini' ? ', inicio' : modo === 'fin' ? ', final' : ', en movimiento'}"></canvas></div>`;
  const pares = id => `<div class="pares"><div class="par">${fig(id, 'ini')}Inicio</div><div class="par">${fig(id, 'fin')}Final</div></div>`;
  const sub = e => e.familia === 'Pesas' ? 'Pesas · ' + e.zonas[0] : e.familia + ' · Nivel ' + e.nivel;
  const nEq = q => q.length ? R.lista(q).replace(/^./, c => c.toUpperCase()) : 'Sin equipo';
  const zonaTxt = p => p.zonas.join(' y ') + (p.sin.length ? ' sin ' + R.lista(p.sin) : '');
  const chip = (acc, v, on, txt) => `<button class="chip" data-a="${acc}" data-v="${X(v)}" aria-pressed="${on}">${X(txt || v)}</button>`;
  const kgDe = id => ui.kg[id] !== undefined ? ui.kg[id] : E.pesos[id] ? E.pesos[id].kg : 0;
  function pesoUI(e) {
    if (e.familia !== 'Pesas') return '';
    const u = E.pesos[e.id], k = kgDe(e.id);
    return `<div><b class="t">Peso por mancuerna</b><div class="peso" style="margin-top:6px"><button class="b" data-a="kg" data-v="-1" data-id="${e.id}" aria-label="Un kilo menos">−</button><input inputmode="decimal" data-kg="${e.id}" value="${k || ''}" placeholder="0" aria-label="Kilos"><button class="b" data-a="kg" data-v="1" data-id="${e.id}" aria-label="Un kilo más">+</button><span>kg</span></div><div class="sub">${u ? 'Último: ' + u.kg + ' kg · ' + corta(u.dia) : 'Todavía sin peso registrado'}</div></div>`;
  }

  /* ---------- Rutina de hoy ---------- */
  function vRutina() {
    const p = E.pide, it = E.rutina, tipos = new Set(it.map(i => R.POR[i.id].familia === 'Pesas')), ser = [...new Set(it.map(i => i.series))];
    const tipo = tipos.size === 2 ? 'Calistenia y pesas' : tipos.has(true) ? 'Pesas' : 'Calistenia';
    const info = it.length ? `${tipo} · ${it.length} ${it.length === 1 ? 'ejercicio' : 'ejercicios'} · ${ser.length === 1 ? ser[0] + (ser[0] === 1 ? ' serie' : ' series') + (it.length > 1 ? ' cada uno' : '') : 'de ' + Math.min(...ser) + ' a ' + Math.max(...ser) + ' series'} · unos ${R.minutos(it)} min` : 'Sin ejercicios';
    const s = E.sesion, e = it[ui.sel] && R.POR[it[ui.sel].id];
    return `<section class="pant">
      <header class="cab"><div><h1>Rutina de hoy · ${X(zonaTxt(p))}</h1><p class="sub">${info}</p></div><button class="b" data-a="niveles">Mis niveles</button><button class="b p" data-a="empezar" ${it.length ? '' : 'disabled'}>Empezar</button></header>
      ${ui.error ? `<div class="nota"><span class="dice no">${X(ui.error)}</span></div>` : ''}
      ${s ? `<div class="nota"><span><b>Tienes una rutina a la mitad.</b> ${X(R.POR[s.items[s.i].id].nombre)} · ejercicio ${s.i + 1} de ${s.items.length}</span><button class="b p" data-a="continuar">Continuar</button><button class="b" data-a="descartar">Descartar</button></div>` : ''}
      <form class="armar" data-a="armar"><div class="fila"><input id="texto" value="${X(ui.texto)}" placeholder="Escribe o dicta: «3 ejercicios de espalda o brazo en 15 minutos»" aria-label="Qué quieres entrenar" autocomplete="off" enterkeyhint="go"><button class="b" type="submit">Armar</button><button class="b" type="button" data-a="opciones" aria-expanded="${ui.opciones}">Opciones ${ui.opciones ? '▴' : '▾'}</button></div>
      <p class="dice ${ui.no ? 'no' : ''}" id="dice">${X(ui.dice || zonaTxt(p) + ' · ' + (p.minutos ? p.minutos + ' min' : 'sin límite de tiempo') + ' · ' + nEq(p.equipo))}${ui.aviso ? ' <b>' + X(ui.aviso) + '</b>' : ''}</p>
      ${ui.opciones ? `<div class="op"><b>Zona</b><div class="chips">${R.ZONAS.map(z => chip('zona', z, p.zonas.includes(z))).join('')}</div>
        <b>Minutos</b><div class="chips">${[10, 15, 20, 30, 35, 45, 60].map(m => chip('min', m, p.minutos === m)).join('')}</div>
        <b>Ejercicios</b><div class="chips">${chip('cuantos', 0, !p.cuantos, 'Los que quepan')}${[3, 4, 5, 6, 8].map(m => chip('cuantos', m, p.cuantos === m)).join('')}</div>
        <b>Equipo que tengo</b><div class="chips">${chip('equipo', '', !p.equipo.length, 'Sin equipo')}${chip('equipo', 'barra', p.equipo.includes('barra'), 'Barra')}${chip('equipo', 'mancuernas', p.equipo.includes('mancuernas'), 'Mancuernas')}</div></div>` : ''}</form>
      <div class="cuerpo"><div class="tarjetas">${it.map((i, k) => { const x = R.POR[i.id]; return `<button class="tar ${k === ui.sel ? 'sel' : ''}" data-a="ver" data-v="${k}">${fig(i.id)}<span class="pie"><span><span class="nom">${x.nombre}</span><span class="fam">${sub(x)}</span></span><span class="meta">${R.meta(x, i.series)}</span></span></button>`; }).join('')}</div>
      ${e ? detalle(e, it[ui.sel]) : ''}</div>
      <button class="b p abajo" data-a="empezar" ${it.length ? '' : 'disabled'}>Empezar</button></section>`;
  }
  function detalle(e, item) {
    let cambio = '';
    if (e.familia !== 'Pesas') { const f = R.familia(e.familia), a = f[e.nivel - 2], b = f[e.nivel]; cambio = `<div class="cambio"><b class="t">Cambiar de nivel</b><button data-a="cambiar" data-v="-1" ${a ? '' : 'disabled'}>Más fácil <b>${a ? a.nombre : 'Es el primero'}</b></button><button data-a="cambiar" data-v="1" ${b ? '' : 'disabled'}>Más difícil <b>${b ? b.nombre : 'Es el último'}</b></button></div>`; }
    return `<aside class="det ${ui.det ? 'abierto' : ''}" aria-label="Detalle del ejercicio"><button class="b cerrar" data-a="cerrar">Cerrar</button><div><h2>${e.nombre}</h2><p class="sub">${sub(e)} · ${R.meta(e, item.series)}</p></div>${fig(e.id, 'mov', 'grande')}${pares(e.id)}<div><b class="t">Cómo se hace</b><ol>${e.pasos.map(x => `<li>${x}</li>`).join('')}</ol></div>${pesoUI(e)}${cambio}</aside>`;
  }

  /* ---------- Entrenando ---------- */
  const reloj = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function vEntrenando() {
    const s = E.sesion, it = s.items[s.i], e = R.POR[it.id], des = s.fase === 'descanso';
    const tramos = s.items.map((x, k) => `<i style="--v:${k < s.i ? 100 : k === s.i ? Math.round(s.s / x.series * 100) : 0}%"></i>`).join('');
    const que = e.seg ? e.seg + ' segundos' : e.reps + ' veces';
    const lado = des
      ? `<h1>Descanso</h1><p class="sub">Sigue: ${X(e.nombre)} · serie ${s.s + 1} de ${it.series}</p><div class="enorme" id="reloj" role="timer">${reloj(s.fin - Date.now())}</div><p>${e.seg ? e.seg + ' segundos' : e.reps + ' veces' + (e.lado ? ' por lado' : '')}${e.familia === 'Pesas' && kgDe(e.id) ? ' · ' + kgDe(e.id) + ' kg' : ''}</p><div class="acc"><div class="dos"><button class="b" data-a="mas15">+ 15 s</button><button class="b p" data-a="seguir">Seguir ya</button></div></div>`
      : `<h1>${e.nombre}</h1><p class="sub">Serie ${s.s + 1} de ${it.series}</p><div class="enorme" ${s.fase === 'tiempo' ? 'id="reloj" role="timer"' : ''}>${s.fase === 'tiempo' ? reloj(s.fin - Date.now()) : que}</div>${e.lado ? '<p><b>Por lado:</b> primero uno y luego el otro.</p>' : ''}<p>${e.clave}</p>${pesoUI(e)}<div class="acc">${e.seg && s.fase === 'serie' ? `<button class="b p" data-a="cuenta">Empezar ${e.seg} s</button>` : '<button class="b p" data-a="lista">Serie lista</button>'}<button class="liga" data-a="incompleta">No la completé</button></div>`;
    return `<section class="pant"><header class="barra"><button class="b" data-a="salir">Salir</button><div class="tramos" aria-hidden="true">${tramos}</div><span class="cuenta">${MAC || innerWidth >= 700 ? 'Ejercicio ' : ''}${s.i + 1} de ${s.items.length}</span></header><div class="ent"><div class="escena">${fig(e.id)}</div><div class="lado">${pares(e.id)}${lado}</div></div></section>`;
  }
  function empezar() { E.sesion = { id: nuevoId(), items: E.rutina.map(i => ({ ...i })), i: 0, s: 0, fase: 'serie', fin: 0, inicio: Date.now(), hechas: E.rutina.map(() => ({ listas: 0, intentadas: 0 })) }; ui.pant = 'entrenando'; }
  function serie(bien) {
    const s = E.sesion; if (!s || s.fase === 'descanso') return; const it = s.items[s.i], e = R.POR[it.id], h = s.hechas[s.i];
    h.intentadas++; if (bien) h.listas++;
    if (e.familia === 'Pesas' && kgDe(e.id) > 0) E.pesos[e.id] = { kg: kgDe(e.id), dia: hoy() };
    if (s.s + 1 < it.series) s.s++; else if (s.i + 1 < s.items.length) { s.i++; s.s = 0; } else return terminar();
    s.fase = 'descanso'; s.fin = Date.now() + R.DESCANSO * 1000; guarda();
  }
  function terminar() {
    const s = E.sesion, hechos = s.items.map((x, k) => ({ id: x.id, series: x.series, listas: s.hechas[k].listas, intentadas: s.hechas[k].intentadas, kg: E.pesos[x.id] && R.POR[x.id].familia === 'Pesas' ? E.pesos[x.id].kg : undefined }));
    const p = R.progresar(E.niveles, E.rachas, hechos), min = Math.max(1, Math.round((Date.now() - s.inicio) / 60000)), listas = hechos.reduce((a, x) => a + x.listas, 0), total = hechos.reduce((a, x) => a + x.series, 0);
    E.niveles = p.niveles; E.rachas = p.rachas; E.historial.push({ id: s.id, dia: hoy(), min, listas, total, hechos }); if (E.historial.length > 1000) E.historial = E.historial.slice(-1000); E.sesion = null;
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

  /* ---------- Mis niveles ---------- */
  function vNiveles() {
    const f = ui.fam, l = R.familia(f), n = E.niveles[f], sig = l[n], v = ui.niv && ui.niv !== n ? l[ui.niv - 1] : null;
    return `<section class="pant"><header class="cab"><div><h1>Mis niveles</h1><p class="sub">Cada movimiento va de lo más fácil a lo más difícil.</p></div><button class="b" data-a="rutina">${MAC || innerWidth >= 700 ? 'Volver a la rutina' : 'Rutina'}</button></header>
      <div class="fams">${R.FAMILIAS.map(x => { const t = R.familia(x).length; return `<button class="fa ${x === f ? 'sel' : ''}" data-a="fam" data-v="${x}" aria-pressed="${x === f}"><span>${x}<em>${E.niveles[x]} de ${t}</em></span><div class="tramos">${Array.from({ length: t }, (_, k) => `<i style="--v:${k < E.niveles[x] ? 100 : 0}%"></i>`).join('')}</div></button>`; }).join('')}</div>
      <div class="nivs">${l.map(e => { const et = e.nivel < n ? ['v', 'Logrado'] : e.nivel === n ? ['a', 'Vas aquí'] : e.nivel === n + 1 ? ['', 'Sigue'] : ['', 'Después']; return `<button class="tar ${e.nivel === (ui.niv || n) ? 'sel' : ''}" data-a="niv" data-v="${e.nivel}"><span class="arr"><span>Nivel ${e.nivel}</span><span class="et ${et[0]}">${et[1]}</span></span>${fig(e.id)}<span class="nom" data-n="Nivel ${e.nivel}">${e.nombre}</span></button>`; }).join('')}</div>
      <div class="nota">${v ? `<span><b>${v.nombre}</b> · nivel ${v.nivel} · ${R.meta(v)}</span><button class="b p" data-a="usar">Usar este nivel</button>` : sig ? `<span><b>Para subir a ${sig.nombre}:</b> completa todas tus series dos entrenamientos seguidos.</span><b>Llevas ${Math.min(1, E.rachas[f])} de 2</b>` : '<span><b>Estás en el último nivel.</b> Sigue completando tus series.</span>'}</div></section>`;
  }

  /* ---------- Acciones ---------- */
  function ponNivel(f, n) { E.niveles[f] = n; E.rachas[f] = 0; }
  function armaTexto() {
    const t = document.getElementById('texto'); ui.texto = t ? t.value : ui.texto; const q = R.entender(ui.texto);
    if (!q.claro) { ui.no = true; ui.aviso = ''; ui.dice = ui.texto.trim() ? 'No entendí. Elige abajo la zona, los minutos y el equipo.' : 'Escribe qué quieres entrenar o elige abajo.'; ui.opciones = true; return; }
    const eq = R.equipoFinal(q.equipo, E.pide.equipo), tiene = E.pide.equipo; // el equipo marcado no cambia
    const zonas = q.zonas.length ? q.zonas : q.sin.length ? ['Cuerpo completo'] : ['Cuerpo completo'], a = R.armar({ zonas, sin: q.sin, minutos: q.minutos, cuantos: q.cuantos, equipo: eq.equipo }, E.niveles);
    ui.no = !a.items.length; ui.dice = 'Entendí: ' + [q.cuantos ? q.cuantos + (q.cuantos === 1 ? ' ejercicio' : ' ejercicios') : '', zonas.join(' o ') + (q.sin.length ? ' sin ' + R.lista(q.sin) : ''), q.minutos ? q.minutos + ' min' : '', nEq(eq.equipo)].filter(Boolean).join(' · ') + '.';
    ui.aviso = (eq.falta.length ? 'No tienes marcado: ' + R.lista(eq.falta) + '. ' : '') + a.aviso; ui.opciones = !a.items.length || eq.falta.length > 0;
    E.pide = { ...E.pide, zonas, sin: q.sin, minutos: q.minutos, cuantos: q.cuantos, equipo: tiene }; if (a.items.length) { E.rutina = a.items; E.dia = hoy(); ui.sel = 0; }
    guarda();
  }
  const opcion = f => { f(E.pide); E.pide.sin = []; ui.dice = ''; ui.no = false; nueva(); guarda(); };
  const ACC = {
    niveles() { ui.pant = 'niveles'; ui.niv = 0; }, rutina() { ui.pant = 'rutina'; ui.det = false; if (!E.sesion && E.dia !== hoy()) { nueva(); guarda(); } },
    empezar() { if (!E.rutina.length) return; if (E.sesion && !confirma('empezar')) return; empezar(); guarda(); despierta(); },
    continuar() { ui.pant = 'entrenando'; if (E.sesion.fase === 'descanso' && E.sesion.fin < Date.now()) E.sesion.fase = 'serie'; despierta(); }, descartar() { if (!confirma('descartar')) return; E.sesion = null; guarda(); },
    salir() { if (E.sesion.fase === 'tiempo') E.sesion.fase = 'serie'; ui.pant = 'rutina'; guarda(); duerme(); },
    opciones() { ui.opciones = !ui.opciones; }, ver(v) { ui.sel = +v; ui.det = true; }, cerrar() { ui.det = false; },
    zona(v) { opcion(p => { if (v === 'Cuerpo completo') p.zonas = [v]; else { p.zonas = p.zonas.filter(z => z !== 'Cuerpo completo'); p.zonas = p.zonas.includes(v) ? p.zonas.filter(z => z !== v) : [...p.zonas, v]; if (!p.zonas.length) p.zonas = ['Cuerpo completo']; } }); },
    min(v) { opcion(p => { p.minutos = p.minutos === +v ? 0 : +v; }); }, cuantos(v) { opcion(p => { p.cuantos = +v; }); },
    equipo(v) { opcion(p => { p.equipo = !v ? [] : p.equipo.includes(v) ? p.equipo.filter(x => x !== v) : ['barra', 'mancuernas'].filter(x => x === v || p.equipo.includes(x)); }); },
    cambiar(v) { const it = E.rutina[ui.sel], e = R.POR[it.id], b = R.familia(e.familia)[e.nivel - 1 + +v]; if (!b) return; ponNivel(e.familia, b.nivel); const j = E.rutina.findIndex(x => x.id === b.id); if (j >= 0) ui.sel = j; else E.rutina[ui.sel] = { id: b.id, series: it.series }; guarda(); },
    kg(v, b) { const id = b.dataset.id; ui.kg[id] = Math.max(0, Math.min(200, Math.round((kgDe(id) + +v) * 2) / 2)); },
    fam(v) { ui.fam = v; ui.niv = 0; }, niv(v) { ui.niv = +v; }, usar() { ponNivel(ui.fam, ui.niv); ui.niv = 0; if (!E.sesion) nueva(); guarda(); },
    cuenta() { E.sesion.fase = 'tiempo'; E.sesion.fin = Date.now() + R.POR[E.sesion.items[E.sesion.i].id].seg * 1000; guarda(); }, lista() { serie(true); }, incompleta() { serie(false); },
    mas15() { E.sesion.fin = Math.max(Date.now(), E.sesion.fin) + 15000; guarda(); }, seguir() { E.sesion.fase = 'serie'; guarda(); },
    crear() { ui.fin.habito = { estado: 'espera' }; puente.postMessage({ tipo: 'crear', dia: ui.fin.dia, id: ui.fin.id }); }, nocrear() { ui.fin.habito = { estado: 'no' }; },
    avisar() { const a = E.avisos.find(x => x.id === ui.fin.id); if (a) { a.abierto = true; guarda(); } }
  };
  /* Confirmación con segundo toque, sin ventanas del sistema. */
  let seguro = null; function confirma(k) { if (seguro && seguro.k === k && Date.now() - seguro.t < 5000) { seguro = null; return true; } seguro = { k, t: Date.now() }; return false; }

  function pinta() {
    const foco = document.activeElement && document.activeElement.id, dets = app.querySelector('.det'), top = ['.tarjetas', '.nivs', '.det', '.cuerpo'].map(q => { const n = app.querySelector(q); return [q, n ? n.scrollTop : 0]; }), antes = app.dataset.p;
    if (ui.pant === 'entrenando' && !E.sesion) ui.pant = 'rutina';
    app.innerHTML = { rutina: vRutina, entrenando: vEntrenando, niveles: vNiveles, fin: vFin }[ui.pant](); app.dataset.p = ui.pant;
    if (antes === ui.pant) top.forEach(([q, y]) => { const n = app.querySelector(q); if (n) n.scrollTop = y; });
    if (foco === 'texto') { const t = document.getElementById('texto'); if (t) { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } }
    if (seguro) { const b = app.querySelector(`[data-a="${seguro.k}"]:not(.abajo)`), c = app.querySelector(`.abajo[data-a="${seguro.k}"]`); [b, c].forEach(n => { if (n && Date.now() - seguro.t < 5000) n.textContent = seguro.k === 'descartar' ? '¿Descartar? Toca otra vez' : 'Se pierde la anterior: toca otra vez'; }); }
    dibuja(performance.now());
  }
  app.addEventListener('click', ev => { const b = ev.target.closest('[data-a]'); if (!b || b.tagName === 'FORM' || b.disabled) return; prepara(); if (b.tagName !== 'A') ev.preventDefault(); const f = ACC[b.dataset.a]; if (f) { f(b.dataset.v, b); pinta(); } });
  app.addEventListener('submit', ev => { ev.preventDefault(); armaTexto(); const t = document.getElementById('texto'); if (t && !MAC) t.blur(); pinta(); });
  app.addEventListener('input', ev => { const t = ev.target; if (t.id === 'texto') ui.texto = t.value; if (t.dataset.kg) { const v = parseFloat(t.value.replace(',', '.')); ui.kg[t.dataset.kg] = v > 0 && v <= 200 ? v : 0; } });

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
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { if (ui.pant === 'entrenando') despierta(); if (!E.sesion && ui.pant === 'rutina' && E.dia !== hoy()) { nueva(); guarda(); pinta(); } } });

  window.Entrenamiento84 = {
    habito(r) { if (ui.fin && (!r.id || r.id === ui.fin.id)) { ui.fin.habito = r; if (ui.pant === 'fin') pinta(); } },
    guardado(r) { const m = r.ok ? '' : 'No se guardó: ' + r.detalle; if (m !== ui.error) { ui.error = m; if (ui.pant === 'rutina') pinta(); } },
    visible() { if (!E.sesion && ui.pant === 'rutina' && E.dia !== hoy()) { nueva(); guarda(); } pinta(); },
    prueba: () => ({ E, ui })
  };
  if (!MAC && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (!MAC && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  pinta(); requestAnimationFrame(cuadro);
})();
