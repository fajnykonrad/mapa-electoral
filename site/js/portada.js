/* Portada: arco de 350 escaños con la papeleta del lector y lo último en noticias, cifras y leyes.
   Uso: Portada.render(el, { laws, claras, chip, fecha }). Las noticias y los decretos recientes se editan en data/noticias.json. */
window.Portada = (() => {
  'use strict';
  const esc = s => String(s).replace(/(\d) %/g, '$1\u00a0%').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const n = (v, d = 0) => v.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' });
  const pide = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + ': ' + r.status); return r.json(); });

  /* ---- 350 escaños en siete filas ---- */
  function arco() {
    const F = 7, r0 = 710, paso = 46, radios = Array.from({ length: F }, (_, i) => r0 + i * paso), tot = radios.reduce((a, b) => a + b);
    const c = radios.map(r => Math.round(350 * r / tot));
    c[F - 1] += 350 - c.reduce((a, b) => a + b);
    let s = '', mio = null;
    radios.forEach((r, f) => {
      for (let i = 0; i < c[f]; i++) {
        const a = Math.PI * (1 - i / (c[f] - 1)), x = 1010 + r * Math.cos(a), y = 1010 - r * Math.sin(a);
        if (f === 4 && i === Math.round(c[f] * .66)) { mio = [x, y, a]; continue; }
        s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="15" style="--d:${(i / c[f] * .9).toFixed(2)}s"/>`;
      }
    });
    const g = 90 - mio[2] * 180 / Math.PI;
    return `<svg class="po-arco" viewBox="0 0 2020 1030" aria-hidden="true">${s}
      <g transform="translate(${mio[0].toFixed(1)} ${mio[1].toFixed(1)}) rotate(${g.toFixed(1)})"><g class="po-voto"><rect x="-27" y="-36" width="54" height="72"/><path d="M-15-18H15M-15-4H15M-15 10H5"/></g></g></svg>`;
  }

  /* ---- cifras: último dato frente al de un año antes ---- */
  const CIFRAS = [
    ['economia', 'ipc', (a, b) => [n(b, 1) + ' %', 'Los precios suben', `Es lo que han subido en un año. Hace doce meses la subida era del ${n(a, 1)} %.`]],
    ['vivienda', 'ipv', (a, b) => [n(Math.abs(b / a - 1) * 100, 1) + ' %', b >= a ? 'Comprar casa cuesta más' : 'Comprar casa cuesta menos', `Es lo que han ${b >= a ? 'subido' : 'bajado'} los precios de las viviendas en un año.`]],
    ['empleo', 'paro', (a, b) => [n(b, 1) + ' %', 'Personas en paro', `De quienes quieren trabajar, no encuentran empleo ${n(b, 1)} de cada 100. Un año antes eran ${n(a, 1)}.`]],
    ['empleo', 'smi', (a, b) => [n(b) + ' €', 'Salario mínimo', `Al mes, antes de impuestos y en 12 pagas. Un año antes eran ${n(a)} €.`]],
    ['sanidad', 'espera', (a, b) => [n(b) + ' días', 'Espera para operarse', `Es la media en la sanidad pública. Un año antes eran ${n(a)} días.`]],
    ['inmigracion', 'irregular', (a, b) => [n(b), 'Personas localizadas sin papeles', `Es el total del año. El año anterior fueron ${n(a)}.`]],
  ];
  const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const per = p => { const [y, r] = p.split('-'); return !r ? y : r[0] === 'T' ? `${r[1]}.º trimestre de ${y}` : r[0] === 'S' ? `${r[1]}.º semestre de ${y}` : `${MES[r - 1]} de ${y}`; };
  function linea(d) {
    const v = d.map(x => x[1]), lo = Math.min(...v), hi = Math.max(...v), X = i => 4 + i / (v.length - 1) * 232, Y = z => 48 - (z - lo) / (hi - lo || 1) * 42;
    return `<svg viewBox="0 0 244 54" aria-hidden="true"><path d="M${v.map((z, i) => X(i).toFixed(1) + ' ' + Y(z).toFixed(1)).join('L')}"/><circle cx="${X(v.length - 1)}" cy="${Y(v[v.length - 1]).toFixed(1)}" r="4"/></svg>`;
  }
  function cifras(D) {
    return CIFRAS.map(([tema, id, f]) => {
      const s = D.temas.find(t => t.id === tema).series.find(x => x.id === id), k = { mensual: 12, trimestral: 4, semestral: 2 }[s.frecuencia] || 1;
      const d = s.datos, u = d[d.length - 1], [big, tit, txt] = f(d[d.length - 1 - k][1], u[1]), serie = d.slice(-10 * k - 1);
      return `<a class="po-cifra" href="#datos-${tema}"><h4>${tit}</h4><b>${esc(big)}</b><p>${esc(txt)}</p>${linea(serie)}
        <span>Desde ${serie[0][0].slice(0, 4)}. Último dato: ${per(u[0])}</span></a>`;
    }).join('');
  }

  function render(el, { laws, claras, chip, fecha }) {
    const L = laws.filter(l => l.boe && !l.ley && claras.get(l.k) && /class="dot ok"/.test(chip(l))).slice(0, 3);
    const ley = (d, url, tit, res, tipo) => `<li><time datetime="${d}">${fecha(d)}</time><div><h4><a href="${esc(url)}"${url[0] === '#' ? '' : ' target="_blank" rel="noopener"'}>${esc(tit)}</a></h4><p>${esc(res)}</p></div><p class="note"><span>${esc(tipo)}</span>${url[0] === '#' ? '' : '<span>Texto en el BOE</span>'}</p></li>`;
    el.innerHTML = `<section class="po-hero"><div class="po-marco">${arco()}
      <div class="po-txt"><h2>¿Qué pasa <br>con tu voto <br>después de votar?</h2>
        <p>Síguelo desde la urna hasta las leyes en una animación de 14 capítulos, a tu ritmo.</p>
        <div class="po-bts"><a class="po-ver" href="#como-funciona">Ver la animación</a><button type="button" class="po-baja">Ir a lo último</button></div></div></div></section>
     <div class="wide po-cuerpo">
      <section class="po-ult" tabindex="-1"><h3>Noticias <small class="po-act"></small></h3><div class="po-not"></div></section>
      <section><h3>Cifras que han cambiado <small><a href="#datos">Ver todos los datos</a></small></h3><div class="po-cifras"></div></section>
      <section><h3>Últimas leyes y decretos aprobados <small><a href="#congreso">Ver todas las votaciones</a></small></h3>
        <ol class="po-leyes">${L.map(l => ley(l.date, '#ley-' + l.k, claras.get(l.k).titulo, claras.get(l.k).resumen, l.kind)).join('')}</ol>
        <p class="note">Todos son del Congreso anterior. Los del 22 de diciembre los votó la Diputación Permanente, el grupo de diputados que sigue trabajando entre un Congreso y el siguiente. Faltan aquí los decretos votados en octubre y noviembre.</p></section>
      <div class="cols"><section><h3>¿Quién se encarga de qué?</h3><p>Qué hace cada ministerio, quién lo dirige y con cuánto dinero cuenta.</p><p><a href="#ministerios">Ver los ministerios</a></p></section>
      <section><h3>¿Quién te representa?</h3><p>Los diputados de tu provincia en el Congreso anterior y, en Cataluña, los resultados y el gobierno de cada municipio.</p><p><a href="#es">Abrir el mapa</a></p></section></div></div>`;
    const ult = el.querySelector('.po-ult'), quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
    el.querySelector('.po-baja').onclick = () => { ult.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth' }); ult.focus({ preventScroll: true }); };
    const falla = c => e => { console.error(e); el.querySelector(c).innerHTML = '<p class="note">No se han podido cargar. Prueba a recargar la página.</p>'; };
    pide('data/noticias.json').then(N => {
      el.querySelector('.po-act').textContent = 'Actualizado el ' + fecha(N.actualizado);
      el.querySelector('.po-leyes').insertAdjacentHTML('afterbegin', N.leyes.map(x => ley(x.fecha, x.url, x.titulo, x.resumen, x.tipo)).join(''));
      el.querySelector('.po-not').innerHTML = N.noticias.map(x => `<article><time datetime="${x.fecha}">${fecha(x.fecha)}</time><h4><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.titulo)}</a></h4><p>${esc(x.texto)}</p><span>Leer en ${esc(x.fuente)}</span></article>`).join('');
    }).catch(falla('.po-not'));
    window.Estadisticas.load().then(D => { el.querySelector('.po-cifras').innerHTML = cifras(D); }).catch(falla('.po-cifras'));
  }
  return { render };
})();
