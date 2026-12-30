/* Carrito de packs digitales de VendoLanas.cl
   Solo para productos digitales: las lanas se siguen pidiendo por WhatsApp. */
(function () {
  'use strict';
  var CLAVE = 'vl_carrito_packs';
  var RESPALDO = {
    'pack-aros-a-crochet': { slug: 'pack-aros-a-crochet', titulo: 'Pack digital: Aros a crochet', precio: 3990, pagina: '/packs/pack-aros-a-crochet.html' },
    'pack-cortinas-a-crochet': { slug: 'pack-cortinas-a-crochet', titulo: 'Pack digital: Cortinas a crochet', precio: 3990, pagina: '/packs/pack-cortinas-a-crochet.html' },
    'pack-cuanta-lana-necesito': { slug: 'pack-cuanta-lana-necesito', titulo: 'Pack digital: Cuánta lana necesito', precio: 3990, pagina: '/packs/pack-cuanta-lana-necesito.html' },
    'pack-caminos-de-mesa-a-crochet': { slug: 'pack-caminos-de-mesa-a-crochet', titulo: 'Pack digital: Caminos de mesa a crochet', precio: 3990, pagina: '/packs/pack-caminos-de-mesa-a-crochet.html' },
    'pack-chales-a-crochet': { slug: 'pack-chales-a-crochet', titulo: 'Pack digital: Chales a crochet', precio: 3990, pagina: '/packs/pack-chales-a-crochet.html' },
    'pack-canastas-a-crochet': { slug: 'pack-canastas-a-crochet', titulo: 'Pack digital: Canastas a crochet', precio: 3990, pagina: '/packs/pack-canastas-a-crochet.html' },
    'pack-tapetes-a-crochet': { slug: 'pack-tapetes-a-crochet', titulo: 'Pack digital: Tapetes a crochet', precio: 3990, pagina: '/packs/pack-tapetes-a-crochet.html' },
    'pack-monederos-a-crochet': { slug: 'pack-monederos-a-crochet', titulo: 'Pack digital: Monederos a crochet', precio: 3990, pagina: '/packs/pack-monederos-a-crochet.html' },
    'pack-zapatitos-de-bebe-a-crochet': { slug: 'pack-zapatitos-de-bebe-a-crochet', titulo: 'Pack digital: Zapatitos de bebé a crochet', precio: 3990, pagina: '/packs/pack-zapatitos-de-bebe-a-crochet.html' },
    'pack-faldas-a-crochet': { slug: 'pack-faldas-a-crochet', titulo: 'Pack digital: Faldas a crochet', precio: 3990, pagina: '/packs/pack-faldas-a-crochet.html' },
    'pack-chalecos-a-crochet': { slug: 'pack-chalecos-a-crochet', titulo: 'Pack digital: Chalecos a crochet', precio: 3990, pagina: '/packs/pack-chalecos-a-crochet.html' },
    'pack-cojines-a-crochet': { slug: 'pack-cojines-a-crochet', titulo: 'Pack digital: Fundas de cojín a crochet', precio: 3990, pagina: '/packs/pack-cojines-a-crochet.html' },
    'pack-flores-a-crochet': { slug: 'pack-flores-a-crochet', titulo: 'Pack digital: Flores a crochet', precio: 3990, pagina: '/packs/pack-flores-a-crochet.html' },
    'pack-crop-tops-a-crochet': { slug: 'pack-crop-tops-a-crochet', titulo: 'Pack digital: Crop tops a crochet', precio: 3990, pagina: '/packs/pack-crop-tops-a-crochet.html' },
    'pack-cuellos-a-crochet': { slug: 'pack-cuellos-a-crochet', titulo: 'Pack digital: Cuellos a crochet', precio: 3990, pagina: '/packs/pack-cuellos-a-crochet.html' },
    'pack-bucket-hats-a-crochet': { slug: 'pack-bucket-hats-a-crochet', titulo: 'Pack digital: Bucket hats a crochet', precio: 3990, pagina: '/packs/pack-bucket-hats-a-crochet.html' },
    'pack-llaveros-a-crochet': { slug: 'pack-llaveros-a-crochet', titulo: 'Pack digital: Llaveros a crochet', precio: 3990, pagina: '/packs/pack-llaveros-a-crochet.html' },
    'pack-agujas-y-ganchillos': { slug: 'pack-agujas-y-ganchillos', titulo: 'Pack digital: Agujas y ganchillos', precio: 3990, pagina: '/packs/pack-agujas-y-ganchillos.html' },
    'pack-bolsos-a-crochet': { slug: 'pack-bolsos-a-crochet', titulo: 'Pack digital: Bolsos a crochet', precio: 3990, pagina: '/packs/pack-bolsos-a-crochet.html' },
    'pack-granny-squares-a-crochet': { slug: 'pack-granny-squares-a-crochet', titulo: 'Pack digital: Granny squares a crochet', precio: 3990, pagina: '/packs/pack-granny-squares-a-crochet.html' },
    'pack-mantas-a-crochet': { slug: 'pack-mantas-a-crochet', titulo: 'Pack digital: Mantas a crochet', precio: 3990, pagina: '/packs/pack-mantas-a-crochet.html' },
    'pack-cuidado-de-tejidos': { slug: 'pack-cuidado-de-tejidos', titulo: 'Pack digital: Cuidado de tejidos', precio: 3990, pagina: '/packs/pack-cuidado-de-tejidos.html' },
    'pack-gorros-a-crochet': { slug: 'pack-gorros-a-crochet', titulo: 'Pack digital: Gorros a crochet', precio: 3990, pagina: '/packs/pack-gorros-a-crochet.html' },
    'pack-puntos-de-crochet': { slug: 'pack-puntos-de-crochet', titulo: 'Pack digital: Puntos de crochet', precio: 3990, pagina: '/packs/pack-puntos-de-crochet.html' },
    'pack-bufandas-a-crochet': { slug: 'pack-bufandas-a-crochet', titulo: 'Pack digital: Bufandas a crochet', precio: 3990, pagina: '/packs/pack-bufandas-a-crochet.html' },
    'pack-amigurumis-a-crochet': { slug: 'pack-amigurumis-a-crochet', titulo: 'Pack digital: Amigurumis a crochet', precio: 3990, pagina: '/packs/pack-amigurumis-a-crochet.html' },
    'pack-guia-de-lanas-e-hilos': { slug: 'pack-guia-de-lanas-e-hilos', titulo: 'Pack digital: Guía de lanas e hilos', precio: 3990, pagina: '/packs/pack-guia-de-lanas-e-hilos.html' },
    'pack-ponchos-a-crochet': { slug: 'pack-ponchos-a-crochet', titulo: 'Pack digital: Ponchos a crochet', precio: 3990, pagina: '/packs/pack-ponchos-a-crochet.html' },
    'pack-sueteres-a-crochet': { slug: 'pack-sueteres-a-crochet', titulo: 'Pack digital: Suéteres a crochet', precio: 3990, pagina: '/packs/pack-sueteres-a-crochet.html' },
    'pack-calcetines-a-crochet': { slug: 'pack-calcetines-a-crochet', titulo: 'Pack digital: Calcetines a crochet', precio: 3990, pagina: '/packs/pack-calcetines-a-crochet.html' },
    'pack-pantuflas-a-crochet': { slug: 'pack-pantuflas-a-crochet', titulo: 'Pack digital: Pantuflas a crochet', precio: 3990, pagina: '/packs/pack-pantuflas-a-crochet.html' },
    'pack-vestidos-a-crochet': { slug: 'pack-vestidos-a-crochet', titulo: 'Pack digital: Vestidos a crochet', precio: 3990, pagina: '/packs/pack-vestidos-a-crochet.html' },
    'pack-tops-a-crochet': { slug: 'pack-tops-a-crochet', titulo: 'Pack digital: Tops a crochet', precio: 3990, pagina: '/packs/pack-tops-a-crochet.html' },
    'pack-bikinis-a-crochet': { slug: 'pack-bikinis-a-crochet', titulo: 'Pack digital: Bikinis a crochet', precio: 3990, pagina: '/packs/pack-bikinis-a-crochet.html' },
    'pack-guantes-a-crochet': { slug: 'pack-guantes-a-crochet', titulo: 'Pack digital: Guantes a crochet', precio: 3990, pagina: '/packs/pack-guantes-a-crochet.html' },
    'pack-diademas-a-crochet': { slug: 'pack-diademas-a-crochet', titulo: 'Pack digital: Diademas a crochet', precio: 3990, pagina: '/packs/pack-diademas-a-crochet.html' },
    'pack-cobijas-de-bebe-a-crochet': { slug: 'pack-cobijas-de-bebe-a-crochet', titulo: 'Pack digital: Cobijas de bebé a crochet', precio: 3990, pagina: '/packs/pack-cobijas-de-bebe-a-crochet.html' },
    'pack-posavasos-a-crochet': { slug: 'pack-posavasos-a-crochet', titulo: 'Pack digital: Posavasos a crochet', precio: 3990, pagina: '/packs/pack-posavasos-a-crochet.html' },
    'pack-agarraderas-a-crochet': { slug: 'pack-agarraderas-a-crochet', titulo: 'Pack digital: Agarraderas a crochet', precio: 3990, pagina: '/packs/pack-agarraderas-a-crochet.html' },
    'pack-maceteros-colgantes-a-crochet': { slug: 'pack-maceteros-colgantes-a-crochet', titulo: 'Pack digital: Maceteros colgantes a crochet', precio: 3990, pagina: '/packs/pack-maceteros-colgantes-a-crochet.html' },
    'pack-mandalas-a-crochet': { slug: 'pack-mandalas-a-crochet', titulo: 'Pack digital: Mandalas a crochet', precio: 3990, pagina: '/packs/pack-mandalas-a-crochet.html' },
    'pack-alfombras-a-crochet': { slug: 'pack-alfombras-a-crochet', titulo: 'Pack digital: Alfombras a crochet', precio: 3990, pagina: '/packs/pack-alfombras-a-crochet.html' },
    'pack-adornos-navidenos-a-crochet': { slug: 'pack-adornos-navidenos-a-crochet', titulo: 'Pack digital: Adornos navideños a crochet', precio: 3990, pagina: '/packs/pack-adornos-navidenos-a-crochet.html' },
    'pack-ropa-para-perro-a-crochet': { slug: 'pack-ropa-para-perro-a-crochet', titulo: 'Pack digital: Ropa para perro a crochet', precio: 3990, pagina: '/packs/pack-ropa-para-perro-a-crochet.html' },
    'pack-boinas-a-crochet': { slug: 'pack-boinas-a-crochet', titulo: 'Pack digital: Boinas a crochet', precio: 3990, pagina: '/packs/pack-boinas-a-crochet.html' },
    'pack-puntillas-y-orillas-a-crochet': { slug: 'pack-puntillas-y-orillas-a-crochet', titulo: 'Pack digital: Puntillas y orillas a crochet', precio: 3990, pagina: '/packs/pack-puntillas-y-orillas-a-crochet.html' },
    'pack-corazones-a-crochet': { slug: 'pack-corazones-a-crochet', titulo: 'Pack digital: Corazones a crochet', precio: 3990, pagina: '/packs/pack-corazones-a-crochet.html' },
    'pack-colets-a-crochet': { slug: 'pack-colets-a-crochet', titulo: 'Pack digital: Colets a crochet', precio: 3990, pagina: '/packs/pack-colets-a-crochet.html' },
    'pack-individuales-a-crochet': { slug: 'pack-individuales-a-crochet', titulo: 'Pack digital: Individuales a crochet', precio: 3990, pagina: '/packs/pack-individuales-a-crochet.html' },
    'pack-munecas-a-crochet': { slug: 'pack-munecas-a-crochet', titulo: 'Pack digital: Muñecas a crochet', precio: 3990, pagina: '/packs/pack-munecas-a-crochet.html' },
    'pack-ramos-de-flores-a-crochet': { slug: 'pack-ramos-de-flores-a-crochet', titulo: 'Pack digital: Ramos de flores a crochet', precio: 3990, pagina: '/packs/pack-ramos-de-flores-a-crochet.html' },
    'pack-estuches-a-crochet': { slug: 'pack-estuches-a-crochet', titulo: 'Pack digital: Estuches a crochet', precio: 3990, pagina: '/packs/pack-estuches-a-crochet.html' },
    'pack-mariposas-a-crochet': { slug: 'pack-mariposas-a-crochet', titulo: 'Pack digital: Mariposas a crochet', precio: 3990, pagina: '/packs/pack-mariposas-a-crochet.html' },
    'pack-poleras-a-crochet': { slug: 'pack-poleras-a-crochet', titulo: 'Pack digital: Poleras a crochet', precio: 3990, pagina: '/packs/pack-poleras-a-crochet.html' },
    'pack-puntos-a-palillo': { slug: 'pack-puntos-a-palillo', titulo: 'Pack digital: Puntos a palillo', precio: 3990, pagina: '/packs/pack-puntos-a-palillo.html' },
    'pack-macrame-para-principiantes': { slug: 'pack-macrame-para-principiantes', titulo: 'Pack digital: Macramé para principiantes', precio: 3990, pagina: '/packs/pack-macrame-para-principiantes.html' },
    'pack-chalecos-a-palillo': { slug: 'pack-chalecos-a-palillo', titulo: 'Pack digital: Chalecos a palillo', precio: 3990, pagina: '/packs/pack-chalecos-a-palillo.html' },
    'pack-telar-para-principiantes': { slug: 'pack-telar-para-principiantes', titulo: 'Pack digital: Telar para principiantes', precio: 3990, pagina: '/packs/pack-telar-para-principiantes.html' },
    'pack-puntos-calados-a-crochet': { slug: 'pack-puntos-calados-a-crochet', titulo: 'Pack digital: Puntos calados a crochet', precio: 3990, pagina: '/packs/pack-puntos-calados-a-crochet.html' },
    'pack-manteles-a-crochet': { slug: 'pack-manteles-a-crochet', titulo: 'Pack digital: Manteles a crochet', precio: 3990, pagina: '/packs/pack-manteles-a-crochet.html' },
    'pack-cuellos-a-palillo': { slug: 'pack-cuellos-a-palillo', titulo: 'Pack digital: Cuellos a palillo', precio: 3990, pagina: '/packs/pack-cuellos-a-palillo.html' },
    'pack-crochet-tunecino': { slug: 'pack-crochet-tunecino', titulo: 'Pack digital: Crochet tunecino', precio: 3990, pagina: '/packs/pack-crochet-tunecino.html' }
  };
  var IMAGEN = {};
  var memoria = [];
  var catalogo = null;

  function leer() {
    try {
      var v = JSON.parse(window.localStorage.getItem(CLAVE) || '[]');
      return Array.isArray(v) ? v : [];
    } catch (e) { return memoria.slice(); }
  }
  function guardar(lista) {
    memoria = lista.slice();
    try { window.localStorage.setItem(CLAVE, JSON.stringify(lista)); } catch (e) { /* sin almacenamiento */ }
    contador();
  }
  function agregar(slug) { var l = leer(); if (l.indexOf(slug) === -1) l.push(slug); guardar(l); }
  function quitar(slug) { guardar(leer().filter(function (s) { return s !== slug; })); }
  function usd(n) { return 'US$ ' + Number(n).toFixed(2).replace('.', ','); }
  function clp(n) { return '$' + Number(n).toLocaleString('es-CL'); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function contador() {
    var n = leer().length;
    document.querySelectorAll('[data-carrito-cantidad]').forEach(function (el) { el.textContent = n; });
  }

  var precios = null;
  function cargarCatalogo() {
    if (catalogo) return Promise.resolve(catalogo);
    return fetch('/api/packs', { headers: { Accept: 'application/json' } })
      .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
      .then(function (d) {
        catalogo = {};
        d.packs.forEach(function (p) { catalogo[p.slug] = p; });
        precios = d.precios || null;
        return catalogo;
      })
      .catch(function () { catalogo = Object.assign({}, RESPALDO); return catalogo; });
  }

  // Mantiene el precio de los datos estructurados igual al que se muestra en la página del pack.
  function preciosParaBuscadores(lista) {
    document.querySelectorAll('script[type="application/ld+json"]').forEach(function (s) {
      if (s.textContent.indexOf('"Offer"') === -1) return;
      try {
        var d = JSON.parse(s.textContent), cambio = false;
        (d['@graph'] || [d]).forEach(function (x) {
          var o = x && x.offers, m = o && /\/packs\/([a-z0-9-]+)\.html$/.exec(o.url || '');
          if (m && lista[m[1]] && o.price !== lista[m[1]]) { o.price = lista[m[1]]; cambio = true; }
        });
        if (cambio) s.textContent = JSON.stringify(d);
      } catch (e) { /* se deja el dato original */ }
    });
  }

  function actualizarPrecios() {
    var els = document.querySelectorAll('[data-precio-pack]');
    var desde = document.querySelectorAll('[data-precio-desde]');
    if (!els.length && !desde.length) return;
    cargarCatalogo().then(function (cat) {
      var lista = precios;
      if (!lista) { lista = {}; Object.keys(cat).forEach(function (s) { lista[s] = cat[s].precio; }); }
      els.forEach(function (el) {
        var n = lista[el.getAttribute('data-precio-pack')];
        if (n) el.textContent = clp(n);
      });
      var valores = Object.keys(lista).map(function (s) { return lista[s]; });
      if (valores.length) desde.forEach(function (el) { el.textContent = clp(Math.min.apply(null, valores)); });
      preciosParaBuscadores(lista);
    });
  }

  function botones() {
    document.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-agregar-pack], [data-comprar-pack]');
      if (!b) return;
      ev.preventDefault();
      var slug = b.getAttribute('data-agregar-pack') || b.getAttribute('data-comprar-pack');
      agregar(slug);
      if (b.hasAttribute('data-comprar-pack')) {
        window.location.href = '/packs/carrito.html';
        return;
      }
      var aviso = b.closest('.pk-acciones') && b.closest('.pk-acciones').nextElementSibling;
      if (aviso && aviso.classList.contains('pk-aviso')) {
        aviso.innerHTML = 'Agregado a tu carrito. <a href="/packs/carrito.html">Ir a pagar</a>';
      }
      b.textContent = 'Agregado ✓';
    });
  }

  // ---------- Página del carrito ----------
  function paginaCarrito(raiz) {
    var lista = raiz.querySelector('#pk-items');
    var total = raiz.querySelector('#pk-total');
    var form = raiz.querySelector('#pk-form');
    var errorBox = raiz.querySelector('#pk-error');
    var boton = raiz.querySelector('#pk-pagar');
    var paypal = raiz.querySelectorAll('[data-paypal]');
    var dolar = 0;

    // PayPal solo aparece cuando está configurado en el servidor.
    if (paypal.length) {
      fetch('/api/config').then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
        .then(function (c) { if (c.paypal && c.pp_dolar) { dolar = c.pp_dolar; paypal.forEach(function (el) { el.hidden = false; }); pintar(); } })
        .catch(function () { /* queda oculto */ });
    }

    function pintar() {
      cargarCatalogo().then(function (cat) {
        var items = leer().filter(function (s) { return cat[s]; });
        if (items.length !== leer().length) guardar(items);
        if (!items.length) {
          lista.innerHTML = '<div class="pk-vacio"><p>Tu carrito está vacío.</p><a class="btn btn-outline" href="/packs/">Ver packs digitales</a></div>';
          total.textContent = clp(0);
          boton.disabled = true;
          return;
        }
        boton.disabled = false;
        var suma = 0, centavos = 0;
        lista.innerHTML = items.map(function (s) {
          var p = cat[s]; suma += p.precio;
          if (dolar) centavos += Math.round(p.precio * 100 / dolar);
          return '<div class="pk-item"><img src="' + (IMAGEN[s] || '/assets/img/packs/' + s + '-portada.webp') + '" alt="" width="72" height="72">' +
            '<div><h3><a href="' + esc(p.pagina || '/packs/') + '">' + esc(p.titulo) + '</a></h3><button type="button" class="pk-quitar" data-quitar="' + esc(s) + '">Quitar</button></div>' +
            '<strong>' + clp(p.precio) + '</strong></div>';
        }).join('');
        total.textContent = clp(suma);
        if (dolar) raiz.querySelectorAll('[data-usd]').forEach(function (el) { el.textContent = usd(centavos / 100); });
      });
    }

    lista.addEventListener('click', function (ev) {
      var q = ev.target.closest('[data-quitar]');
      if (q) { quitar(q.getAttribute('data-quitar')); pintar(); }
    });

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      errorBox.hidden = true;
      form.querySelectorAll('[aria-invalid]').forEach(function (c) { c.removeAttribute('aria-invalid'); });
      var datos = new FormData(form);
      var email = String(datos.get('email') || '').trim();
      if (String(datos.get('nombre') || '').trim().length < 2) return mostrarError('Escribe tu nombre.', 'nombre');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return mostrarError('Escribe tu correo electrónico completo.', 'email');
      if (email.toLowerCase() !== String(datos.get('email2') || '').trim().toLowerCase()) {
        return mostrarError('Los correos no coinciden. Revísalos: ahí te enviamos tu enlace.', 'email2');
      }
      if (!datos.get('metodo')) return mostrarError('Elige un medio de pago.');
      if (!datos.get('acepto')) return mostrarError('Debes aceptar las condiciones de compra digital.');
      boton.disabled = true;
      boton.textContent = 'Conectando con el medio de pago…';
      fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: leer(), nombre: datos.get('nombre'), email: email, metodo: datos.get('metodo') })
      })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
        .then(function (res) {
          if (!res.ok || !res.d.url) throw new Error(res.d.error || 'No pudimos iniciar el pago.');
          window.location.href = res.d.url;
        })
        .catch(function (e) {
          mostrarError(e.message && e.message !== 'Failed to fetch' ? e.message : 'No pudimos conectar. Revisa tu conexión e inténtalo de nuevo.');
          boton.disabled = false;
          boton.textContent = 'Ir a pagar';
        });
    });

    // Si falta un dato, el aviso se pone debajo de ese campo y la página va hasta él; si no, queda sobre el botón.
    function mostrarError(m, nombreCampo) {
      var campo = nombreCampo && form.elements[nombreCampo];
      errorBox.textContent = m;
      errorBox.hidden = false;
      if (campo) {
        campo.after(errorBox);
        campo.setAttribute('aria-invalid', 'true');
        campo.focus({ preventScroll: true });
        campo.scrollIntoView({ block: 'center' });
      } else {
        boton.before(errorBox);
      }
    }
    pintar();
  }

  // ---------- Página de gracias / descarga ----------
  function paginaGracias(raiz) {
    var q = new URLSearchParams(window.location.search);
    var pedido = q.get('pedido'); var k = q.get('k');
    var caja = raiz.querySelector('#pk-resultado');
    var intentos = 0;
    if (!pedido || !k) {
      caja.innerHTML = '<h2>No encontramos tu pedido</h2><p>Abre el enlace completo que recibiste o escríbenos por WhatsApp al +56 9 2813 3801.</p>';
      return;
    }
    function consultar() {
      fetch('/api/pedido?pedido=' + encodeURIComponent(pedido) + '&k=' + encodeURIComponent(k))
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
        .then(function (res) {
          if (!res.ok) throw new Error(res.d.error || 'Pedido no encontrado.');
          var d = res.d;
          if (d.estado === 'pagado') {
            guardar(leer().filter(function (s) { return !d.items.some(function (i) { return i.slug === s; }); }));
            caja.innerHTML = '<h2>¡Pago confirmado!</h2><p>Pedido <strong>' + esc(d.id) + '</strong> · ' + (d.total_usd ? usd(d.total_usd) : clp(d.total)) + '</p>' +
              '<div class="pk-descargas">' + d.descargas.map(function (x) {
                return '<a class="btn btn-primario" href="' + esc(x.url) + '">Descargar ' + esc(x.titulo) + ' (PDF)</a>';
              }).join('') + '</div>' +
              '<p class="pk-aviso">Guarda esta página en tus favoritos: el enlace funciona hasta el ' + new Date(d.expira).toLocaleDateString('es-CL') +
              ' y te quedan ' + d.descargas_restantes + ' descargas.</p>' +
              '<p><button type="button" class="btn btn-outline btn-sm" id="pk-copiar">Copiar enlace de esta página</button></p>';
            var c = document.getElementById('pk-copiar');
            if (c) c.addEventListener('click', function () {
              (navigator.clipboard ? navigator.clipboard.writeText(window.location.href) : Promise.reject())
                .then(function () { c.textContent = 'Enlace copiado ✓'; })
                .catch(function () { c.textContent = 'Copia la dirección de tu navegador'; });
            });
            return;
          }
          if (d.estado === 'pendiente' && intentos < 45) {
            intentos++;
            caja.innerHTML = '<div class="pk-cargando" aria-hidden="true"></div><h2>Estamos confirmando tu pago…</h2><p>Esto suele tardar unos segundos. No cierres esta página.</p>';
            setTimeout(consultar, 4000);
            return;
          }
          if (d.estado === 'rechazado' || d.estado === 'error') {
            caja.innerHTML = '<h2>El pago no se completó</h2><p>No se realizó ningún cobro por este pedido. Puedes intentarlo de nuevo con otro medio de pago.</p><p><a class="btn btn-primario" href="/packs/carrito.html">Volver al carrito</a></p>';
            return;
          }
          caja.innerHTML = '<h2>Tu pago está en revisión</h2><p>Aún no recibimos la confirmación del medio de pago. Si ya pagaste, escríbenos por WhatsApp al <a href="https://wa.me/56928133801">+56 9 2813 3801</a> con tu número de pedido <strong>' + esc(d.id) + '</strong> y te enviamos tu pack.</p>';
        })
        .catch(function (e) {
          caja.innerHTML = '<h2>No pudimos cargar tu pedido</h2><p>' + esc(e.message || '') + ' Escríbenos por WhatsApp al +56 9 2813 3801 y te ayudamos.</p>';
        });
    }
    consultar();
  }

  // ---------- Mensaje emergente en artículos con pack ----------
  // Aparece tras X segundos de lectura con la pestaña visible (X se define en el panel admin).
  var DIAS_SILENCIO = 3;
  function guardado(tipo, clave, valor) {
    try {
      var st = window[tipo];
      if (valor === undefined) return st.getItem(clave);
      st.setItem(clave, valor);
    } catch (e) { return null; }
  }
  function evento(nombre, slug) {
    try { if (typeof window.gtag === 'function') window.gtag('event', nombre, { pack: slug }); } catch (e) { /* sin analítica */ }
  }

  function mensajeEmergente() {
    var origen = document.querySelector('.pk-promo [data-comprar-pack]');
    if (!origen) return;
    var slug = origen.getAttribute('data-comprar-pack');
    if (leer().indexOf(slug) !== -1) return;
    if (guardado('sessionStorage', 'vl_popup_visto_' + slug)) return;
    var cerrado = Number(guardado('localStorage', 'vl_popup_cerrado_' + slug) || 0);
    if (cerrado && Date.now() - cerrado < DIAS_SILENCIO * 86400000) return;

    var config = fetch('/api/config').then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
      .catch(function () { return { popup_activo: true, popup_segundos: 20 }; });
    Promise.all([config, fetch('/api/packs').then(function (r) { if (!r.ok) throw new Error(); return r.json(); })])
      .then(function (res) {
        var cfg = res[0];
        var pack = res[1].packs.filter(function (x) { return x.slug === slug; })[0];
        if (!cfg.popup_activo || !pack) return;
        var segundos = Math.max(5, Number(cfg.popup_segundos) || 20), visto = 0;
        var reloj = setInterval(function () {
          if (document.visibilityState !== 'visible') return;
          if (++visto < segundos) return;
          clearInterval(reloj);
          if (leer().indexOf(slug) === -1) mostrar(pack);
        }, 1000);
      })
      .catch(function () { /* sin API no se muestra nada */ });
  }

  function mostrar(pack) {
    guardado('sessionStorage', 'vl_popup_visto_' + pack.slug, '1');
    var anterior = document.activeElement;
    var fondo = document.createElement('div');
    fondo.className = 'pk-modal-fondo';
    fondo.innerHTML =
      '<div class="pk-modal" role="dialog" aria-modal="true" aria-labelledby="pk-modal-titulo">' +
        '<button type="button" class="pk-modal-cerrar" aria-label="Cerrar">×</button>' +
        '<img src="/assets/img/packs/' + esc(pack.slug) + '-portada.webp" alt="" width="140" height="198">' +
        '<div>' +
          '<span class="pk-etiqueta">Pack digital en PDF</span>' +
          '<h2 id="pk-modal-titulo">¿Te está gustando esta guía? Llévate el pack completo</h2>' +
          '<p><strong>' + esc(pack.titulo) + '</strong></p>' +
          '<p>' + esc(pack.descripcion || '') + '</p>' +
          '<p class="pk-precio">' + clp(pack.precio) + ' <small>pago único</small></p>' +
          '<div class="pk-acciones">' +
            '<button type="button" class="btn" data-comprar-pack="' + esc(pack.slug) + '">Comprar ahora</button>' +
            '<a class="btn btn-outline" href="' + esc(pack.pagina || '/packs/') + '">Ver qué incluye</a>' +
          '</div>' +
          '<button type="button" class="pk-modal-no">No, gracias</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(fondo);
    document.body.classList.add('pk-modal-abierto');
    evento('popup_pack_visto', pack.slug);
    requestAnimationFrame(function () { fondo.classList.add('visible'); });
    fondo.querySelector('.pk-modal-cerrar').focus();

    function cerrar(recordar) {
      if (recordar) guardado('localStorage', 'vl_popup_cerrado_' + pack.slug, String(Date.now()));
      document.removeEventListener('keydown', teclas);
      document.body.classList.remove('pk-modal-abierto');
      fondo.remove();
      if (anterior && anterior.focus) anterior.focus();
    }
    function teclas(ev) {
      if (ev.key === 'Escape') { cerrar(true); return; }
      if (ev.key === 'Tab') { // mantener el foco dentro del mensaje
        var f = fondo.querySelectorAll('button, a[href]');
        var primero = f[0], ultimo = f[f.length - 1];
        if (ev.shiftKey && document.activeElement === primero) { ev.preventDefault(); ultimo.focus(); }
        else if (!ev.shiftKey && document.activeElement === ultimo) { ev.preventDefault(); primero.focus(); }
      }
    }
    document.addEventListener('keydown', teclas);
    fondo.addEventListener('click', function (ev) {
      if (ev.target === fondo || ev.target.closest('.pk-modal-cerrar, .pk-modal-no')) { cerrar(true); return; }
      if (ev.target.closest('[data-comprar-pack]')) evento('popup_pack_compra', pack.slug);
      if (ev.target.closest('a.btn-outline')) evento('popup_pack_detalle', pack.slug);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    contador();
    botones();
    actualizarPrecios();
    var c = document.getElementById('pk-carrito');
    if (c) paginaCarrito(c);
    var g = document.getElementById('pk-gracias');
    if (g) paginaGracias(g);
    mensajeEmergente();
  });
})();
