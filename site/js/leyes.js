/* Explicaciones sencillas de cada texto votado. Datos: data/leyes/explicadas.json
   LeyClara.load() -> Promise · LeyClara.get(k) -> objeto o null · LeyClara.html(k) -> marcado ('' si no hay) */
(function (w) {
  'use strict';
  var URL_DATOS = 'data/leyes/explicadas.json', datos = null, carga = null;
  var M = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return M[c]; }); }
  function lista(x) { return Array.isArray(x) ? x : []; }

  function load() {
    if (!carga) {
      carga = fetch(URL_DATOS).then(function (r) {
        if (!r.ok) throw new Error('No se pudieron cargar las explicaciones (' + r.status + ')');
        return r.json();
      }).then(function (d) { datos = d; return d; });
      carga.catch(function () { carga = null; }); // permite reintentar
    }
    return carga;
  }

  function get(k) {
    return datos && Object.prototype.hasOwnProperty.call(datos, k) ? datos[k] : null;
  }

  function parte(t, cuerpo) {
    return '<div class="lc-parte"><h4 class="lc-rotulo">' + t + '</h4>' + cuerpo + '</div>';
  }
  function p(s) { return '<p>' + esc(s) + '</p>'; }

  function fuentes(e) {
    var f = lista(e.fuentes).filter(function (u) { return /^https?:\/\//i.test(u); });
    var nota = e.base === 'texto'
      ? 'Resumen hecho a partir del texto oficial publicado en el BOE.'
      : 'Resumen hecho solo a partir del título oficial. No hemos podido leer el texto completo de la propuesta, así que puede incluir detalles que no aparecen aquí.' +
        (f.length ? ' Lo que se dice sobre la ley actual o sobre leyes posteriores sale del BOE.' : '');
    var enlaces = f.map(function (u) {
      var m = /BOE-[A-Z]-\d{4}-\d+/.exec(u);
      return '<li><a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(m ? m[0] : u.replace(/^https?:\/\//i, '')) + '</a></li>';
    }).join('');
    return '<div class="lc-pie"><p>' + nota + ' Es una explicación informativa y no tiene valor legal.</p>' +
      (enlaces ? '<ul class="lc-fuentes" aria-label="Fuentes">' + enlaces + '</ul>' : '') + '</div>';
  }

  function html(k) {
    var e = get(k);
    if (!e) return '';
    var cambia = lista(e.cambia), glosario = lista(e.glosario);
    var rotulo = e.base === 'titulo' ? 'Qué proponía' : /^Ya no está en vigor/.test(e.estado || '') ? 'Qué cambiaba' : 'Qué cambia';
    return '<div class="lc">' +
      '<div class="lc-cab"><p class="lc-antetitulo">En pocas palabras</p>' +
      '<h3 class="lc-titulo">' + esc(e.titulo) + '</h3>' +
      '<p class="lc-entradilla">' + esc(e.resumen) + '</p></div>' +
      parte('Cómo está ahora', p(e.estado)) +
      (cambia.length ? parte(rotulo, '<ul class="lc-lista">' + cambia.map(function (c) { return '<li>' + esc(c) + '</li>'; }).join('') + '</ul>') : '') +
      (e.afecta ? parte('A quién afecta', p(e.afecta)) : '') +
      (e.ejemplo ? parte('Un ejemplo', '<p class="lc-ejemplo">' + esc(e.ejemplo) + '</p>') : '') +
      (glosario.length ? parte('Palabras difíciles', '<dl class="lc-glosario">' + glosario.map(function (g) {
        return '<div><dt>' + esc(g[0]) + '</dt><dd>' + esc(g[1]) + '</dd></div>';
      }).join('') + '</dl>') : '') +
      fuentes(e) + '</div>';
  }

  w.LeyClara = { load: load, get: get, html: html };
})(window);
