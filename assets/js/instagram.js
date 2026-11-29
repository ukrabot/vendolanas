/* Mensaje "Síguenos en Instagram": portada y fichas de productos físicos.
   El tiempo, los días sin repetir y si está activo se configuran en /admin/ (pestaña Instagram). */
(function () {
  'use strict';
  var URL_IG = 'https://www.instagram.com/vendolanas/';
  var CLAVE_CERRADO = 'vl_ig_cerrado';
  var CLAVE_SESION = 'vl_ig_visto';

  function guardado(tipo, clave, valor) {
    try {
      var s = window[tipo];
      if (valor === undefined) return s.getItem(clave);
      s.setItem(clave, valor);
    } catch (e) { /* almacenamiento bloqueado: se sigue sin recordar */ }
    return null;
  }
  function evento(nombre) {
    try { if (typeof window.gtag === 'function') window.gtag('event', nombre, { pagina: location.pathname }); } catch (e) { /* sin analytics */ }
  }

  function iniciar() {
    if (guardado('sessionStorage', CLAVE_SESION)) return;
    fetch('/api/config').then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
      .then(function (cfg) {
        if (!cfg.ig_activo) return;
        var dias = Math.max(0, Number(cfg.ig_dias) || 0);
        var cerrado = Number(guardado('localStorage', CLAVE_CERRADO) || 0);
        if (cerrado && dias && Date.now() - cerrado < dias * 86400000) return;
        var segundos = Math.max(5, Number(cfg.ig_segundos) || 20), visto = 0;
        var reloj = setInterval(function () {
          if (document.visibilityState !== 'visible') return;
          if (++visto < segundos) return;
          clearInterval(reloj);
          // no tapar otro mensaje que esté abierto
          if (document.body.classList.contains('pk-modal-abierto')) return;
          mostrar();
        }, 1000);
      })
      .catch(function () { /* sin configuración no se muestra nada */ });
  }

  function mostrar() {
    guardado('sessionStorage', CLAVE_SESION, '1');
    var anterior = document.activeElement;
    var fondo = document.createElement('div');
    fondo.className = 'pk-modal-fondo ig-modal-fondo';
    fondo.innerHTML =
      '<div class="ig-modal" role="dialog" aria-modal="true" aria-labelledby="ig-modal-titulo" aria-describedby="ig-modal-texto">' +
        '<button type="button" class="pk-modal-cerrar" aria-label="Cerrar">×</button>' +
        '<span class="ig-modal-logo" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.3" cy="6.7" r="1.2" fill="currentColor"/></svg></span>' +
        '<h2 id="ig-modal-titulo">Síguenos en Instagram</h2>' +
        '<p id="ig-modal-texto">Colores nuevos, ideas para tejer y las novedades de la tienda antes que nadie en <strong>@vendolanas</strong>.</p>' +
        '<a class="btn ig-btn" href="' + URL_IG + '" target="_blank" rel="noopener noreferrer">Seguir a @vendolanas</a>' +
        '<button type="button" class="pk-modal-no">Ahora no</button>' +
      '</div>';
    document.body.appendChild(fondo);
    document.body.classList.add('pk-modal-abierto');
    evento('popup_instagram_visto');
    requestAnimationFrame(function () { fondo.classList.add('visible'); });
    fondo.querySelector('.ig-btn').focus();

    function cerrar() {
      guardado('localStorage', CLAVE_CERRADO, String(Date.now()));
      document.removeEventListener('keydown', teclas);
      document.body.classList.remove('pk-modal-abierto');
      fondo.remove();
      if (anterior && anterior.focus) anterior.focus();
    }
    function teclas(ev) {
      if (ev.key === 'Escape') { cerrar(); return; }
      if (ev.key === 'Tab') { // mantener el foco dentro del mensaje
        var f = fondo.querySelectorAll('button, a[href]');
        var primero = f[0], ultimo = f[f.length - 1];
        if (ev.shiftKey && document.activeElement === primero) { ev.preventDefault(); ultimo.focus(); }
        else if (!ev.shiftKey && document.activeElement === ultimo) { ev.preventDefault(); primero.focus(); }
      }
    }
    document.addEventListener('keydown', teclas);
    fondo.addEventListener('click', function (ev) {
      if (ev.target.closest('.ig-btn')) { evento('popup_instagram_clic'); setTimeout(cerrar, 0); return; }
      if (ev.target === fondo || ev.target.closest('.pk-modal-cerrar, .pk-modal-no')) cerrar();
    });
  }

  // Video de la portada: se carga después de la página, sin sonido y en bucle, y se pausa fuera de pantalla.
  function videoPortada() {
    var v = document.querySelector('.hero-video video[data-src]');
    if (!v) return;
    var reducir = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var ahorro = navigator.connection && navigator.connection.saveData;
    if (reducir || ahorro) return;
    function reproducir() { var p = v.play(); if (p && p.catch) p.catch(function () { /* el navegador no permitió reproducir */ }); }
    function cargar() {
      v.src = v.getAttribute('data-src');
      v.removeAttribute('data-src');
      reproducir();
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) {
          es.forEach(function (e) { if (e.isIntersecting) reproducir(); else v.pause(); });
        }).observe(v);
      }
    }
    if (document.readyState === 'complete') setTimeout(cargar, 300);
    else window.addEventListener('load', function () { setTimeout(cargar, 300); });
  }

  function arrancar() { iniciar(); videoPortada(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
  else arrancar();
})();
