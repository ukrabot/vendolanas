/* Página /videos.html: los últimos videos de Instagram.
   Las miniaturas se sirven desde el sitio (/ig/thumb/...). El reproductor de Instagram
   solo se carga cuando la persona toca un video, así la página se mantiene rápida. */
(function () {
  'use strict';
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function limpiar(cap) {
    var t = String(cap || '').split('\n').map(function (l) {
      return l.replace(/#\S+/g, '')
        .replace(/(📲\s*)?WhatsApp\s*\+?56\s*9\s*[\d ]{8,10}\.?/gi, '')
        .replace(/(Pídelo por\s*)?(o en\s*)?(🛒\s*)?www\.vendolanas\.cl/g, '')
        .replace(/👇.*/g, '')
        .replace(/\s*·\s*$/, '')
        .replace(/^[\s.·]+|[\s.·]+$/g, '');
    }).filter(Boolean).join(' ').replace(/\s{2,}/g, ' ').trim();
    return t || 'Video de VendoLanas';
  }
  function fecha(ts) {
    var p = String(ts).slice(0, 10).split('-');
    return p.length === 3 ? Number(p[2]) + ' de ' + MESES[Number(p[1]) - 1] + ' de ' + p[0] : '';
  }
  function evento(nombre, codigo) {
    try { if (typeof window.gtag === 'function') window.gtag('event', nombre, { video: codigo }); } catch (e) { /* sin analytics */ }
  }

  function tarjeta(v) {
    var t = limpiar(v.caption);
    return '<article class="vid-card">' +
      '<a class="vid-play" href="' + esc(v.permalink) + '" target="_blank" rel="noopener noreferrer" data-reel="' + esc(v.shortcode) + '" aria-label="Ver video: ' + esc(t) + '">' +
        '<img src="' + esc(v.thumb) + '" alt="' + esc(t) + '" width="360" height="640" loading="lazy" decoding="async">' +
        '<span class="vid-icono" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span>' +
      '</a>' +
      '<div class="vid-info"><h2>' + esc(t) + '</h2><time datetime="' + esc(String(v.fecha).slice(0, 10)) + '">' + fecha(v.fecha) + '</time></div>' +
    '</article>';
  }

  // Si se sincronizaron videos nuevos después de publicar la página, se muestran los más recientes.
  function actualizar(grid) {
    fetch('/ig/videos.json').then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
      .then(function (d) {
        if (!d.videos || !d.videos.length) return;
        var actuales = [].map.call(grid.querySelectorAll('[data-reel]'), function (a) { return a.getAttribute('data-reel'); }).join(',');
        var nuevos = d.videos.map(function (v) { return v.shortcode; }).join(',');
        if (actuales !== nuevos) grid.innerHTML = d.videos.map(tarjeta).join('');
      })
      .catch(function () { /* se quedan los videos publicados con la página */ });
  }

  function abrir(codigo, enlace) {
    var anterior = document.activeElement;
    var fondo = document.createElement('div');
    fondo.className = 'pk-modal-fondo vid-modal-fondo';
    fondo.innerHTML =
      '<div class="vid-modal" role="dialog" aria-modal="true" aria-label="Video de Instagram">' +
        '<button type="button" class="pk-modal-cerrar" aria-label="Cerrar">×</button>' +
        '<iframe src="https://www.instagram.com/reel/' + esc(codigo) + '/embed/" title="Video de Instagram de VendoLanas" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>' +
        '<a class="vid-modal-ig" href="' + esc(enlace) + '" target="_blank" rel="noopener noreferrer">Ver en Instagram</a>' +
      '</div>';
    document.body.appendChild(fondo);
    document.body.classList.add('pk-modal-abierto');
    requestAnimationFrame(function () { fondo.classList.add('visible'); });
    fondo.querySelector('.pk-modal-cerrar').focus();
    evento('video_instagram_abierto', codigo);

    function cerrar() {
      document.removeEventListener('keydown', teclas);
      document.body.classList.remove('pk-modal-abierto');
      fondo.remove();
      if (anterior && anterior.focus) anterior.focus();
    }
    function teclas(ev) {
      if (ev.key === 'Escape') { cerrar(); return; }
      if (ev.key === 'Tab') {
        var f = fondo.querySelectorAll('button, a[href], iframe');
        var primero = f[0], ultimo = f[f.length - 1];
        if (ev.shiftKey && document.activeElement === primero) { ev.preventDefault(); ultimo.focus(); }
        else if (!ev.shiftKey && document.activeElement === ultimo) { ev.preventDefault(); primero.focus(); }
      }
    }
    document.addEventListener('keydown', teclas);
    fondo.addEventListener('click', function (ev) {
      if (ev.target === fondo || ev.target.closest('.pk-modal-cerrar')) cerrar();
    });
  }

  function iniciar() {
    var grid = document.getElementById('vid-grid');
    if (!grid) return;
    grid.addEventListener('click', function (ev) {
      var a = ev.target.closest('[data-reel]');
      if (!a || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
      ev.preventDefault();
      abrir(a.getAttribute('data-reel'), a.getAttribute('href'));
    });
    actualizar(grid);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
