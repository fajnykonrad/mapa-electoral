/* Por qué votó así cada grupo, con sus palabras, y artículos de prensa. Datos: data/leyes/posiciones.json
   Posiciones.load() -> Promise · Posiciones.get(k) -> objeto o null · Posiciones.html(k) -> marcado ('' si no hay)
   El voto se lee según lo que se decidía (votacion.objeto): en una enmienda a la totalidad, «sí» es contra el texto. */
(function (w) {
  'use strict';
  var URL_DATOS = 'data/leyes/posiciones.json', datos = null, carga = null;
  var M = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  var MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var LEE = {
    ley: { S: 'A favor de la ley', N: 'En contra de la ley' },
    decreto: { nota: 'El decreto ya estaba en vigor. Se votó si seguía adelante o quedaba anulado.',
      S: 'A favor de mantener el decreto', N: 'En contra de mantener el decreto' },
    debate: { nota: 'Se votó si el Congreso empezaba a debatir la propuesta, no si se aprobaba como ley.',
      S: 'A favor de empezar a debatirla', N: 'En contra de debatirla' },
    enmienda: { nota: 'No se votó la ley, sino una enmienda contra el texto completo. Votar «sí» era rechazar el texto tal como se presentó. Votar «no» era dejar que siguiera adelante.',
      S: 'Sí a la enmienda, contra el texto presentado', N: 'No a la enmienda, para que el texto siguiera' },
    otro: { S: 'Votaron sí', N: 'Votaron no' }
  };

  var PROPIO = { S: 'Votó sí, distinto de la mayoría de su grupo. ', N: 'Votó no, distinto de la mayoría de su grupo. ', A: 'Se abstuvo, distinto de la mayoría de su grupo. ' };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return M[c]; }); }
  function lista(x) { return Array.isArray(x) ? x : []; }
  function web(u) { return typeof u === 'string' && /^https?:\/\/[^\s]+$/i.test(u) ? u : ''; }
  function enlace(u, t) { return web(u) ? '<a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + t + '</a>' : t; }
  function fecha(f) {
    var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(f || '');
    return m && MES[m[2] - 1] ? Number(m[3]) + ' de ' + MES[m[2] - 1] + ' de ' + m[1] : '';
  }

  function load() {
    if (!carga) {
      carga = fetch(URL_DATOS).then(function (r) {
        if (!r.ok) throw new Error('No se pudieron cargar las posiciones (' + r.status + ')');
        return r.json();
      }).then(function (d) { datos = d; return d; });
      carga.catch(function () { carga = null; }); // permite reintentar
    }
    return carga;
  }

  function get(k) {
    return datos && Object.prototype.hasOwnProperty.call(datos, k) ? datos[k] : null;
  }

  // El color del grupo sale de congreso.json (CG en la página). Sin él, la marca usa el color del texto.
  function marca(g) {
    var gs = [], c;
    try { gs = lista(CG.groups); } catch (e) { /* CG aún no existe */ }
    gs.forEach(function (x) { if (x[0] === g) c = x[1]; });
    return '<i class="ps-marca" aria-hidden="true"' + (/^#[0-9a-f]{3,8}$/i.test(c || '') ? ' style="background:' + c + '"' : '') + '></i>';
  }

  function recuento(p) {
    var r = p.recuento || {}, t = [];
    [['S', 'sí', 'sí'], ['N', 'no', 'no'], ['A', 'abstención', 'abstenciones']].forEach(function (x) {
      if (r[x[0]] > 0) t.push(Number(r[x[0]]) + ' ' + (r[x[0]] === 1 ? x[1] : x[2]));
    });
    return t.join(', ') || 'nadie votó';
  }

  function cita(c) {
    var f = [enlace(c.url, esc(c.fuente || 'Fuente')), fecha(c.fecha), c.traducida ? 'cita traducida' : ''].filter(Boolean).join(', ');
    return '<figure class="ps-cita"><blockquote>«' + esc(c.texto) + '»</blockquote><figcaption><b>' + esc(c.autor) + '</b>' +
      (c.cargo ? ', ' + esc(c.cargo) : '') + '. ' + (PROPIO[c.voto_autor] || '') + f + '</figcaption></figure>';
  }

  function grupo(p) {
    var cs = lista(p.citas);
    return '<div class="ps-grupo"><h5>' + marca(p.grupo) + esc(p.grupo) + ' <small>' + recuento(p) + '</small></h5><div>' +
      (p.resumen && cs.length ? '<p>' + esc(p.resumen) + '</p>' : '') + cs.map(cita).join('') + '</div></div>';
  }

  function bloque(t, ps, hay) {
    if (!ps.length) return '';
    var con = ps.filter(function (p) { return lista(p.citas).length; }), sin = ps.filter(function (p) { return !lista(p.citas).length; });
    return '<div class="ps-bloque"><h4>' + t + '</h4>' + con.map(grupo).join('') +
      (sin.length ? '<ul class="ps-sin">' + sin.map(function (p) {
        return '<li>' + marca(p.grupo) + esc(p.grupo) + ' <small>' + recuento(p) + '</small></li>';
      }).join('') + '</ul>' + (hay ? '<p class="ps-nota">De ' + (sin.length > 1 ? 'estos grupos' : 'este grupo') + ' aún no tenemos una cita comprobada que explique su voto.</p>' : '') : '') + '</div>';
  }

  function html(k) {
    var l = get(k);
    if (!l) return '';
    var ps = lista(l.partidos), pr = lista(l.prensa).filter(function (a) { return web(a.url); });
    var L = LEE[(l.votacion || {}).objeto] || LEE.otro;
    var de = function (v) { return ps.filter(function (p) { return p.voto === v; }); };
    var hay = ps.some(function (p) { return lista(p.citas).length; });
    var mixto = ps.some(function (p) { return p.grupo === 'Mixto' && lista(p.citas).length; });
    return '<section class="ps"><h3>Qué votó cada grupo y por qué</h3>' +
      (L.nota ? '<p class="ps-intro">' + L.nota + '</p>' : '') +
      (hay ? '' : '<p class="ps-intro">Aún no tenemos citas comprobadas que expliquen los votos de este texto. Mostramos solo cómo votó cada grupo.</p>') +
      bloque(L.S, de('S'), hay) + bloque(L.N, de('N'), hay) + bloque('Se abstuvieron', de('A'), hay) +
      bloque('Sin voto mayoritario', ps.filter(function (p) { return ['S', 'N', 'A'].indexOf(p.voto) < 0; }), hay) +
      (mixto ? '<p class="ps-nota">El Grupo Mixto reúne a varios partidos. Cada cita representa solo al partido de quien habla.</p>' : '') +
      '</section><section class="ps ps-prensa"><h3>En la prensa</h3>' +
      (pr.length ? '<ul>' + pr.map(function (a) {
        return '<li>' + enlace(a.url, esc(a.titular)) + '<small>' + [esc(a.medio), fecha(a.fecha)].filter(Boolean).join(', ') + '</small></li>';
      }).join('') + '</ul>' : '<p class="ps-nota">Aún no hemos seleccionado artículos sobre este texto.</p>') + '</section>';
  }

  w.Posiciones = { load: load, get: get, html: html };
})(typeof window !== 'undefined' ? window : globalThis);
