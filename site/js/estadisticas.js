/* Sección «Datos»: 12 temas con gráficos históricos, quién gobernaba y acontecimientos señalados.
   Uso: await Estadisticas.load(); Estadisticas.home(el) | Estadisticas.tema(el, id). Necesita d3 v7. */
window.Estadisticas = (() => {
  'use strict';
  let D = null, pend = null, uid = 0;
  const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const esc = s => String(s).replace(/(\d) %/g, '$1\u00a0%').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v, min, max = min) => v.toLocaleString('es-ES', { minimumFractionDigits: min, maximumFractionDigits: max, useGrouping: 'always' }).replace('-', '−');
  const fechaL = f => { const [y, m, d] = f.split('-'); return `${+d} de ${MES[m - 1]} de ${y}`; };

  function load() {
    return pend || (pend = fetch('data/estadisticas.json')
      .then(r => { if (!r.ok) throw new Error('estadisticas.json: ' + r.status); return r.json(); })
      .then(d => (D = d))
      .catch(e => { pend = null; throw e; }));
  }

  /* ---- periodos: "2024", "2024-S1", "2024-T3", "2024-11" ---- */
  function span(p) {
    const [y, r] = p.split('-'), Y = +y;
    if (!r) return [new Date(Y, 0, 1), new Date(Y + 1, 0, 1), 12];
    const n = r[0] === 'T' ? 3 : r[0] === 'S' ? 6 : 1, i = +r.replace(/\D/g, '') - 1;
    return [new Date(Y, i * n, 1), new Date(Y, (i + 1) * n, 1), n];
  }
  function per(p) {
    const [y, r] = p.split('-');
    if (!r) return y;
    if (r[0] === 'T') return `${r[1]}.º trimestre de ${y}`;
    if (r[0] === 'S') return `${r[1]}.º semestre de ${y}`;
    return `${MES[r - 1]} de ${y}`;
  }
  const at = (s, p) => { const [a, b] = span(p); return s.momento === 'inicio' ? a : s.momento === 'fin' ? b : new Date((+a + +b) / 2); };
  const suf = s => s.unidad[0] === '%' ? '\u00a0%' : /^euros (brutos )?al/.test(s.unidad) || /^euros de/.test(s.unidad) ? '\u00a0€' : '';
  const AMB = { es: 'España', int: 'Internacional' };
  /* fondo: mismo color que en el resto de la web; lo que no es un partido elegido va en gris */
  const COL = { PP: '#2F80C9', PSOE: '#E1251B', UCD: '#D98A00' };
  const gobs = () => D.gobiernos.map((g, i) => ({ ...g, a: new Date(g.desde + 'T00:00'), b: D.gobiernos[i + 1] ? new Date(D.gobiernos[i + 1].desde + 'T00:00') : new Date(8e15) }));
  const val = (s, v) => num(v, s.decimales) + suf(s);

  /* ---- portada de la sección ---- */
  function home(el) {
    el.innerHTML = `<div class="es-datos">
      <h2>Los datos, tema a tema</h2>
      <p>Las cifras oficiales de doce grandes temas, con quién gobernaba en cada momento y lo que pasaba en España y en el mundo.</p>
      <ul class="es-index">${D.temas.map(t => {
        const s = t.series[0], [p, v] = s.datos[s.datos.length - 1];
        return `<li><a href="#datos-${esc(t.id)}"><span class="es-ix-t"><b>${esc(t.nombre)}</b><span>${esc(t.intro)}</span></span>
          <span class="es-ix-n"><b>${val(s, v)}</b><span>${esc(s.titulo)}<br>${esc(s.unidad)}, ${per(p)}</span></span></a></li>`;
      }).join('')}</ul>
      <p class="note">Se muestra el último dato publicado de la primera estadística de cada tema.</p></div>`;
  }

  /* ---- página de un tema ---- */
  function tema(el, id) {
    const t = D.temas.find(x => x.id === id);
    if (!t) { el.innerHTML = '<p>No existe ese tema. <a href="#datos">Ver todos los temas</a></p>'; return; }
    el.innerHTML = `<div class="es-datos">
      <p class="es-back"><a href="#datos">Todos los temas</a></p>
      <h2>${esc(t.nombre)}</h2>
      <p>${esc(t.intro)}</p>
      <p class="es-aviso">El fondo de color indica qué partido gobernaba España y los números señalan acontecimientos importantes. <b>Que coincidan no quiere decir que uno causara el otro</b>: en una cifra influyen muchas cosas a la vez, y algunas decisiones tardan años en notarse.</p>
      <div class="es-charts"></div>
      <section class="es-evs"><h3>Qué pasó en esas fechas</h3>
        <p class="note">Es una selección, no todo lo que ocurrió.</p>
        <ol>${t.eventos.map(l => `<li><div class="es-cu"><time datetime="${l.fecha}">${fechaL(l.fecha)}</time><span>${AMB[l.ambito]}</span></div><div><b>${esc(l.titulo)}</b><p>${esc(l.que)}</p>
          <p class="es-links"><a href="${esc(l.url)}" target="_blank" rel="noopener">Saber más</a></p></div></li>`).join('')}</ol>
        <p class="note">Cada cambio de color empieza el día en que el nuevo presidente prometió el cargo (el de UCD, cuando formó Gobierno tras las elecciones de 1977), según la <a href="https://www.cidob.org/sites/default/files/2026-12/Espa%C3%B1a_01_12_26.pdf" target="_blank" rel="noopener">cronología de CIDOB</a>. En las coaliciones, el color es el del partido del presidente.</p>
      </section>
      <div class="es-otros" role="navigation" aria-label="Otros temas"><h3>Otros temas</h3><ul>${D.temas.filter(x => x !== t).map(x => `<li><a href="#datos-${esc(x.id)}">${esc(x.nombre)}</a></li>`).join('')}</ul></div>
    </div>`;
    const box = el.querySelector('.es-charts');
    t.series.forEach(s => box.append(figura(s, t.eventos)));
  }

  function figura(s, evs) {
    const f = document.createElement('figure'), id = 'es-f' + (++uid);
    const pts = s.datos.map(([p, v]) => ({ p, v, x: at(s, p) }));
    const x0 = span(pts[0].p)[0], x1 = span(pts[pts.length - 1].p)[1];
    const marks = evs.map((l, i) => ({ ...l, n: i + 1, x: new Date(l.fecha + 'T00:00') })).filter(l => l.x >= x0 && l.x <= x1);
    const fuera = evs.length - marks.length, prov = new Set(s.provisional || []);
    f.className = 'es-fig';
    f.innerHTML = `<figcaption><h3 id="${id}">${esc(s.titulo)}</h3><p class="es-exp">${esc(s.explica)}</p><p class="es-uni">${esc(s.unidad[0].toUpperCase() + s.unidad.slice(1))}${s.eje_cero === false ? '. El eje no empieza en cero' : ''}</p></figcaption>
      ${leyenda(x0, x1)}
      <div class="es-plot"><div class="es-tip" hidden></div></div>
      ${marks.length ? `<ol class="es-key" aria-label="Acontecimientos señalados en este gráfico">${marks.map(m => `<li><b>${m.n}</b> ${esc(m.titulo)}, ${m.fecha.slice(0, 4)}</li>`).join('')}</ol>` : ''}
      ${fuera ? `<p class="note">${fuera === 1 ? 'Un acontecimiento de la lista no aparece' : fuera + ' acontecimientos de la lista no aparecen'} porque su fecha queda fuera de los años de este gráfico.</p>` : ''}
      ${s.nota ? `<p class="note">${esc(s.nota)}</p>` : ''}
      <p class="es-src">Fuente: <a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.fuente)}</a>. Dato ${esc(s.frecuencia)}, consultado el ${fechaL(s.consultado)}.</p>
      <details><summary>Ver los datos en una tabla</summary><div class="es-tw" tabindex="0" role="region" aria-labelledby="${id}"><table>
        <thead><tr><th scope="col">Periodo</th><th scope="col">${esc(s.unidad)}</th></tr></thead>
        <tbody>${pts.slice().reverse().map(d => `<tr><th scope="row">${per(d.p)}${prov.has(d.p) ? ' (provisional)' : ''}</th><td>${num(d.v, 0, 3)}</td></tr>`).join('')}</tbody></table></div></details>`;
    const plot = f.querySelector('.es-plot'), tip = f.querySelector('.es-tip');
    let w = 0;
    new ResizeObserver(() => {
      const n = Math.floor(plot.clientWidth);
      if (n > 0 && n !== w) { w = n; dibuja(plot, tip, w, s, pts, marks, [x0, x1], id, prov); }
    }).observe(plot);
    return f;
  }

  function leyenda(x0, x1) {
    const v = [...new Map(gobs().filter(g => g.a < x1 && g.b > x0).map(g => [g.partido, g])).values()];
    return `<p class="es-gobs"><span>Gobernaba:</span>${v.map(g => `<span><i style="--c:${COL[g.partido] || 'var(--mut)'}"></i>${esc(g.corto)}</span>`).join('')}</p>`;
  }

  /* Tramos continuos: se corta en los huecos y donde cambia la forma de medir. */
  function tramos(s, pts) {
    const rot = new Set(s.rupturas || []), out = [];
    pts.forEach((d, i) => {
      const seguido = i && +span(pts[i - 1].p)[1] === +span(d.p)[0];
      if (!seguido || rot.has(d.p)) out.push([]);
      out[out.length - 1].push(d);
    });
    return out;
  }

  function dibuja(plot, tip, w, s, pts, marks, dom, id, prov) {
    const old = plot.querySelector('svg'), foco = old && old === document.activeElement;
    if (old) old.remove();
    tip.hidden = true;
    const last = pts[pts.length - 1], cero = s.eje_cero !== false;
    let lo = d3.min(pts, d => d.v), hi = d3.max(pts, d => d.v);
    if (cero) { lo = Math.min(0, lo); hi = Math.max(0, hi); }
    const y = d3.scaleLinear([lo, hi], [0, 1]).nice(4), ticks = y.ticks(4);
    const td = Math.max(0, d3.precisionFixed(Math.abs(ticks[1] - ticks[0])));
    const lab = v => num(v, td);
    const m = { l: d3.max(ticks, v => lab(v).length) * 7.2 + 10, r: val(s, last.v).length * 8 + 14, b: 26 };
    const x = d3.scaleTime(dom, [m.l, w - m.r]);
    /* números de los acontecimientos: si están muy juntos, se apilan en varias filas */
    const filas = [];
    marks.forEach(k => {
      k.px = x(k.x);
      let r = filas.findIndex(u => k.px - u >= 16);
      if (r < 0) r = filas.push(0) - 1;
      filas[r] = k.px; k.r = r;
    });
    m.t = filas.length * 15 + 10;
    const h = m.t + Math.max(190, Math.min(260, w * .48)) + m.b;
    y.range([h - m.b, m.t]);

    const svg = d3.create('svg').attr('viewBox', `0 0 ${w} ${h}`).attr('width', w).attr('height', h)
      .attr('role', 'slider').attr('tabindex', 0).attr('aria-labelledby', id)
      .attr('aria-valuemin', 0).attr('aria-valuemax', pts.length - 1);
    const g = svg.append('g').attr('aria-hidden', 'true');
    /* quién gobernaba: una franja por partido, uniendo gobiernos seguidos del mismo */
    const fr = [];
    gobs().filter(k => k.a < dom[1] && k.b > dom[0]).forEach(k => {
      const u = fr[fr.length - 1];
      if (u && u.partido === k.partido) u.b = k.b; else fr.push({ ...k });
    });
    fr.forEach(k => {
      const a = x(Math.max(k.a, dom[0])), b = x(Math.min(k.b, dom[1]));
      g.append('rect').attr('class', 'es-gob').attr('x', a).attr('width', b - a).attr('y', m.t).attr('height', h - m.b - m.t).style('fill', COL[k.partido] || 'var(--mut)');
/* el nombre va en el hueco más centrado que no pise una línea */
      const lw = k.corto.length * 7 + 8, cen = (a + b) / 2;
      const cx = d3.range(a + lw / 2, b - lw / 2 + .01, 2).filter(c => marks.every(q => Math.abs(q.px - c) > lw / 2)).sort((p, q) => Math.abs(p - cen) - Math.abs(q - cen))[0];
      if (cx !== undefined) g.append('text').attr('class', 'es-gobt').attr('x', cx).attr('y', h - m.b - 7).attr('text-anchor', 'middle').text(k.corto);
    });
    ticks.forEach(v => {
      g.append('line').attr('class', v === 0 ? 'es-cero' : 'es-grid').attr('x1', m.l).attr('x2', w - m.r).attr('y1', y(v)).attr('y2', y(v));
      g.append('text').attr('class', 'es-ax').attr('x', m.l - 7).attr('y', y(v)).attr('dy', '.34em').attr('text-anchor', 'end').text(lab(v));
    });
    x.ticks(d3.timeYear.every(paso(dom, w - m.l - m.r))).forEach(d => {
      g.append('line').attr('class', 'es-tick').attr('x1', x(d)).attr('x2', x(d)).attr('y1', h - m.b).attr('y2', h - m.b + 5);
      g.append('text').attr('class', 'es-ax').attr('x', x(d)).attr('y', h - 5).attr('text-anchor', 'middle').text(d.getFullYear());
    });
    marks.forEach(k => g.append('line').attr('class', 'es-ev').attr('x1', k.px).attr('x2', k.px).attr('y1', 14 + k.r * 15).attr('y2', h - m.b));
    marks.forEach(k => {
      const ty = 11 + k.r * 15;
      g.append('text').attr('class', 'es-num').attr('x', k.px).attr('y', ty).attr('text-anchor', 'middle').text(k.n);
    });
    const line = d3.line(d => x(d.x), d => y(d.v));
    tramos(s, pts).forEach(t => t.length > 1
      ? g.append('path').attr('class', 'es-line').attr('d', line(t))
      : g.append('circle').attr('class', 'es-solo').attr('r', 2.5).attr('cx', x(t[0].x)).attr('cy', y(t[0].v)));
    g.append('circle').attr('class', 'es-fin').attr('r', 4).attr('cx', x(last.x)).attr('cy', y(last.v));
    g.append('text').attr('class', 'es-last').attr('x', Math.max(x(last.x) + 8, w - m.r + 4)).attr('y', y(last.v)).attr('dy', '.34em').text(val(s, last.v));
    const cur = g.append('g').style('display', 'none');
    const cl = cur.append('line').attr('class', 'es-cruz').attr('y1', m.t).attr('y2', h - m.b);
    const cc = cur.append('circle').attr('class', 'es-fin').attr('r', 5);

    let i = pts.length - 1;
    const texto = d => `${per(d.p)}: ${val(s, d.v)}${suf(s) ? '' : ' ' + s.unidad}${prov.has(d.p) ? ', provisional' : ''}`;
    const quien = d => { const [a, b] = span(d.p); return gobs().filter(k => k.a < b && k.b > a).map(k => k.quien).join('; después, '); };
    const cerca = (d, px) => { const [a, b] = span(d.p); return marks.filter(k => (k.x >= a && k.x < b) || (px != null && Math.abs(k.px - px) < 6)); };
    const aria = () => { const l = cerca(pts[i]); svg.attr('aria-valuenow', i).attr('aria-valuetext', texto(pts[i]) + '. Gobernaba: ' + quien(pts[i]) + (l.length ? '. Ese periodo: ' + l.map(k => k.titulo).join('; ') : '')); };
    function muestra(n, px) {
      i = n; const d = pts[i], cx = x(d.x);
      cur.style('display', null); cl.attr('x1', cx).attr('x2', cx); cc.attr('cx', cx).attr('cy', y(d.v));
      tip.replaceChildren();
      const add = (tag, tx) => { const e = document.createElement(tag); e.textContent = tx; tip.append(e); };
      add('b', val(s, d.v)); if (!suf(s)) add('span', s.unidad);
      add('span', per(d.p) + (prov.has(d.p) ? ' (provisional)' : ''));
      add('em', 'Gobernaba: ' + quien(d));
      cerca(d, px).forEach(k => add('em', `${k.n}. ${k.titulo}, ${fechaL(k.fecha)}`));
      tip.hidden = false;
      const tw = tip.offsetWidth;
      tip.style.left = Math.max(0, Math.min(w - tw, cx > w / 2 ? cx - tw - 12 : cx + 12)) + 'px';
      tip.style.top = m.t + 'px';
      aria();
    }
    const oculta = () => { cur.style('display', 'none'); tip.hidden = true; };
    const bis = d3.bisector(d => d.x).center;
    svg.on('pointermove pointerdown', e => { const [px] = d3.pointer(e, svg.node()); muestra(bis(pts, x.invert(px)), px); })
      .on('pointerleave', e => { if (e.pointerType === 'mouse') oculta(); })
      .on('focus', () => { if (svg.node().matches(':focus-visible')) muestra(i); })
      .on('blur', oculta)
      .on('keydown', e => {
        const salto = s.frecuencia === 'mensual' ? 12 : s.frecuencia === 'trimestral' ? 4 : 5;
        const n = { ArrowRight: i + 1, ArrowUp: i + 1, ArrowLeft: i - 1, ArrowDown: i - 1, PageUp: i + salto, PageDown: i - salto, Home: 0, End: pts.length - 1 }[e.key];
        if (e.key === 'Escape') return oculta();
        if (n === undefined) return;
        e.preventDefault(); muestra(Math.max(0, Math.min(pts.length - 1, n)));
      });
    aria();
    plot.prepend(svg.node());
    if (foco) svg.node().focus();
  }
  function paso([a, b], px) {
    const n = b.getFullYear() - a.getFullYear(), max = Math.max(2, Math.floor(px / 58));
    return [1, 2, 5, 10, 20].find(k => n / k <= max) || 20;
  }

  return { load, home, tema };
})();
