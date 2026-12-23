/* Sección de ministerios. Datos: data/ministerios.json (scripts/ministerios_build.py) */
window.Ministerios = (() => {
  let D = null, pend = null;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const slug = s => String(s ?? '').replace(/[^a-z0-9-]/g, '');
  const MES = 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre'.split(' ');
  const fecha = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? `${+m[3]} de ${MES[m[2] - 1]} de ${m[1]}` : esc(s) };
  const link = (u, t, ext) => /^https?:\/\//i.test(u || '') ? `<a href="${esc(u)}"${ext ? ' rel="noopener"' : ''}>${esc(t)}</a>` : esc(t);
  const plano = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const raiz = w => w.length > 5 ? w.replace(/(es|s)$/, '') : w.length > 3 ? w.replace(/s$/, '') : w;
  const VACIAS = new Set('de del la las el los un una y o a en que quien se encarga lleva para por con mi me es al cual ministerio ministro ministra sobre como cosa cosas tema temas dirige gestiona hace'.split(' '));
  const palabras = s => plano(s).split(/[^a-z0-9]+/).filter(w => w.length > 1 && !VACIAS.has(w)).map(raiz);

  function load() {
    if (D) return Promise.resolve(D);
    return pend || (pend = fetch('data/ministerios.json').then(r => { if (!r.ok) throw new Error('ministerios.json: ' + r.status); return r.json() })
      .then(d => {
        d.ministerios.forEach(m => {
          m._alto = palabras([m.nombre, m.corto, m.palabras, m.titular].join(' '));
          m._bajo = palabras([m.que_hace, (m.ejemplos || []).join(' '), (m.organismos || []).map(o => o.nombre + ' ' + o.que_es).join(' ')].join(' '));
        });
        d._orden = d.ministerios.slice().sort((a, b) => a.corto.localeCompare(b.corto, 'es'));
        return D = d;
      }).catch(e => { pend = null; throw e }));
  }

  function buscar(q) {
    const ws = palabras(q);
    if (!ws.length) return D._orden;
    const pega = (lista, w) => lista.includes(w) ? 2 : w.length > 2 && lista.some(x => x.startsWith(w)) ? 1 : 0;
    const r = D._orden.map(m => {
      let total = 0, n = 0;
      ws.forEach(w => { const p = pega(m._alto, w) * 3 + pega(m._bajo, w); if (p) n++; total += p });
      return { m, n, total };
    }).filter(x => x.n);
    const max = Math.max(0, ...r.map(x => x.n));
    return r.filter(x => x.n === max).sort((a, b) => b.total - a.total).map(x => x.m);
  }

  const titular = m => m.titular ? `${esc(m.titular)}${m.partido ? ` · ${esc(m.partido)}` : ''}` : 'Cargo vacante';
  const fila = m => `<li class="mn-fila"><h4><a href="#ministerio-${slug(m.id)}">${esc(m.corto)}</a></h4><p>${esc(m.que_hace)}</p><p class="mn-meta">${titular(m)}</p></li>`;
  const fallo = el => { el.innerHTML = '<p>No se han podido cargar los datos de los ministerios. Vuelve a intentarlo dentro de un momento.</p>' };
  const conDatos = (el, f) => { if (D) { f(); return Promise.resolve() } el.innerHTML = '<p>Cargando…</p>'; return load().then(f, () => fallo(el)) };
  const aviso = () => D.en_funciones ? `<p class="mn-aviso"><b>Ahora mismo.</b> ${esc(D.en_funciones.texto)}</p>` : '';

  function pintaHome(el) {
    const P = D.presidencia;
    el.innerHTML = `<h2>Los ministerios</h2>
    <p class="sub">El Gobierno de España se reparte el trabajo en ${D.ministerios.length} ministerios. Aquí puedes ver de qué se ocupa cada uno.</p>
    <div class="mn-claves">
      <div><h3>El Gobierno</h3><p>Dirige el país. Lo forman el presidente y sus ministros y ministras. Propone leyes y las pone en práctica.</p></div>
      <div><h3>Un ministerio</h3><p>Es una parte del Gobierno que se ocupa de un tema, como la sanidad o el trabajo. Lo dirige un ministro o una ministra.</p></div>
      <div><h3>El Congreso</h3><p>No es el Gobierno. Lo forman 350 diputados y diputadas elegidos en las urnas. Debate y vota las leyes, y controla al Gobierno.</p></div>
    </div>
    ${aviso()}
    <section><h3>¿Quién se encarga de…?</h3>
      <div class="mn-busca"><label for="mn-q">Escribe un tema: becas, pensiones, trenes, DNI…</label>
      <input id="mn-q" type="search" autocomplete="off" spellcheck="false"></div>
      <p class="note" id="mn-n" role="status">${D.ministerios.length} ministerios, por orden alfabético</p>
      <ul class="mn-indice" id="mn-lista">${D._orden.map(fila).join('')}</ul>
    </section>
    <section><h3>${esc(P.nombre)}</h3>
      <p>${esc(P.que_hace)}</p>
      <p class="mn-meta">${esc(P.titular)} · ${esc(P.partido)} · En el cargo en esta legislatura desde el ${fecha(P.desde)}${P.antes ? `. ${esc(P.antes)}` : ''}</p>
      <p class="note">${link(P.web, 'Web de La Moncloa', 1)}</p>
    </section>
    <p class="note">Datos revisados el ${fecha(D.actualizado)} con el BOE y La Moncloa. ${(D.en_funciones?.fuentes || []).map((u, i) => link(u, 'Decreto de cese ' + (i + 1), 1)).join(' · ')}</p>`;
    const q = el.querySelector && el.querySelector('#mn-q');
    if (!q || !q.addEventListener) return;
    const ul = el.querySelector('#mn-lista'), n = el.querySelector('#mn-n');
    q.addEventListener('input', () => {
      const r = buscar(q.value), todo = !palabras(q.value).length;
      ul.innerHTML = r.map(fila).join('');
      n.textContent = todo ? `${D.ministerios.length} ministerios, por orden alfabético` : r.length ? `${r.length} ${r.length === 1 ? 'resultado' : 'resultados'}. El más probable va primero` : 'No hay resultados. Prueba con otra palabra más sencilla.';
    });
  }

  function dinero(n) {
    const m = n / 1e6;
    return new Intl.NumberFormat('es-ES', { maximumFractionDigits: m < 1000 ? 1 : 0, useGrouping: 'always' }).format(m) + ' millones de euros';
  }
  function ley(k, id) {
    const e = D.evidencia_leyes[k]; if (!e) return '';
    const m = /^((?:Real Decreto-ley|Ley Orgánica|Ley) \d+\/\d{4}), de \d+ de [a-z]+(?: de \d{4})?,?\s*(.*)$/s.exec(e.titulo);
    let t = m ? m[2].replace(/^(por (el|la) que |de |del )/i, '') : e.titulo; t = t.charAt(0).toUpperCase() + t.slice(1);
    if (t.length > 190) t = t.slice(0, 190).replace(/\s+\S*$/, '') + '…';
    const otros = e.ministerios.length - 1;
    const papel = e.tipo === 'texto' ? 'La ley le encarga tareas' : otros ? `Propuesta junto con ${otros === 1 ? 'otro ministerio' : `otros ${otros} ministerios`}` : 'Propuesta por este ministerio';
    return `<li><a href="#ley-${slug(k)}">${esc(t)}</a><span class="mn-meta">${m ? esc(m[1]) + ' · ' : ''}Votación: ${fecha(e.fecha)} · ${papel} (${link(e.url, 'fuente', 1)})</span></li>`;
  }
  const dominio = u => { try { return new URL(u).hostname.replace(/^www\./, '') } catch (_) { return u } };
  const fuente = u => { const b = /id=(BOE-A-[\d-]+)/.exec(u); return b ? b[1] : dominio(u) + (/\.pdf$/i.test(u) ? ' (PDF)' : '') };

  function pintaFicha(el, id) {
    const m = D.ministerios.find(x => x.id === id);
    if (!m) { el.innerHTML = '<h2>No encontramos ese ministerio</h2><p><a href="#ministerios">Ver todos los ministerios</a></p>'; return }
    const L = m.leyes.map(k => ley(k)), b = m.presupuesto;
    el.innerHTML = `<p class="kick"><a href="#ministerios">Ministerios</a></p>
    <h2>${esc(m.corto)}</h2>
    <p class="mn-oficial">${esc(m.nombre)}</p>
    <p class="sub">${esc(m.que_hace)}</p>
    <div class="mn-cuerpo"><div>
      <section><h3>Se encarga, por ejemplo, de</h3><ul class="mn-lista">${m.ejemplos.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>
      ${m.no_hace ? `<section><h3>Ojo, no te confundas</h3><p>${esc(m.no_hace)}</p></section>` : ''}
      ${m.organismos.length ? `<section><h3>Quién trabaja con él</h3><dl class="mn-org">${m.organismos.map(o => `<div><dt>${esc(o.nombre)}</dt><dd>${esc(o.que_es.charAt(0).toUpperCase() + o.que_es.slice(1))}.</dd></div>`).join('')}</dl></section>` : ''}
    </div><div>
      <section><h3>Quién lo dirige</h3>${m.titular ? `<p class="mn-nombre">${esc(m.titular)}</p>
        <p class="mn-meta">${[m.vice, m.partido].filter(Boolean).map(esc).join(' · ')}</p>
        <p>En este cargo, en esta legislatura, desde el ${fecha(m.desde)}. ${esc(m.antes)}</p>${m.otros_cargos ? `<p>${esc(m.otros_cargos)}</p>` : ''}${m.partido_nota ? `<p class="note">${esc(m.partido_nota)}</p>` : ''}` : `<p>${esc(m.situacion || 'Cargo vacante.')}</p>`}
        ${aviso()}</section>
      <section><h3>Su presupuesto</h3>${b ? `<p class="mn-cifra">${dinero(b.importe)}</p><p class="mn-meta">Año ${esc(b.ejercicio)} · Presupuesto de 2023 prorrogado</p><p class="note">${esc(b.nota)} ${link(b.url, 'Ver la fuente (IGAE, página 215)', 1)}</p>` : '<p>No tenemos una cifra oficial comprobada.</p>'}</section>
    </div></div>
    <section><h3>Leyes y decretos relacionados <small>${L.length}</small></h3>
      <p class="note">Solo votaciones del Congreso desde 2023 en las que hay una prueba oficial de la relación. Algunas se propusieron con un ministro o ministra anterior.</p>
      ${L.length ? `<ul class="mn-leyes">${L.slice(0, 6).join('')}</ul>${L.length > 6 ? `<details class="mn-mas"><summary>Ver ${L.length - 6} más</summary><ul class="mn-leyes">${L.slice(6).join('')}</ul></details>` : ''}` : '<p>No hemos encontrado ninguna.</p>'}</section>
    <section><h3>Fuentes</h3><p class="note">${link(m.web, 'Web del ministerio', 1)} · ${m.fuentes.map(u => link(u, fuente(u), 1)).join(' · ')}</p></section>`;
  }

  return { load, home: el => conDatos(el, () => pintaHome(el)), ficha: (el, id) => conDatos(el, () => pintaFicha(el, id)), buscar: q => D ? buscar(q) : [] };
})();
