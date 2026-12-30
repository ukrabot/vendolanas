/**
 * VendoLanas.cl — Worker de Cloudflare
 *
 * Sirve el sitio estático (binding ASSETS) y agrega una pequeña API para vender
 * packs digitales con Mercado Pago (Checkout Pro), Flow y PayPal, entregar las descargas
 * de forma protegida y alimentar el panel de administración.
 *
 * Los PDF de los packs NO están en el repositorio (es público): se suben desde
 * /admin/ → Packs y quedan guardados en la base de datos D1.
 *
 * Secrets (Cloudflare → Worker → Settings → Variables and Secrets):
 *   MP_ACCESS_TOKEN      Access Token de Mercado Pago
 *   FLOW_API_KEY         API Key de Flow
 *   FLOW_SECRET_KEY      Secret Key de Flow
 *   PAYPAL_CLIENT_ID     Client ID de la app de PayPal (Live)
 *   PAYPAL_SECRET        Secret de la app de PayPal (Live)
 *   ADMIN_PASSWORD       Contraseña del panel /admin/
 *   MP_WEBHOOK_SECRET    (opcional) clave secreta de webhooks de Mercado Pago
 *   RESEND_API_KEY       (opcional) para enviar el enlace por correo
 * Variables (wrangler.jsonc → vars):
 *   FLOW_API_URL, MP_API_URL, PAYPAL_API_URL, EMAIL_FROM
 */

const MAX_DESCARGAS = 15;
const TROZO_BYTES = 500000;           // tamaño de cada parte del PDF en D1
const MAX_ARCHIVO_BYTES = 20000000;   // 20 MB por pack
const DIAS_VIGENCIA = 60;
// Videos de Instagram (portada y /videos.html). Se cargan con un token de sincronización:
// en el repositorio solo está su SHA-256, nunca el token.
const IG_SYNC_HASH = 'ab9362effdb0885fbe7e6cdedf0eb4bea01cc75bcd238dd8102d97b3446d76d1';
const IG_MAX_VIDEOS = 12;
const IG_ARCHIVOS = { 'hero.mp4': 'video/mp4', 'hero.webp': 'image/webp' };
const IG_MAX_ARCHIVO = 8000000;
const SESION_HORAS = 12;

// Ajustes editables desde el panel (mensaje emergente de los artículos).
// pp_dolar: pesos por dólar que se usan para cobrar con PayPal, que no acepta pesos chilenos.
// popup_*: mensaje de packs en los artículos. ig_*: mensaje "Síguenos en Instagram" en la portada y las fichas de producto.
const AJUSTES_INICIALES = { popup_activo: 1, popup_segundos: 20, ig_activo: 1, ig_segundos: 20, ig_dias: 7, pp_dolar: 1000 };

// Packs iniciales. El panel admin puede cambiar título, precio y estado.
const PACKS_INICIALES = [
  {
    slug: 'pack-aros-a-crochet',
    titulo: 'Pack digital: Aros a crochet',
    descripcion: '12 diseños de aros paso a paso, guía de armado, paletas de color, calculadora de costos y tarjetas imprimibles. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-aros-a-crochet.pdf',
    pagina: '/packs/pack-aros-a-crochet.html',
  },
  {
    slug: 'pack-cortinas-a-crochet',
    titulo: 'Pack digital: Cortinas a crochet',
    descripcion: '9 diseños de cortinas con gráficos de filet, calculadora de medidas y de hilo, guía para colgar y lavar, y planificador imprimible. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-cortinas-a-crochet.pdf',
    pagina: '/packs/pack-cortinas-a-crochet.html',
  },
  {
    slug: 'pack-cuanta-lana-necesito',
    titulo: 'Pack digital: Cuánta lana necesito',
    descripcion: 'Tablas de lana por proyecto y talla, conversión de metros a ovillos para cada línea, factores por punto y planillas imprimibles. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-cuanta-lana-necesito.pdf',
    pagina: '/packs/pack-cuanta-lana-necesito.html',
  },
  {
    slug: 'pack-caminos-de-mesa-a-crochet',
    titulo: 'Pack digital: Caminos de mesa a crochet',
    descripcion: '8 diseños de caminos de mesa con 3 gráficos de filet, medidas para cada mesa, hilo y costo por tamaño, bordes, flecos y planificador. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-caminos-de-mesa-a-crochet.pdf',
    pagina: '/packs/pack-caminos-de-mesa-a-crochet.html',
  },
  {
    slug: 'pack-chales-a-crochet',
    titulo: 'Pack digital: Chales a crochet',
    descripcion: '6 diseños de chales (triangular, semicircular y estola), tabla de puntos por vuelta, hilo y costo por tamaño, bordes, flecos y bloqueo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-chales-a-crochet.pdf',
    pagina: '/packs/pack-chales-a-crochet.html',
  },
  {
    slug: 'pack-canastas-a-crochet',
    titulo: 'Pack digital: Canastas a crochet',
    descripcion: '6 diseños de canastas (redonda, ovalada, rectangular, con tapa, set apilable y cubremaceta), base vuelta por vuelta, trapillo y costo por tamaño. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-canastas-a-crochet.pdf',
    pagina: '/packs/pack-canastas-a-crochet.html',
  },
  {
    slug: 'pack-tapetes-a-crochet',
    titulo: 'Pack digital: Tapetes a crochet',
    descripcion: '7 diseños de tapetes con los puntos de cada vuelta (liso, malla y rayos, ovalado, posavasos, granny, trapillo y navideño), hilo y costo por tamaño. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-tapetes-a-crochet.pdf',
    pagina: '/packs/pack-tapetes-a-crochet.html',
  },
  {
    slug: 'pack-monederos-a-crochet',
    titulo: 'Pack digital: Monederos a crochet',
    descripcion: '8 diseños de monederos con los puntos contados (clásico, redondo, sandía, llavero, con boquilla, tarjetero, para celular y de trapillo), cierres, forro y costo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-monederos-a-crochet.pdf',
    pagina: '/packs/pack-monederos-a-crochet.html',
  },
  {
    slug: 'pack-zapatitos-de-bebe-a-crochet',
    titulo: 'Pack digital: Zapatitos de bebé a crochet',
    descripcion: '7 diseños de zapatitos en 5 tallas con los puntos contados (clásico, merceditas, botita, zapatilla, sandalia, conejito y escarpín) y un gorrito a juego. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-zapatitos-de-bebe-a-crochet.pdf',
    pagina: '/packs/pack-zapatitos-de-bebe-a-crochet.html',
  },
  {
    slug: 'pack-faldas-a-crochet',
    titulo: 'Pack digital: Faldas a crochet',
    descripcion: '7 diseños de faldas en tallas S a XXL con los puntos contados (evasé, recta con elástico, pareo, abanicos, granny, con volantes y de niña), hilo y costo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-faldas-a-crochet.pdf',
    pagina: '/packs/pack-faldas-a-crochet.html',
  },
  {
    slug: 'pack-chalecos-a-crochet',
    titulo: 'Pack digital: Chalecos a crochet',
    descripcion: '7 diseños de chalecos en tallas S a XXL con los puntos contados (abierto, escote V, granny, largo con bolsillos, boho, corto con botones y de niños), hilo y costo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-chalecos-a-crochet.pdf',
    pagina: '/packs/pack-chalecos-a-crochet.html',
  },
  {
    slug: 'pack-cojines-a-crochet',
    titulo: 'Pack digital: Fundas de cojín a crochet',
    descripcion: '7 diseños de fundas de cojín en 4 medidas con los puntos contados (lisa, a rayas, granny gigante, de cuadritos, canasto, redonda y de lunares), cierres, hilo y costo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-cojines-a-crochet.pdf',
    pagina: '/packs/pack-cojines-a-crochet.html',
  },
  {
    slug: 'pack-flores-a-crochet',
    titulo: 'Pack digital: Flores a crochet',
    descripcion: '10 flores punto por punto (margarita, rosas, girasol, amapola, clavel, flor de Pascua, tulipán, lavanda y más), hojas, tallos, cómo endurecerlas y 8 proyectos. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-flores-a-crochet.pdf',
    pagina: '/packs/pack-flores-a-crochet.html',
  },
  {
    slug: 'pack-crop-tops-a-crochet',
    titulo: 'Pack digital: Crop tops a crochet',
    descripcion: '7 diseños de crop tops en tallas S a XXL con los puntos contados (clásico de tirantes, bralette, granny, manga corta, strapless, anudado y halter), forro, hilo y costo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-crop-tops-a-crochet.pdf',
    pagina: '/packs/pack-crop-tops-a-crochet.html',
  },
  {
    slug: 'pack-cuellos-a-crochet',
    titulo: 'Pack digital: Cuellos a crochet',
    descripcion: '7 diseños de cuellos de niño a talla XL con los puntos contados (clásico, canalé, infinito calado, canasta, con botones, capelina y bandana), lana y costo por talla. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-cuellos-a-crochet.pdf',
    pagina: '/packs/pack-cuellos-a-crochet.html',
  },
  {
    slug: 'pack-bucket-hats-a-crochet',
    titulo: 'Pack digital: Bucket hats a crochet',
    descripcion: '7 sombreros de pescador de niño a talla L con los puntos contados (clásico, a cuadros, granny, calado, reversible, de ala ancha y osito), hilo y costo por talla. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-bucket-hats-a-crochet.pdf',
    pagina: '/packs/pack-bucket-hats-a-crochet.html',
  },
  {
    slug: 'pack-llaveros-a-crochet',
    titulo: 'Pack digital: Llaveros a crochet',
    descripcion: '10 llaveros escritos vuelta por vuelta (corazón en 3 tamaños, dona, palta, cactus, abejita, pollito, gatito, copihue, cinta y portalabial), cómo fijar la argolla, hilo y precio de venta. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-llaveros-a-crochet.pdf',
    pagina: '/packs/pack-llaveros-a-crochet.html',
  },
  {
    slug: 'pack-agujas-y-ganchillos',
    titulo: 'Pack digital: Agujas y ganchillos',
    descripcion: 'Qué medida usar con cada hilo y en 24 proyectos, equivalencias de EE. UU. y Reino Unido, corrección de la muestra, y medidor y plantilla en tamaño real para imprimir. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-agujas-y-ganchillos.pdf',
    pagina: '/packs/pack-agujas-y-ganchillos.html',
  },
  {
    slug: 'pack-bolsos-a-crochet',
    titulo: 'Pack digital: Bolsos a crochet',
    descripcion: '7 bolsos en tres tamaños con los puntos contados (tote, bandolera, granny, de red, redondo, saco y trapillo exprés), asas que no se estiran, forro, hilo y costo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-bolsos-a-crochet.pdf',
    pagina: '/packs/pack-bolsos-a-crochet.html',
  },
  {
    slug: 'pack-granny-squares-a-crochet',
    titulo: 'Pack digital: Granny squares a crochet',
    descripcion: '8 cuadrados con 15 puntos por lado que se unen entre sí (clásico, sólido, sol, círculo, flor, piñas, cruz y calado), 4 uniones y 5 proyectos calculados: manta, bufanda, cojín, chaleco y posavasos. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-granny-squares-a-crochet.pdf',
    pagina: '/packs/pack-granny-squares-a-crochet.html',
  },
  {
    slug: 'pack-mantas-a-crochet',
    titulo: 'Pack digital: Mantas a crochet',
    descripcion: '7 mantas para bebé, sofá y cama con los puntos contados (a rayas, ondas, de esquina a esquina, canasta, punto lino, granny gigante y escocesa), bordes, lana y costo por medida. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-mantas-a-crochet.pdf',
    pagina: '/packs/pack-mantas-a-crochet.html',
  },
  {
    slug: 'pack-cuidado-de-tejidos',
    titulo: 'Pack digital: Cuidado de tejidos',
    descripcion: 'Cómo lavar, secar, planchar y desmanchar lo que tejes: tabla por hilo, 20 manchas, símbolos de lavado, arreglos y 16 etiquetas de cuidado para imprimir. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-cuidado-de-tejidos.pdf',
    pagina: '/packs/pack-cuidado-de-tejidos.html',
  },
  {
    slug: 'pack-gorros-a-crochet',
    titulo: 'Pack digital: Gorros a crochet',
    descripcion: '7 gorros con los puntos contados, de recién nacido a adulto L (clásico, acanalado, canalé, caído, express, con orejeras y osito), pompones, rayas, lana y costo por talla. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-gorros-a-crochet.pdf',
    pagina: '/packs/pack-gorros-a-crochet.html',
  },
  {
    slug: 'pack-puntos-de-crochet',
    titulo: 'Pack digital: Puntos de crochet',
    descripcion: 'Los puntos básicos lazo por lazo y 16 texturas con diagrama, múltiplo y cadena base, cómo leer patrones, 4 proyectos y tarjetas para imprimir. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-puntos-de-crochet.pdf',
    pagina: '/packs/pack-puntos-de-crochet.html',
  },
  {
    slug: 'pack-bufandas-a-crochet',
    titulo: 'Pack digital: Bufandas a crochet',
    descripcion: '7 bufandas para niño y adulto con los puntos y las filas contadas (clásica, canalé a lo largo, punto V, express, canasta, con bolsillos y zorrito), flecos, rayas, lana y costo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-bufandas-a-crochet.pdf',
    pagina: '/packs/pack-bufandas-a-crochet.html',
  },
  {
    slug: 'pack-amigurumis-a-crochet',
    titulo: 'Pack digital: Amigurumis a crochet',
    descripcion: '7 amigurumis con todas las vueltas contadas (pulpito, pollito, osito, conejita, gatito, dinosaurio y ballena), técnicas con dibujos, caras, armado, hilo y costo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-amigurumis-a-crochet.pdf',
    pagina: '/packs/pack-amigurumis-a-crochet.html',
  },
  {
    slug: 'pack-guia-de-lanas-e-hilos',
    titulo: 'Pack digital: Guía de lanas e hilos',
    descripcion: 'Guía para comprar la lana correcta: 16 fichas con foto, qué usar en 30 proyectos, precio por metro, reemplazos, mezclas, bebés, colores y listas de compra. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-guia-de-lanas-e-hilos.pdf',
    pagina: '/packs/pack-guia-de-lanas-e-hilos.html',
  },
  {
    slug: 'pack-ponchos-a-crochet',
    titulo: 'Pack digital: Ponchos a crochet',
    descripcion: '7 ponchos a crochet de la S a la XL y para niños (clásico, express, granny, sin costuras, ruana, capelet e infantil con capucha), armado con dibujos, cuellos, flecos, lana y costo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-ponchos-a-crochet.pdf',
    pagina: '/packs/pack-ponchos-a-crochet.html',
  },
  {
    slug: 'pack-sueteres-a-crochet',
    titulo: 'Pack digital: Suéteres a crochet',
    descripcion: '7 suéteres a crochet de la S a la XXL y para niños (básico, express, clásico, escote V a rayas, raglán, calado e infantil), con mangas, armado, cuellos, lana y costo por talla. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-sueteres-a-crochet.pdf',
    pagina: '/packs/pack-sueteres-a-crochet.html',
  },
  {
    slug: 'pack-calcetines-a-crochet',
    titulo: 'Pack digital: Calcetines a crochet',
    descripcion: '7 pares de calcetines a crochet del 35 al 44 y para niños (básicos, a rayas, soquetes, de casa, hasta la rodilla, infantiles y tubo), con tres talones, zurcido, hilo y costo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-calcetines-a-crochet.pdf',
    pagina: '/packs/pack-calcetines-a-crochet.html',
  },
  {
    slug: 'pack-pantuflas-a-crochet',
    titulo: 'Pack digital: Pantuflas a crochet',
    descripcion: '7 pantuflas a crochet del 24 al 44 (clásica, botín, chala, ballerina, de un rectángulo, animalitos y tipo zapatilla), con la suela contada vuelta por vuelta, antideslizantes, lana y costo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-pantuflas-a-crochet.pdf',
    pagina: '/packs/pack-pantuflas-a-crochet.html',
  },
  {
    slug: 'pack-vestidos-a-crochet',
    titulo: 'Pack digital: Vestidos a crochet',
    descripcion: '7 vestidos a crochet de la S a la XXL y para niñas (clásico, playero, sin costuras, granny, lencero, con volantes e infantil), con escotes, mangas, forro, hilo y costo por talla. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-vestidos-a-crochet.pdf',
    pagina: '/packs/pack-vestidos-a-crochet.html',
  },
  {
    slug: 'pack-tops-a-crochet',
    titulo: 'Pack digital: Tops a crochet',
    descripcion: '7 tops a crochet de la S a la XXL y para niñas (musculosa, de red, con vuelo, cruzado, de un hombro, espalda con lazos e infantil), con escotes, mangas, hilo y costo por talla. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-tops-a-crochet.pdf',
    pagina: '/packs/pack-tops-a-crochet.html',
  },
  {
    slug: 'pack-bikinis-a-crochet',
    titulo: 'Pack digital: Bikinis a crochet',
    descripcion: 'Bikinis a crochet de la S a la XXL: 3 tops (triángulo, bandeau y deportivo), 3 calzones (de lazos, clásico y de tiro alto) y un traje de baño entero, con forro, elásticos, hilo y costo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-bikinis-a-crochet.pdf',
    pagina: '/packs/pack-bikinis-a-crochet.html',
  },
  {
    slug: 'pack-guantes-a-crochet',
    titulo: 'Pack digital: Guantes a crochet',
    descripcion: '7 guantes a crochet de la XS a la XL y para niños (mitones, de un rectángulo, con dedos, manoplas, convertibles, largos e infantiles), con puño que estira, cada dedo contado, lana y costo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-guantes-a-crochet.pdf',
    pagina: '/packs/pack-guantes-a-crochet.html',
  },
  {
    slug: 'pack-diademas-a-crochet',
    titulo: 'Pack digital: Diademas a crochet',
    descripcion: '7 diademas y cintillos a crochet desde los 6 meses hasta la talla L (canalé, turbante con nudo, trenzada, orejera, pañoleta, cintillo forrado e infantil con orejitas), con moños, colets, hilo y costo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-diademas-a-crochet.pdf',
    pagina: '/packs/pack-diademas-a-crochet.html',
  },
  {
    slug: 'pack-cobijas-de-bebe-a-crochet',
    titulo: 'Pack digital: Cobijas de bebé a crochet',
    descripcion: '7 cobijas de bebé a crochet de tejido cerrado (lisa con ondas, punto arroz, corazones, redonda, con capucha, de cuadros y tuto de conejo), con indicaciones de seguridad, bordes, nombre bordado, lana y costo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-cobijas-de-bebe-a-crochet.pdf',
    pagina: '/packs/pack-cobijas-de-bebe-a-crochet.html',
  },
  {
    slug: 'pack-posavasos-a-crochet',
    titulo: 'Pack digital: Posavasos a crochet',
    descripcion: '7 juegos de posavasos a crochet (redondos, frutas, corazones, margaritas, hexágonos, vichy y cactus con macetero), con la medida para cada vaso, posatetera, colores, hilo y costo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-posavasos-a-crochet.pdf',
    pagina: '/packs/pack-posavasos-a-crochet.html',
  },
  {
    slug: 'pack-agarraderas-a-crochet',
    titulo: 'Pack digital: Agarraderas a crochet',
    descripcion: '7 agarraderas a crochet de algodón (doble en una pieza, térmica a rayas, girasol, con bolsillo, gallina, fundas para mangos y guante doble), con punto térmico explicado, uso, hilo y costo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-agarraderas-a-crochet.pdf',
    pagina: '/packs/pack-agarraderas-a-crochet.html',
  },
  {
    slug: 'pack-maceteros-colgantes-a-crochet',
    titulo: 'Pack digital: Maceteros colgantes a crochet',
    descripcion: '7 maceteros colgantes a crochet (clásico, de red, boho con flecos, doble altura, de pared, trío de minis y repisa), por medida de maceta, con cuerdas firmes, ganchos, riego y costo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-maceteros-colgantes-a-crochet.pdf',
    pagina: '/packs/pack-maceteros-colgantes-a-crochet.html',
  },
  {
    slug: 'pack-mandalas-a-crochet',
    titulo: 'Pack digital: Mandalas a crochet',
    descripcion: '7 mandalas a crochet (arcoíris, sol, espiral, loto en capas, atrapasueños, texturas y reloj de pared), con los puntos de cada vuelta, paletas, montaje en aro, hilo y costo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-mandalas-a-crochet.pdf',
    pagina: '/packs/pack-mandalas-a-crochet.html',
  },
  {
    slug: 'pack-alfombras-a-crochet',
    titulo: 'Pack digital: Alfombras a crochet',
    descripcion: '7 alfombras a crochet de trapillo (redonda, rectangular, ovalada, medialuna, flor, granny gigante y de hexágonos) en varios tamaños, con ovillos, costo, antideslizante y lavado. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-alfombras-a-crochet.pdf',
    pagina: '/packs/pack-alfombras-a-crochet.html',
  },
  {
    slug: 'pack-adornos-navidenos-a-crochet',
    titulo: 'Pack digital: Adornos navideños a crochet',
    descripcion: '7 adornos navideños a crochet (estrella para la punta, tres copos, esferas en cinco tamaños, Viejito Pascuero, reno, pesebre y pino de mesa), más guirnalda, calendario y etiquetas, con hilo y costo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-adornos-navidenos-a-crochet.pdf',
    pagina: '/packs/pack-adornos-navidenos-a-crochet.html',
  },
  {
    slug: 'pack-ropa-para-perro-a-crochet',
    titulo: 'Pack digital: Ropa para perro a crochet',
    descripcion: '7 proyectos para perro a crochet: suéter clásico, a rayas con mangas, abrigo abierto y chaleco canalé en 6 tallas, más cuello para orejas, bandana de collar y manta, con medidas, seguridad, lana y costo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-ropa-para-perro-a-crochet.pdf',
    pagina: '/packs/pack-ropa-para-perro-a-crochet.html',
  },
  {
    slug: 'pack-boinas-a-crochet',
    titulo: 'Pack digital: Boinas a crochet',
    descripcion: '7 boinas a crochet de 1 año a adulto L (clásica, francesa, calada de verano, rayos en relieve, gaucha, con visera y con piñas), con los puntos de cada vuelta, cómo darles forma, lana y costo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-boinas-a-crochet.pdf',
    pagina: '/packs/pack-boinas-a-crochet.html',
  },
  {
    slug: 'pack-puntillas-y-orillas-a-crochet',
    titulo: 'Pack digital: Puntillas y orillas a crochet',
    descripcion: '16 puntillas, orillas y cenefas a crochet con diagrama, de una sola vuelta hasta 13 cm de ancho, con la base sobre la tela, las esquinas, la cuenta de puntos, 6 proyectos, hilo y costo por metro. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-puntillas-y-orillas-a-crochet.pdf',
    pagina: '/packs/pack-puntillas-y-orillas-a-crochet.html',
  },
  {
    slug: 'pack-corazones-a-crochet',
    titulo: 'Pack digital: Corazones a crochet',
    descripcion: '8 proyectos de corazones a crochet (planos, de la medida que quieras, con relleno en 4 tamaños, cuadro para mantas, guirnalda, cojín, bolsita y separador de libros), con puntos contados, hilo y costo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-corazones-a-crochet.pdf',
    pagina: '/packs/pack-corazones-a-crochet.html',
  },
  {
    slug: 'pack-colets-a-crochet',
    titulo: 'Pack digital: Colets a crochet',
    descripcion: '8 colets a crochet (con vuelo y XL, de una vuelta, tubo, flor, abanicos, con cintas largas, cerezas y de rizos), con los puntos para cada elástico, bordes, apliques, hilo, costo y venta. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-colets-a-crochet.pdf',
    pagina: '/packs/pack-colets-a-crochet.html',
  },
  {
    slug: 'pack-individuales-a-crochet',
    titulo: 'Pack digital: Individuales a crochet',
    descripcion: '8 individuales a crochet (rectangular, redondo, ovalado, rayas caladas, grueso, girasol, corona navideña y de cuadros), con medidas según tu mesa, posavasos, servilletero y panera a juego, hilo para 4 y 6, y costo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-individuales-a-crochet.pdf',
    pagina: '/packs/pack-individuales-a-crochet.html',
  },
  {
    slug: 'pack-munecas-a-crochet',
    titulo: 'Pack digital: Muñecas a crochet',
    descripcion: 'Una muñeca base a crochet de 20 cm y 6 personajes (clásica, huasa, bailarina, de rizos con jardinera, dormilona con tuto y mini), con 4 peinados, ropa que se saca, seguridad por edad, hilo y costo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-munecas-a-crochet.pdf',
    pagina: '/packs/pack-munecas-a-crochet.html',
  },
  {
    slug: 'pack-ramos-de-flores-a-crochet',
    titulo: 'Pack digital: Ramos de flores a crochet',
    descripcion: '6 ramos de flores a crochet (un tulipán, cinco, la docena, amarillo, de campo y de novia), con tulipán, rosa, girasol, margarita y cala de tallo, 3 rellenos, cómo armar y envolver, hilo, alambre y costo. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-ramos-de-flores-a-crochet.pdf',
    pagina: '/packs/pack-ramos-de-flores-a-crochet.html',
  },
  {
    slug: 'pack-estuches-a-crochet',
    titulo: 'Pack digital: Estuches a crochet',
    descripcion: '8 estuches a crochet (con cierre en 3 tamaños, cilíndrico, para lentes, enrollable para ganchillos, con botón, con fuelle, de cuadritos y de gato), con cómo coser el cierre y el forro, medidas, hilo, costo y venta. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-estuches-a-crochet.pdf',
    pagina: '/packs/pack-estuches-a-crochet.html',
  },
  {
    slug: 'pack-mariposas-a-crochet',
    titulo: 'Pack digital: Mariposas a crochet',
    descripcion: '8 proyectos de mariposas a crochet (doblada en 3 tamaños, mini, monarca, gigante, con relleno, cuadro con gráfico, punto mariposa y móvil), con colores de mariposas reales, usos, hilo, costo y venta. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-mariposas-a-crochet.pdf',
    pagina: '/packs/pack-mariposas-a-crochet.html',
  },
  {
    slug: 'pack-poleras-a-crochet',
    titulo: 'Pack digital: Poleras a crochet',
    descripcion: '8 poleras a crochet (básica, canesú redondo sin costuras, abanicos, cuadros granny, rayas, V con volantes, niños de 2 a 10 años y hombre), con tablas de la S a la XXL, cuello, mangas, cambios de largo, hilo, costo y venta. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-poleras-a-crochet.pdf',
    pagina: '/packs/pack-poleras-a-crochet.html',
  },
  {
    slug: 'pack-puntos-a-palillo',
    titulo: 'Pack digital: Puntos a palillo',
    descripcion: '25 puntos a palillo con dibujo, gráfico e instrucciones por hilera (básicos, texturas, trenzas y calados), 4 proyectos (bufanda, cuello, gorro y manta muestrario), tabla de puntos a montar, lana, costo y errores. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-puntos-a-palillo.pdf',
    pagina: '/packs/pack-puntos-a-palillo.html',
  },
  {
    slug: 'pack-macrame-para-principiantes',
    titulo: 'Pack digital: Macramé para principiantes',
    descripcion: '6 nudos de macramé dibujados paso a paso y 8 proyectos (pulsera, llavero, pluma, tapiz, macetero, bolsa de malla, luna y guirnalda), con cuántos cordones cortar y de qué largo, costo, tiempo, flecos y venta. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-macrame-para-principiantes.pdf',
    pagina: '/packs/pack-macrame-para-principiantes.html',
  },
  {
    slug: 'pack-chalecos-a-palillo',
    titulo: 'Pack digital: Chalecos a palillo',
    descripcion: '9 chalecos a palillo (clásico en V, con trenzas, abierto con botones, sin sisa, calado de verano, largo, de guagua, niños de 2 a 10 años y hombre), con tablas por talla, sisa, escotes, bordes, lana, costo y venta. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-chalecos-a-palillo.pdf',
    pagina: '/packs/pack-chalecos-a-palillo.html',
  },
  {
    slug: 'pack-telar-para-principiantes',
    titulo: 'Pack digital: Telar para principiantes',
    descripcion: '8 proyectos en telar (posavasos, individual, tapiz con flecos, bolsito sin costuras, gorro, cuello, polainas y bufanda), cómo hacer un telar de cartón o con clavos, telar circular y María, dibujos, lana, costo y venta. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-telar-para-principiantes.pdf',
    pagina: '/packs/pack-telar-para-principiantes.html',
  },
  {
    slug: 'pack-puntos-calados-a-crochet',
    titulo: 'Pack digital: Puntos calados a crochet',
    descripcion: '20 puntos calados a crochet con dibujo, gráfico y filas escritas (mallas, redes, abanicos, conchas, piña, olas, hojas y filet), cadenas para cada ancho, 3 proyectos (estola, salida de playa y visillo), hilo, costo y errores. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-puntos-calados-a-crochet.pdf',
    pagina: '/packs/pack-puntos-calados-a-crochet.html',
  },
  {
    slug: 'pack-manteles-a-crochet',
    titulo: 'Pack digital: Manteles a crochet',
    descripcion: '7 manteles a crochet (redondo, ovalado, cuadrado, rectangular de abanicos, de flores en filet, de cuadros y cenefa para tela), con medidas para cada mesa, gráficos, conos, costo, horas, lavado y precio de venta. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-manteles-a-crochet.pdf',
    pagina: '/packs/pack-manteles-a-crochet.html',
  },
  {
    slug: 'pack-cuellos-a-palillo',
    titulo: 'Pack digital: Cuellos a palillo',
    descripcion: '9 cuellos a palillo a dos agujas (arroz doble, punto inglés, trenzas, infinito, con botones, triangular, calado de hojas, elástico de hombre y de niño), con gráficos, tallas, puntos, lana, costo, tiempo y precio de venta. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-cuellos-a-palillo.pdf',
    pagina: '/packs/pack-cuellos-a-palillo.html',
  },
  {
    slug: 'pack-crochet-tunecino',
    titulo: 'Pack digital: Crochet tunecino',
    descripcion: '12 puntos de crochet tunecino con muestra y gráfico, y 8 proyectos (posavasos, agarradera, vincha, cuello, bufanda, cojín pata de gallo, manta por tiras y sobre), cómo evitar que se enrolle, medidas, lana, costo, tiempo y venta. PDF de descarga inmediata.',
    precio: 3990,
    archivo: 'pack-crochet-tunecino.pdf',
    pagina: '/packs/pack-crochet-tunecino.html',
  },
];

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------
const enc = new TextEncoder();

function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
      ...extra,
    },
  });
}

function error(mensaje, status = 400) {
  return json({ error: mensaje }, status);
}

function redirigir(url) {
  return new Response(null, { status: 303, headers: { Location: url, 'Cache-Control': 'no-store' } });
}

function aleatorioHex(bytes = 16) {
  const a = crypto.getRandomValues(new Uint8Array(bytes));
  return [...a].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function nuevoIdPedido() {
  const r = crypto.getRandomValues(new Uint8Array(3));
  const sufijo = [...r].map((b) => (b % 36).toString(36)).join('');
  return ('VL' + Date.now().toString(36) + sufijo).toUpperCase();
}

async function hmacHex(clave, mensaje) {
  const key = await crypto.subtle.importKey('raw', enc.encode(clave), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const firma = await crypto.subtle.sign('HMAC', key, enc.encode(mensaje));
  return [...new Uint8Array(firma)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function sha256(texto) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(texto)));
}

// Comparación en tiempo constante (compara los hash para igualar el largo).
async function igualesSeguro(a, b) {
  const [ha, hb] = await Promise.all([sha256(String(a)), sha256(String(b))]);
  if (crypto.subtle.timingSafeEqual) return crypto.subtle.timingSafeEqual(ha, hb);
  let d = 0;
  for (let i = 0; i < ha.length; i++) d |= ha[i] ^ hb[i];
  return d === 0;
}

function escHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function ahoraISO() {
  return new Date().toISOString();
}

function sumarDias(dias) {
  return new Date(Date.now() + dias * 86400000).toISOString();
}

function emailValido(e) {
  return typeof e === 'string' && e.length <= 160 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
}

async function leerJSON(request) {
  const tipo = request.headers.get('Content-Type') || '';
  if (!tipo.includes('application/json')) return null;
  try {
    return await request.json();
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------------------
// Base de datos (D1). Las tablas se crean solas la primera vez.
// ---------------------------------------------------------------------------
let dbLista = false;

async function prepararDB(env) {
  if (dbLista) return;
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS packs (
      slug TEXT PRIMARY KEY, titulo TEXT NOT NULL, descripcion TEXT, precio INTEGER NOT NULL,
      archivo TEXT NOT NULL, pagina TEXT, activo INTEGER NOT NULL DEFAULT 1, actualizado TEXT,
      archivo_bytes INTEGER NOT NULL DEFAULT 0, archivo_subido TEXT)`),
    // El PDF se guarda en trozos dentro de D1 (el repositorio de GitHub es público).
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS pack_archivos (
      slug TEXT NOT NULL, parte INTEGER NOT NULL, datos BLOB NOT NULL, PRIMARY KEY (slug, parte))`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS pedidos (
      id TEXT PRIMARY KEY, clave TEXT NOT NULL, nombre TEXT, email TEXT NOT NULL, items TEXT NOT NULL,
      total INTEGER NOT NULL, metodo TEXT NOT NULL, estado TEXT NOT NULL, proveedor_ref TEXT, pago_ref TEXT,
      monto_pagado INTEGER, origen TEXT, creado TEXT NOT NULL, pagado_en TEXT, expira TEXT,
      descargas INTEGER NOT NULL DEFAULT 0, email_enviado INTEGER NOT NULL DEFAULT 0)`),
    env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_pedidos_creado ON pedidos (creado)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS intentos_login (ip TEXT NOT NULL, ts INTEGER NOT NULL)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS ajustes (clave TEXT PRIMARY KEY, valor TEXT NOT NULL)'),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS ig_videos (
      shortcode TEXT PRIMARY KEY, permalink TEXT NOT NULL, caption TEXT, fecha TEXT, orden INTEGER NOT NULL, thumb BLOB)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS ig_archivos (
      nombre TEXT NOT NULL, parte INTEGER NOT NULL, datos BLOB NOT NULL, PRIMARY KEY (nombre, parte))`),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS ig_meta (clave TEXT PRIMARY KEY, valor TEXT NOT NULL)'),
    ...Object.entries(AJUSTES_INICIALES).map(([k, v]) =>
      env.DB.prepare('INSERT OR IGNORE INTO ajustes (clave, valor) VALUES (?, ?)').bind(k, String(v))),
    ...PACKS_INICIALES.map((p) =>
      env.DB.prepare('INSERT OR IGNORE INTO packs (slug, titulo, descripcion, precio, archivo, pagina, activo, actualizado) VALUES (?, ?, ?, ?, ?, ?, 1, ?)')
        .bind(p.slug, p.titulo, p.descripcion, p.precio, p.archivo, p.pagina, ahoraISO())
    ),
  ]);
  await migrarDB(env);
  dbLista = true;
}

// Agrega las columnas nuevas a una base ya creada. Si falla, solo afecta a PayPal.
async function migrarDB(env) {
  try {
    const { results } = await env.DB.prepare('PRAGMA table_info(pedidos)').all();
    if (!results.some((c) => c.name === 'usd_centavos')) {
      await env.DB.prepare('ALTER TABLE pedidos ADD COLUMN usd_centavos INTEGER').run();
    }
  } catch (e) {
    console.log('migrar', e.message);
  }
}

async function obtenerPedido(env, id) {
  if (!id || typeof id !== 'string' || id.length > 40) return null;
  return env.DB.prepare('SELECT * FROM pedidos WHERE id = ?').bind(id).first();
}

async function pedidoConClave(env, id, clave) {
  const p = await obtenerPedido(env, id);
  if (!p || !clave || !(await igualesSeguro(p.clave, clave))) return null;
  return p;
}

// ---------------------------------------------------------------------------
// Mercado Pago (Checkout Pro)
// ---------------------------------------------------------------------------
function mpBase(env) {
  return env.MP_API_URL || 'https://api.mercadopago.com';
}

async function mpCrearPreferencia(env, pedido, items, origen) {
  const retorno = `${origen}/api/retorno/mp?pedido=${pedido.id}&k=${pedido.clave}`;
  const cuerpo = {
    items: items.map((it) => ({ id: it.slug, title: it.titulo, quantity: 1, unit_price: it.precio, currency_id: 'CLP' })),
    payer: { email: pedido.email, name: pedido.nombre || undefined },
    external_reference: pedido.id,
    back_urls: { success: retorno, failure: retorno, pending: retorno },
    auto_return: 'approved',
    binary_mode: true,
    notification_url: `${origen}/api/webhooks/mercadopago`,
    statement_descriptor: 'VENDOLANAS',
  };
  const r = await fetch(`${mpBase(env)}/checkout/preferences`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.MP_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
      'X-Idempotency-Key': pedido.id,
    },
    body: JSON.stringify(cuerpo),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Mercado Pago respondió ${r.status}: ${data.message || 'error'}`);
  const pruebas = String(env.MP_ACCESS_TOKEN).startsWith('TEST-');
  return { url: (pruebas && data.sandbox_init_point) || data.init_point, ref: data.id };
}

async function mpObtenerPago(env, idPago) {
  const r = await fetch(`${mpBase(env)}/v1/payments/${encodeURIComponent(idPago)}`, {
    headers: { Authorization: `Bearer ${env.MP_ACCESS_TOKEN}` },
  });
  if (!r.ok) throw new Error(`Mercado Pago (pago ${idPago}) respondió ${r.status}`);
  return r.json();
}

async function mpProcesarPago(env, idPago, ctx) {
  const pago = await mpObtenerPago(env, idPago);
  const id = pago.external_reference;
  if (!id) return null;
  if (pago.status === 'approved' && pago.currency_id === 'CLP') {
    return marcarPagado(env, id, Math.round(Number(pago.transaction_amount)), String(pago.id), ctx);
  }
  if (['rejected', 'cancelled', 'refunded', 'charged_back'].includes(pago.status)) {
    await marcarEstado(env, id, pago.status === 'refunded' || pago.status === 'charged_back' ? 'reembolsado' : 'rechazado', String(pago.id));
  }
  return obtenerPedido(env, id);
}

// Verifica la firma x-signature si se configuró MP_WEBHOOK_SECRET.
async function mpFirmaValida(env, request, dataId) {
  if (!env.MP_WEBHOOK_SECRET) return true;
  const firma = request.headers.get('x-signature') || '';
  const reqId = request.headers.get('x-request-id') || '';
  const partes = Object.fromEntries(firma.split(',').map((p) => p.trim().split('=')));
  if (!partes.ts || !partes.v1) return false;
  const idNorm = /^[a-z0-9]+$/i.test(dataId) ? String(dataId).toLowerCase() : dataId;
  let manifiesto = '';
  if (dataId) manifiesto += `id:${idNorm};`;
  if (reqId) manifiesto += `request-id:${reqId};`;
  manifiesto += `ts:${partes.ts};`;
  return igualesSeguro(await hmacHex(env.MP_WEBHOOK_SECRET, manifiesto), partes.v1);
}

// ---------------------------------------------------------------------------
// Flow
// ---------------------------------------------------------------------------
function flowBase(env) {
  return env.FLOW_API_URL || 'https://www.flow.cl/api';
}

async function flowFirmar(env, params) {
  const texto = Object.keys(params).sort().map((k) => k + params[k]).join('');
  return hmacHex(env.FLOW_SECRET_KEY, texto);
}

async function flowCrearPago(env, pedido, items, origen) {
  const asunto = items.length === 1 ? items[0].titulo : `Packs digitales VendoLanas (${items.length})`;
  const params = {
    apiKey: env.FLOW_API_KEY,
    commerceOrder: pedido.id,
    subject: asunto.slice(0, 100),
    currency: 'CLP',
    amount: String(pedido.total),
    email: pedido.email,
    paymentMethod: '9',
    urlConfirmation: `${origen}/api/webhooks/flow`,
    urlReturn: `${origen}/api/retorno/flow?pedido=${pedido.id}&k=${pedido.clave}`,
  };
  params.s = await flowFirmar(env, params);
  const r = await fetch(`${flowBase(env)}/payment/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params).toString(),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok || !data.url || !data.token) throw new Error(`Flow respondió ${r.status}: ${data.message || 'error'}`);
  return { url: `${data.url}?token=${encodeURIComponent(data.token)}`, ref: data.token };
}

async function flowObtenerEstado(env, token) {
  const params = { apiKey: env.FLOW_API_KEY, token };
  params.s = await flowFirmar(env, params);
  const r = await fetch(`${flowBase(env)}/payment/getStatus?${new URLSearchParams(params)}`);
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Flow getStatus respondió ${r.status}: ${data.message || 'error'}`);
  return data;
}

async function flowProcesarToken(env, token, ctx) {
  const st = await flowObtenerEstado(env, token);
  const id = st.commerceOrder;
  if (!id) return null;
  // status: 1 pendiente, 2 pagada, 3 rechazada, 4 anulada
  if (Number(st.status) === 2) return marcarPagado(env, id, Math.round(Number(st.amount)), String(st.flowOrder || token), ctx);
  if (Number(st.status) === 3 || Number(st.status) === 4) await marcarEstado(env, id, 'rechazado', String(st.flowOrder || token));
  return obtenerPedido(env, id);
}

// ---------------------------------------------------------------------------
// PayPal (Orders v2). Cobra en dólares: PayPal no acepta pesos chilenos.
// ---------------------------------------------------------------------------
function ppActivo(env) {
  return !!(env.PAYPAL_CLIENT_ID && env.PAYPAL_SECRET);
}

// Misma cuenta que hace el carrito (assets/js/packs.js): cada pack se convierte y redondea por separado.
function aCentavosUSD(clp, dolar) {
  return Math.round((clp * 100) / dolar);
}

function usd(centavos) {
  return (centavos / 100).toFixed(2);
}

let ppSesion = null;

async function ppToken(env) {
  if (ppSesion && ppSesion.cliente === env.PAYPAL_CLIENT_ID && ppSesion.vence > Date.now()) return ppSesion.token;
  const r = await fetch(`${ppBase(env)}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${btoa(`${String(env.PAYPAL_CLIENT_ID).trim()}:${String(env.PAYPAL_SECRET).trim()}`)}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok || !data.access_token) throw new Error(`PayPal (token) respondió ${r.status}: ${data.error_description || 'error'}`);
  ppSesion = { cliente: env.PAYPAL_CLIENT_ID, token: data.access_token, vence: Date.now() + (Number(data.expires_in || 600) - 120) * 1000 };
  return ppSesion.token;
}

function ppBase(env) {
  return env.PAYPAL_API_URL || 'https://api-m.paypal.com';
}

async function ppLlamar(env, ruta, opciones = {}) {
  const r = await fetch(`${ppBase(env)}${ruta}`, {
    method: opciones.method || 'GET',
    headers: {
      Authorization: `Bearer ${await ppToken(env)}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...(opciones.idempotencia ? { 'PayPal-Request-Id': opciones.idempotencia } : {}),
    },
    body: opciones.body ? JSON.stringify(opciones.body) : undefined,
  });
  if (r.status === 401) ppSesion = null;
  return { status: r.status, ok: r.ok, data: await r.json().catch(() => ({})) };
}

function ppDetalle(data) {
  return (data.details && data.details[0] && data.details[0].issue) || data.name || 'error';
}

async function ppCrearOrden(env, pedido, items, origen) {
  const { pp_dolar: dolar } = await leerAjustes(env);
  const lineas = items.map((it) => ({ ...it, centavos: aCentavosUSD(it.precio, dolar) }));
  const total = lineas.reduce((a, i) => a + i.centavos, 0);
  // El monto en dólares queda guardado: es el que se compara cuando llega el pago.
  await env.DB.prepare('UPDATE pedidos SET usd_centavos = ? WHERE id = ?').bind(total, pedido.id).run();
  const monto = (c) => ({ currency_code: 'USD', value: usd(c) });
  const retorno = `${origen}/api/retorno/paypal?pedido=${pedido.id}&k=${pedido.clave}`;
  const r = await ppLlamar(env, '/v2/checkout/orders', {
    method: 'POST',
    idempotencia: pedido.id,
    body: {
      intent: 'CAPTURE',
      purchase_units: [{
        custom_id: pedido.id,
        invoice_id: pedido.id,
        description: 'Packs digitales VendoLanas.cl',
        amount: { ...monto(total), breakdown: { item_total: monto(total) } },
        items: lineas.map((i) => ({ name: i.titulo.slice(0, 120), quantity: '1', category: 'DIGITAL_GOODS', unit_amount: monto(i.centavos) })),
      }],
      payment_source: {
        paypal: {
          experience_context: {
            brand_name: 'VendoLanas.cl',
            shipping_preference: 'NO_SHIPPING',
            user_action: 'PAY_NOW',
            payment_method_preference: 'IMMEDIATE_PAYMENT_REQUIRED',
            return_url: retorno,
            cancel_url: `${retorno}&cancelado=1`,
          },
        },
      },
    },
  });
  const enlace = (r.data.links || []).find((l) => l.rel === 'payer-action' || l.rel === 'approve');
  if (!r.ok || !r.data.id || !enlace) throw new Error(`PayPal respondió ${r.status}: ${ppDetalle(r.data)}`);
  return { url: enlace.href, ref: r.data.id };
}

// Consulta la orden en PayPal y, si el cliente ya la aprobó, la cobra. Nunca confía en datos que lleguen por la URL o el aviso.
async function ppProcesarOrden(env, idOrden, ctx, cobrar = true) {
  const p = await env.DB.prepare("SELECT * FROM pedidos WHERE metodo = 'paypal' AND proveedor_ref = ?").bind(idOrden).first();
  if (!p || p.estado === 'pagado') return p;
  const ruta = `/v2/checkout/orders/${encodeURIComponent(idOrden)}`;
  let r = await ppLlamar(env, ruta);
  if (r.status === 404) return p; // la orden venció sin pagarse
  if (!r.ok) throw new Error(`PayPal (orden) respondió ${r.status}: ${ppDetalle(r.data)}`);
  if (r.data.status === 'APPROVED' && cobrar) {
    const c = await ppLlamar(env, `${ruta}/capture`, { method: 'POST', idempotencia: `cobro-${p.id}`, body: {} });
    if (!c.ok) {
      const falla = ppDetalle(c.data);
      if (falla !== 'ORDER_ALREADY_CAPTURED') {
        if (c.status === 422) {
          console.log('paypal cobro', falla);
          await marcarEstado(env, p.id, 'rechazado', idOrden);
          return obtenerPedido(env, p.id);
        }
        throw new Error(`PayPal (cobro) respondió ${c.status}: ${falla}`);
      }
    }
    r = await ppLlamar(env, ruta);
    if (!r.ok) throw new Error(`PayPal (orden) respondió ${r.status}: ${ppDetalle(r.data)}`);
  }
  const unidad = (r.data.purchase_units || [])[0] || {};
  const pago = ((unidad.payments && unidad.payments.captures) || [])[0];
  if (!pago || unidad.custom_id !== p.id) return p;
  const centavos = Math.round(Number(pago.amount.value) * 100);
  if (pago.status === 'COMPLETED') {
    if (pago.amount.currency_code === 'USD' && centavos === p.usd_centavos) return marcarPagado(env, p.id, p.total, String(pago.id), ctx);
    // Nunca entregar si el monto no calza con el pedido.
    await marcarEstado(env, p.id, 'revisar', `${pago.id} (${pago.amount.currency_code} ${pago.amount.value})`);
  } else if (pago.status === 'PENDING') {
    await marcarEstado(env, p.id, 'revisar', String(pago.id));
  } else if (pago.status === 'DECLINED' || pago.status === 'FAILED') {
    await marcarEstado(env, p.id, 'rechazado', String(pago.id));
  } else if (pago.status === 'REFUNDED') {
    await marcarEstado(env, p.id, 'reembolsado', String(pago.id));
  }
  return obtenerPedido(env, p.id);
}

// ---------------------------------------------------------------------------
// Estados de pedido, correo
// ---------------------------------------------------------------------------
async function marcarEstado(env, id, estado, pagoRef) {
  await env.DB.prepare("UPDATE pedidos SET estado = ?, pago_ref = COALESCE(?, pago_ref) WHERE id = ? AND estado IN ('pendiente', 'error', 'rechazado')")
    .bind(estado, pagoRef || null, id).run();
}

async function marcarPagado(env, id, monto, pagoRef, ctx) {
  const p = await obtenerPedido(env, id);
  if (!p) return null;
  if (p.estado === 'pagado') return p;
  if (monto !== p.total) {
    // Nunca entregar si el monto no calza con el pedido.
    await env.DB.prepare("UPDATE pedidos SET estado = 'revisar', monto_pagado = ?, pago_ref = ? WHERE id = ?").bind(monto, pagoRef, id).run();
    return obtenerPedido(env, id);
  }
  await env.DB.prepare("UPDATE pedidos SET estado = 'pagado', monto_pagado = ?, pago_ref = ?, pagado_en = ?, expira = ? WHERE id = ? AND estado != 'pagado'")
    .bind(monto, pagoRef, ahoraISO(), sumarDias(DIAS_VIGENCIA), id).run();
  const actualizado = await obtenerPedido(env, id);
  const envio = enviarCorreo(env, actualizado).catch((e) => console.log('correo', e.message));
  if (ctx) ctx.waitUntil(envio);
  else await envio;
  return actualizado;
}

function enlacePedido(p) {
  return `${p.origen}/packs/gracias?pedido=${p.id}&k=${p.clave}`;
}

async function enviarCorreo(env, p, forzar = false) {
  if (!env.RESEND_API_KEY || !env.EMAIL_FROM) return false;
  if (p.email_enviado && !forzar) return false;
  const items = JSON.parse(p.items);
  const enlace = enlacePedido(p);
  const html = `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#4a3b3f">
    <h2 style="color:#8f3a63">¡Gracias por tu compra en VendoLanas!</h2>
    <p>Hola ${escHtml(p.nombre || '')}, tu pago del pedido <strong>${escHtml(p.id)}</strong> fue confirmado.</p>
    <p>Compraste: ${items.map((i) => escHtml(i.titulo)).join(', ')}</p>
    <p><a href="${escHtml(enlace)}" style="display:inline-block;background:#a94773;color:#fff;padding:12px 20px;border-radius:24px;text-decoration:none">Descargar mi pack</a></p>
    <p style="font-size:13px">El enlace es personal y funciona por ${DIAS_VIGENCIA} días. Si tienes problemas, escríbenos por WhatsApp al +56 9 2813 3801.</p>
  </div>`;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.EMAIL_FROM, to: [p.email], subject: `Tu pack digital de VendoLanas (${p.id})`, html }),
  });
  if (!r.ok) throw new Error(`Resend respondió ${r.status}`);
  await env.DB.prepare('UPDATE pedidos SET email_enviado = 1 WHERE id = ?').bind(p.id).run();
  return true;
}

function pedidoPublico(p, packs) {
  const items = JSON.parse(p.items);
  const pagado = p.estado === 'pagado';
  return {
    id: p.id,
    estado: p.estado,
    total: p.total,
    total_usd: p.metodo === 'paypal' && p.usd_centavos ? usd(p.usd_centavos) : null,
    metodo: p.metodo,
    expira: p.expira,
    items: items.map((i) => ({ slug: i.slug, titulo: i.titulo, precio: i.precio })),
    descargas: pagado
      ? items.filter((i) => packs[i.slug]).map((i) => ({ titulo: i.titulo, url: `/api/descarga/${p.id}/${i.slug}?k=${p.clave}` }))
      : [],
    descargas_restantes: Math.max(0, MAX_DESCARGAS - p.descargas),
  };
}

async function mapaPacks(env) {
  const { results } = await env.DB.prepare('SELECT * FROM packs').all();
  return Object.fromEntries(results.map((r) => [r.slug, r]));
}

// ---------------------------------------------------------------------------
// Rutas públicas
// ---------------------------------------------------------------------------
async function leerAjustes(env) {
  const { results } = await env.DB.prepare('SELECT clave, valor FROM ajustes').all();
  const a = { ...AJUSTES_INICIALES };
  for (const r of results) a[r.clave] = Number(r.valor);
  return {
    popup_activo: !!a.popup_activo, popup_segundos: a.popup_segundos,
    ig_activo: !!a.ig_activo, ig_segundos: a.ig_segundos, ig_dias: a.ig_dias,
    pp_dolar: a.pp_dolar,
  };
}

async function apiConfig(env) {
  // Se cachea 1 minuto: un cambio en el panel se nota en el sitio en menos de un minuto.
  return json({ ...(await leerAjustes(env)), paypal: ppActivo(env) }, 200, { 'Cache-Control': 'public, max-age=60' });
}

async function apiAdminGuardarAjustes(request, env) {
  const b = await leerJSON(request);
  if (!b) return error('Solicitud inválida.');
  // Cada sección del panel guarda solo sus propios ajustes.
  const cambios = [];
  if ('popup_segundos' in b || 'popup_activo' in b) {
    const seg = Math.round(Number(b.popup_segundos));
    if (!Number.isFinite(seg) || seg < 5 || seg > 600) return error('El tiempo debe estar entre 5 y 600 segundos.');
    cambios.push(['popup_segundos', seg], ['popup_activo', b.popup_activo ? 1 : 0]);
  }
  if ('ig_segundos' in b || 'ig_activo' in b || 'ig_dias' in b) {
    const seg = Math.round(Number(b.ig_segundos));
    const dias = Math.round(Number(b.ig_dias));
    if (!Number.isFinite(seg) || seg < 5 || seg > 600) return error('El tiempo debe estar entre 5 y 600 segundos.');
    if (!Number.isFinite(dias) || dias < 0 || dias > 90) return error('Los días deben estar entre 0 y 90.');
    cambios.push(['ig_segundos', seg], ['ig_dias', dias], ['ig_activo', b.ig_activo ? 1 : 0]);
  }
  if ('pp_dolar' in b) {
    const dolar = Math.round(Number(b.pp_dolar));
    if (!Number.isFinite(dolar) || dolar < 500 || dolar > 3000) return error('El valor del dólar debe estar entre $500 y $3.000.');
    cambios.push(['pp_dolar', dolar]);
  }
  if (!cambios.length) return error('No hay ajustes para guardar.');
  await env.DB.batch(cambios.map(([k, v]) =>
    env.DB.prepare('INSERT OR REPLACE INTO ajustes (clave, valor) VALUES (?, ?)').bind(k, String(v))));
  return json(await leerAjustes(env));
}

async function apiPacks(env) {
  const [venta, activos] = await Promise.all([
    env.DB.prepare('SELECT slug, titulo, descripcion, precio, pagina FROM packs WHERE activo = 1 AND archivo_bytes > 0 ORDER BY titulo').all(),
    env.DB.prepare('SELECT slug, precio FROM packs WHERE activo = 1').all(),
  ]);
  // `packs` son los que se pueden comprar; `precios` incluye también los que aún no tienen PDF, para mostrar su precio al día.
  return json({ packs: venta.results, precios: Object.fromEntries(activos.results.map((p) => [p.slug, p.precio])) });
}

async function apiCheckout(request, env) {
  const b = await leerJSON(request);
  if (!b) return error('Solicitud inválida.');
  const slugs = Array.isArray(b.items) ? [...new Set(b.items.map(String))] : [];
  if (slugs.length < 1 || slugs.length > 10) return error('Tu carrito está vacío.');
  const nombre = String(b.nombre || '').trim().slice(0, 80);
  const email = String(b.email || '').trim().toLowerCase();
  if (nombre.length < 2) return error('Escribe tu nombre.');
  if (!emailValido(email)) return error('Revisa tu correo electrónico.');
  const metodo = ['mp', 'flow', 'paypal'].includes(b.metodo) ? b.metodo : null;
  if (!metodo) return error('Elige un medio de pago.');
  if (metodo === 'mp' && !env.MP_ACCESS_TOKEN) return error('Mercado Pago no está disponible en este momento.', 503);
  if (metodo === 'flow' && !(env.FLOW_API_KEY && env.FLOW_SECRET_KEY)) return error('Flow no está disponible en este momento.', 503);
  if (metodo === 'paypal' && !ppActivo(env)) return error('PayPal no está disponible en este momento.', 503);

  const packs = await mapaPacks(env);
  const items = [];
  for (const s of slugs) {
    const p = packs[s];
    if (!p || !p.activo || !p.archivo_bytes) return error('Uno de los packs no está disponible en este momento. Actualiza tu carrito.');
    items.push({ slug: p.slug, titulo: p.titulo, precio: p.precio });
  }
  const total = items.reduce((a, i) => a + i.precio, 0);
  const origen = new URL(request.url).origin;
  const pedido = { id: nuevoIdPedido(), clave: aleatorioHex(16), nombre, email, total };
  await env.DB.prepare(
    "INSERT INTO pedidos (id, clave, nombre, email, items, total, metodo, estado, origen, creado) VALUES (?, ?, ?, ?, ?, ?, ?, 'pendiente', ?, ?)"
  ).bind(pedido.id, pedido.clave, nombre, email, JSON.stringify(items), total, metodo, origen, ahoraISO()).run();

  try {
    const crear = { mp: mpCrearPreferencia, flow: flowCrearPago, paypal: ppCrearOrden }[metodo];
    const r = await crear(env, pedido, items, origen);
    await env.DB.prepare('UPDATE pedidos SET proveedor_ref = ? WHERE id = ?').bind(r.ref, pedido.id).run();
    return json({ url: r.url, pedido: pedido.id });
  } catch (e) {
    console.log('checkout', e.message);
    await env.DB.prepare("UPDATE pedidos SET estado = 'error' WHERE id = ?").bind(pedido.id).run();
    return error('No pudimos conectar con el medio de pago. Inténtalo de nuevo en unos minutos.', 502);
  }
}

async function apiWebhookMP(request, env, ctx) {
  const url = new URL(request.url);
  const cuerpo = await request.json().catch(() => ({}));
  const tipo = url.searchParams.get('type') || url.searchParams.get('topic') || cuerpo.type || cuerpo.topic;
  const idPago = url.searchParams.get('data.id') || (cuerpo.data && cuerpo.data.id) || url.searchParams.get('id');
  if (tipo !== 'payment' || !idPago) return new Response('ok');
  if (!(await mpFirmaValida(env, request, String(idPago)))) return new Response('firma inválida', { status: 401 });
  try {
    await mpProcesarPago(env, String(idPago), ctx);
  } catch (e) {
    console.log('webhook mp', e.message);
    return new Response('reintentar', { status: 500 });
  }
  return new Response('ok');
}

async function apiRetornoMP(request, env, ctx) {
  const u = new URL(request.url);
  const id = u.searchParams.get('pedido');
  const k = u.searchParams.get('k');
  const idPago = u.searchParams.get('payment_id') || u.searchParams.get('collection_id');
  const p = await pedidoConClave(env, id, k);
  if (!p) return redirigir('/packs/carrito');
  if (idPago && idPago !== 'null' && p.estado !== 'pagado') {
    try {
      const pago = await mpObtenerPago(env, idPago);
      if (pago.external_reference === p.id) await mpProcesarPago(env, idPago, ctx);
    } catch (e) {
      console.log('retorno mp', e.message);
    }
  }
  return redirigir(`/packs/gracias?pedido=${encodeURIComponent(p.id)}&k=${encodeURIComponent(k)}`);
}

async function leerTokenFlow(request) {
  const u = new URL(request.url);
  if (u.searchParams.get('token')) return u.searchParams.get('token');
  if (request.method === 'POST') {
    const f = await request.formData().catch(() => null);
    if (f && f.get('token')) return String(f.get('token'));
  }
  return null;
}

async function apiWebhookFlow(request, env, ctx) {
  const token = await leerTokenFlow(request);
  if (!token) return new Response('sin token', { status: 400 });
  try {
    await flowProcesarToken(env, token, ctx);
  } catch (e) {
    console.log('webhook flow', e.message);
    return new Response('reintentar', { status: 500 });
  }
  return new Response('ok');
}

async function apiRetornoFlow(request, env, ctx) {
  const u = new URL(request.url);
  const id = u.searchParams.get('pedido');
  const k = u.searchParams.get('k');
  const p = await pedidoConClave(env, id, k);
  if (!p) return redirigir('/packs/carrito');
  const token = await leerTokenFlow(request);
  if (token && p.estado !== 'pagado') {
    try {
      await flowProcesarToken(env, token, ctx);
    } catch (e) {
      console.log('retorno flow', e.message);
    }
  }
  return redirigir(`/packs/gracias?pedido=${encodeURIComponent(p.id)}&k=${encodeURIComponent(k)}`);
}

// Aviso de PayPal: solo se usa para saber qué orden revisar; el estado siempre se consulta directo a PayPal.
async function apiWebhookPayPal(request, env, ctx) {
  if (!ppActivo(env)) return new Response('ok');
  const b = await request.json().catch(() => ({}));
  const rec = b.resource || {};
  const relacionados = (rec.supplementary_data && rec.supplementary_data.related_ids) || {};
  const id = String(b.event_type || '').startsWith('CHECKOUT.ORDER.') ? rec.id : relacionados.order_id;
  if (!id) return new Response('ok');
  try {
    await ppProcesarOrden(env, String(id), ctx);
  } catch (e) {
    console.log('webhook paypal', e.message);
    return new Response('reintentar', { status: 500 });
  }
  return new Response('ok');
}

async function apiRetornoPayPal(request, env, ctx) {
  const u = new URL(request.url);
  const k = u.searchParams.get('k');
  const p = await pedidoConClave(env, u.searchParams.get('pedido'), k);
  if (!p || p.metodo !== 'paypal') return redirigir('/packs/carrito');
  if (u.searchParams.get('cancelado')) {
    if (p.estado === 'pendiente') await marcarEstado(env, p.id, 'rechazado', null);
    return redirigir('/packs/carrito');
  }
  if (p.estado !== 'pagado' && p.proveedor_ref) {
    try {
      await ppProcesarOrden(env, p.proveedor_ref, ctx);
    } catch (e) {
      console.log('retorno paypal', e.message);
    }
  }
  return redirigir(`/packs/gracias?pedido=${encodeURIComponent(p.id)}&k=${encodeURIComponent(k)}`);
}

async function apiPedido(request, env) {
  const u = new URL(request.url);
  const p = await pedidoConClave(env, u.searchParams.get('pedido'), u.searchParams.get('k'));
  if (!p) return error('Pedido no encontrado.', 404);
  return json(pedidoPublico(p, await mapaPacks(env)));
}

async function apiDescarga(request, env, id, slug) {
  const u = new URL(request.url);
  const p = await pedidoConClave(env, id, u.searchParams.get('k'));
  const aviso = (msg, status) =>
    new Response(`<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>Descarga</title><body style="font-family:sans-serif;padding:40px;color:#4a3b3f"><h1 style="color:#8f3a63">Descarga no disponible</h1><p>${escHtml(msg)}</p><p><a href="https://wa.me/56928133801">Escríbenos por WhatsApp</a> y te ayudamos.</p></body>`,
      { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
  if (!p) return aviso('No encontramos tu pedido.', 404);
  if (p.estado !== 'pagado') return aviso('Tu pago aún no está confirmado.', 403);
  if (p.expira && new Date(p.expira) < new Date()) return aviso('El enlace venció.', 410);
  if (p.descargas >= MAX_DESCARGAS) return aviso('Se alcanzó el máximo de descargas de este enlace.', 429);
  const items = JSON.parse(p.items);
  if (!items.some((i) => i.slug === slug)) return aviso('Este pack no es parte de tu pedido.', 404);
  const pack = await env.DB.prepare('SELECT archivo, archivo_bytes FROM packs WHERE slug = ?').bind(slug).first();
  const { results: partes } = await env.DB.prepare('SELECT parte FROM pack_archivos WHERE slug = ? ORDER BY parte').bind(slug).all();
  if (!pack || !pack.archivo_bytes || !partes.length) return aviso('El archivo no está disponible. Escríbenos y te lo enviamos.', 404);
  await env.DB.prepare('UPDATE pedidos SET descargas = descargas + 1 WHERE id = ?').bind(p.id).run();
  // Envía el PDF parte por parte, sin cargarlo entero en memoria.
  let i = 0;
  const cuerpo = new ReadableStream({
    async pull(control) {
      if (i >= partes.length) return control.close();
      const fila = await env.DB.prepare('SELECT datos FROM pack_archivos WHERE slug = ? AND parte = ?').bind(slug, partes[i].parte).first();
      i++;
      control.enqueue(new Uint8Array(fila.datos));
    },
  });
  return new Response(cuerpo, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Length': String(pack.archivo_bytes),
      'Content-Disposition': `attachment; filename="${pack.archivo}"`,
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex',
    },
  });
}

// ---------------------------------------------------------------------------
// Panel de administración
// ---------------------------------------------------------------------------
async function claveSesion(env) {
  return hmacHex(env.ADMIN_PASSWORD, 'vendolanas-sesion-admin');
}

async function sesionValida(request, env) {
  if (!env.ADMIN_PASSWORD) return false;
  const cookie = request.headers.get('Cookie') || '';
  const m = cookie.match(/(?:^|;\s*)vl_admin=([^;]+)/);
  if (!m) return false;
  const [exp, firma] = decodeURIComponent(m[1]).split('.');
  if (!exp || !firma || Number(exp) < Date.now()) return false;
  return igualesSeguro(await hmacHex(await claveSesion(env), exp), firma);
}

function mismoOrigen(request) {
  const origin = request.headers.get('Origin');
  return !origin || origin === new URL(request.url).origin;
}

async function apiLogin(request, env) {
  if (!env.ADMIN_PASSWORD) return error('Falta configurar ADMIN_PASSWORD en Cloudflare.', 503);
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  const desde = Date.now() - 15 * 60000;
  const fallos = await env.DB.prepare('SELECT COUNT(*) AS n FROM intentos_login WHERE ip = ? AND ts > ?').bind(ip, desde).first();
  if (fallos.n >= 8) return error('Demasiados intentos. Espera 15 minutos.', 429);
  const b = await leerJSON(request);
  if (!b || !(await igualesSeguro(String(b.password || ''), env.ADMIN_PASSWORD))) {
    await env.DB.batch([
      env.DB.prepare('INSERT INTO intentos_login (ip, ts) VALUES (?, ?)').bind(ip, Date.now()),
      env.DB.prepare('DELETE FROM intentos_login WHERE ts < ?').bind(Date.now() - 86400000),
    ]);
    return error('Contraseña incorrecta.', 401);
  }
  const exp = String(Date.now() + SESION_HORAS * 3600000);
  const valor = `${exp}.${await hmacHex(await claveSesion(env), exp)}`;
  const seguro = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return json({ ok: true }, 200, {
    'Set-Cookie': `vl_admin=${encodeURIComponent(valor)}; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=${SESION_HORAS * 3600}${seguro}`,
  });
}

function apiLogout() {
  return json({ ok: true }, 200, { 'Set-Cookie': 'vl_admin=; Path=/api/admin; HttpOnly; SameSite=Strict; Max-Age=0' });
}

function pedidoAdmin(p) {
  return {
    id: p.id, nombre: p.nombre, email: p.email, items: JSON.parse(p.items), total: p.total, metodo: p.metodo,
    usd: p.usd_centavos ? usd(p.usd_centavos) : null,
    estado: p.estado, creado: p.creado, pagado_en: p.pagado_en, expira: p.expira, descargas: p.descargas,
    monto_pagado: p.monto_pagado, pago_ref: p.pago_ref, email_enviado: !!p.email_enviado, enlace: enlacePedido(p),
  };
}

async function apiAdminResumen(request, env) {
  const u = new URL(request.url);
  const estado = u.searchParams.get('estado') || '';
  const q = (u.searchParams.get('q') || '').trim().toLowerCase();
  const pagina = Math.max(0, Number(u.searchParams.get('pagina')) || 0);
  const where = [];
  const args = [];
  if (estado) { where.push('estado = ?'); args.push(estado); }
  if (q) { where.push('(lower(email) LIKE ? OR lower(nombre) LIKE ? OR lower(id) LIKE ?)'); args.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  const sqlWhere = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const inicioMes = new Date(); inicioMes.setUTCDate(1); inicioMes.setUTCHours(0, 0, 0, 0);
  const [lista, stats, mes, conteo] = await Promise.all([
    env.DB.prepare(`SELECT * FROM pedidos ${sqlWhere} ORDER BY creado DESC LIMIT 50 OFFSET ?`).bind(...args, pagina * 50).all(),
    env.DB.prepare("SELECT COUNT(*) AS ventas, COALESCE(SUM(total), 0) AS ingresos, COALESCE(SUM(descargas), 0) AS descargas FROM pedidos WHERE estado = 'pagado'").first(),
    env.DB.prepare("SELECT COUNT(*) AS ventas, COALESCE(SUM(total), 0) AS ingresos FROM pedidos WHERE estado = 'pagado' AND pagado_en >= ?").bind(inicioMes.toISOString()).first(),
    env.DB.prepare(`SELECT COUNT(*) AS n FROM pedidos ${sqlWhere}`).bind(...args).first(),
  ]);
  const pendientes = await env.DB.prepare("SELECT COUNT(*) AS n FROM pedidos WHERE estado IN ('pendiente', 'revisar')").first();
  return json({
    stats: { ...stats, mes_ventas: mes.ventas, mes_ingresos: mes.ingresos, pendientes: pendientes.n },
    pedidos: lista.results.map(pedidoAdmin),
    total: conteo.n,
    pagina,
    correo_activo: !!(env.RESEND_API_KEY && env.EMAIL_FROM),
    medios: { mp: !!env.MP_ACCESS_TOKEN, flow: !!(env.FLOW_API_KEY && env.FLOW_SECRET_KEY), paypal: ppActivo(env) },
  });
}

// Vuelve a consultar el estado al medio de pago (por si un aviso no llegó).
// Devuelve un mensaje si no se puede consultar; lanza si el medio de pago falla.
// Con PayPal, `cobrar` indica si además se cobra una orden que el cliente aprobó pero no se alcanzó a cobrar.
async function verificarConProveedor(env, p, ctx, cobrar = true) {
  if (p.metodo === 'mp') {
    if (!env.MP_ACCESS_TOKEN) return 'Mercado Pago no está configurado.';
    const r = await fetch(`${mpBase(env)}/v1/payments/search?external_reference=${encodeURIComponent(p.id)}&sort=date_created&criteria=desc`, {
      headers: { Authorization: `Bearer ${env.MP_ACCESS_TOKEN}` },
    });
    if (!r.ok) throw new Error(`Mercado Pago (búsqueda) respondió ${r.status}`);
    const data = await r.json().catch(() => ({}));
    const pagos = data.results || [];
    const aprobado = pagos.find((x) => x.status === 'approved') || pagos[0];
    if (aprobado) await mpProcesarPago(env, String(aprobado.id), ctx);
  } else if (p.metodo === 'paypal') {
    if (!ppActivo(env)) return 'PayPal no está configurado.';
    if (p.proveedor_ref) await ppProcesarOrden(env, p.proveedor_ref, ctx, cobrar);
  } else if (p.proveedor_ref) {
    if (!(env.FLOW_API_KEY && env.FLOW_SECRET_KEY)) return 'Flow no está configurado.';
    await flowProcesarToken(env, p.proveedor_ref, ctx);
  }
  return null;
}

async function apiAdminAccion(request, env, id, accion, ctx) {
  const p = await obtenerPedido(env, id);
  if (!p) return error('Pedido no encontrado.', 404);
  if (accion === 'reiniciar') {
    if (p.estado !== 'pagado') return error('Solo se pueden reiniciar pedidos pagados.');
    await env.DB.prepare('UPDATE pedidos SET descargas = 0, expira = ? WHERE id = ?').bind(sumarDias(DIAS_VIGENCIA), id).run();
  } else if (accion === 'reenviar') {
    if (p.estado !== 'pagado') return error('El pedido no está pagado.');
    if (!(env.RESEND_API_KEY && env.EMAIL_FROM)) return error('El envío de correos no está configurado. Copia el enlace y envíalo por WhatsApp.');
    await enviarCorreo(env, p, true);
  } else if (accion === 'verificar') {
    const falla = await verificarConProveedor(env, p, ctx);
    if (falla) return error(falla);
  } else if (accion === 'eliminar') {
    // Antes de borrar un pedido no pagado, se confirma con el medio de pago que de verdad no se pagó.
    if (p.estado !== 'pagado' && p.proveedor_ref) {
      try {
        const falla = await verificarConProveedor(env, p, ctx, false);
        if (falla) return error(`${falla} No se eliminó el pedido.`);
      } catch (e) {
        console.log('eliminar/verificar', e.message);
        return error('No pudimos confirmar el estado con el medio de pago. Inténtalo de nuevo en unos minutos; el pedido no se eliminó.', 502);
      }
      const ahora = await obtenerPedido(env, id);
      if (ahora.estado === 'pagado') {
        return json({ error: 'Este pedido sí se pagó: el medio de pago lo confirmó recién y ya quedó como Pagado. No se eliminó.', pedido: pedidoAdmin(ahora) }, 409);
      }
    }
    await env.DB.prepare('DELETE FROM pedidos WHERE id = ?').bind(id).run();
    return json({ ok: true, eliminado: id });
  } else {
    return error('Acción desconocida.', 404);
  }
  return json({ ok: true, pedido: pedidoAdmin(await obtenerPedido(env, id)) });
}

async function apiAdminPacks(env) {
  const { results } = await env.DB.prepare('SELECT * FROM packs ORDER BY titulo').all();
  const { results: ventas } = await env.DB.prepare("SELECT items FROM pedidos WHERE estado = 'pagado'").all();
  const cuenta = {};
  for (const v of ventas) for (const i of JSON.parse(v.items)) cuenta[i.slug] = (cuenta[i.slug] || 0) + 1;
  return json({ packs: results.map((p) => ({ ...p, activo: !!p.activo, vendidos: cuenta[p.slug] || 0 })) });
}

function precioValido(valor) {
  const precio = Math.round(Number(valor));
  return Number.isFinite(precio) && precio >= 500 && precio <= 500000 ? precio : null;
}

// Deja todos los packs con el mismo precio. Los pedidos ya creados conservan el suyo.
async function apiAdminPrecioTodos(request, env) {
  const b = await leerJSON(request);
  if (!b) return error('Solicitud inválida.');
  const precio = precioValido(b.precio);
  if (precio === null) return error('El precio debe estar entre $500 y $500.000.');
  await env.DB.prepare('UPDATE packs SET precio = ?, actualizado = ?').bind(precio, ahoraISO()).run();
  return apiAdminPacks(env);
}

async function apiAdminGuardarPack(request, env, slug) {
  const b = await leerJSON(request);
  if (!b) return error('Solicitud inválida.');
  const pack = await env.DB.prepare('SELECT * FROM packs WHERE slug = ?').bind(slug).first();
  if (!pack) return error('Pack no encontrado.', 404);
  const precio = precioValido(b.precio);
  if (precio === null) return error('El precio debe estar entre $500 y $500.000.');
  const titulo = String(b.titulo || pack.titulo).trim().slice(0, 100);
  const descripcion = String(b.descripcion ?? pack.descripcion ?? '').trim().slice(0, 400);
  await env.DB.prepare('UPDATE packs SET titulo = ?, descripcion = ?, precio = ?, activo = ?, actualizado = ? WHERE slug = ?')
    .bind(titulo, descripcion, precio, b.activo ? 1 : 0, ahoraISO(), slug).run();
  return apiAdminPacks(env);
}

async function apiAdminSubirArchivo(request, env, slug) {
  const pack = await env.DB.prepare('SELECT slug FROM packs WHERE slug = ?').bind(slug).first();
  if (!pack) return error('Pack no encontrado.', 404);
  if (!(request.headers.get('Content-Type') || '').includes('application/pdf')) return error('El archivo debe ser un PDF.');
  const datos = new Uint8Array(await request.arrayBuffer());
  if (datos.length < 1000 || datos.length > MAX_ARCHIVO_BYTES) return error('El PDF debe pesar entre 1 KB y 20 MB.');
  if (String.fromCharCode(...datos.slice(0, 5)) !== '%PDF-') return error('El archivo no parece ser un PDF válido.');
  const sentencias = [env.DB.prepare('DELETE FROM pack_archivos WHERE slug = ?').bind(slug)];
  for (let i = 0, parte = 0; i < datos.length; i += TROZO_BYTES, parte++) {
    sentencias.push(env.DB.prepare('INSERT INTO pack_archivos (slug, parte, datos) VALUES (?, ?, ?)').bind(slug, parte, datos.slice(i, i + TROZO_BYTES).buffer));
  }
  sentencias.push(env.DB.prepare('UPDATE packs SET archivo_bytes = ?, archivo_subido = ? WHERE slug = ?').bind(datos.length, ahoraISO(), slug));
  await env.DB.batch(sentencias);
  return apiAdminPacks(env);
}

async function apiAdminVerArchivo(env, slug) {
  const pack = await env.DB.prepare('SELECT archivo, archivo_bytes FROM packs WHERE slug = ?').bind(slug).first();
  if (!pack || !pack.archivo_bytes) return error('Este pack aún no tiene PDF.', 404);
  const { results } = await env.DB.prepare('SELECT datos FROM pack_archivos WHERE slug = ? ORDER BY parte').bind(slug).all();
  const total = new Uint8Array(pack.archivo_bytes);
  let pos = 0;
  for (const r of results) { const t = new Uint8Array(r.datos); total.set(t, pos); pos += t.length; }
  return new Response(total, { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `inline; filename="${pack.archivo}"`, 'Cache-Control': 'no-store' } });
}

async function rutaAdmin(request, env, ctx, partes) {
  const m = request.method;
  if (partes[0] === 'login' && m === 'POST') return mismoOrigen(request) ? apiLogin(request, env) : error('Origen no permitido.', 403);
  if (partes[0] === 'logout' && m === 'POST') return apiLogout();
  if (!(await sesionValida(request, env))) return error('Sesión vencida. Vuelve a entrar.', 401);
  if (m !== 'GET' && !mismoOrigen(request)) return error('Origen no permitido.', 403);
  if (partes[0] === 'sesion' && m === 'GET') return json({ ok: true });
  if (partes[0] === 'ajustes' && m === 'GET') return json(await leerAjustes(env));
  if (partes[0] === 'ajustes' && m === 'PUT') return apiAdminGuardarAjustes(request, env);
  if (partes[0] === 'resumen' && m === 'GET') return apiAdminResumen(request, env);
  if (partes[0] === 'pedidos' && partes[1] && partes[2] && m === 'POST') return apiAdminAccion(request, env, partes[1], partes[2], ctx);
  if (partes[0] === 'packs' && !partes[1] && m === 'GET') return apiAdminPacks(env);
  if (partes[0] === 'precio-packs' && !partes[1] && m === 'PUT') return apiAdminPrecioTodos(request, env);
  if (partes[0] === 'packs' && partes[1] && partes[2] === 'archivo' && m === 'PUT') return apiAdminSubirArchivo(request, env, partes[1]);
  if (partes[0] === 'packs' && partes[1] && partes[2] === 'archivo' && m === 'GET') return apiAdminVerArchivo(env, partes[1]);
  if (partes[0] === 'packs' && partes[1] && !partes[2] && m === 'PUT') return apiAdminGuardarPack(request, env, partes[1]);
  return error('Ruta no encontrada.', 404);
}

// ---------------------------------------------------------------------------
// Entrada
// ---------------------------------------------------------------------------
// ---------------------------------------------------------------------------
// Videos de Instagram
// ---------------------------------------------------------------------------
async function igAutorizado(request) {
  const m = /^Bearer\s+(\S+)$/.exec(request.headers.get('Authorization') || '');
  if (!m) return false;
  const hex = [...(await sha256(m[1]))].map((b) => b.toString(16).padStart(2, '0')).join('');
  return igualesSeguro(hex, IG_SYNC_HASH);
}

function b64aBytes(b64) {
  const bin = atob(String(b64 || ''));
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u;
}

let igCacheArchivos = {}; // archivos armados en memoria del isolate: { nombre: { version, bytes } }

async function igMeta(env) {
  const { results } = await env.DB.prepare('SELECT clave, valor FROM ig_meta').all();
  return Object.fromEntries(results.map((r) => [r.clave, r.valor]));
}

async function apiSyncVideos(request, env) {
  const b = await leerJSON(request);
  if (!b || !Array.isArray(b.videos) || !b.videos.length || b.videos.length > IG_MAX_VIDEOS) return error('Lista de videos inválida.');
  const filas = [];
  for (const [i, v] of b.videos.entries()) {
    if (!/^[A-Za-z0-9_-]{5,20}$/.test(v.shortcode || '')) return error('Código de video inválido.');
    if (!/^https:\/\/www\.instagram\.com\/(reel|p)\/[A-Za-z0-9_-]+\/?$/.test(v.permalink || '')) return error('Enlace inválido.');
    const thumb = b64aBytes(v.thumb);
    if (thumb.length < 500 || thumb.length > 300000) return error('Miniatura inválida.');
    filas.push(env.DB.prepare('INSERT INTO ig_videos (shortcode, permalink, caption, fecha, orden, thumb) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(v.shortcode, v.permalink, String(v.caption || '').slice(0, 600), String(v.timestamp || '').slice(0, 30), i, thumb));
  }
  await env.DB.batch([env.DB.prepare('DELETE FROM ig_videos'), ...filas,
    env.DB.prepare('INSERT OR REPLACE INTO ig_meta (clave, valor) VALUES (?, ?)').bind('videos_actualizado', ahoraISO())]);
  return json({ ok: true, videos: filas.length });
}

async function apiSyncArchivo(request, env, nombre, url) {
  if (!IG_ARCHIVOS[nombre]) return error('Archivo no permitido.');
  const parte = Number(url.searchParams.get('parte'));
  if (!Number.isInteger(parte) || parte < 0 || parte > 30) return error('Parte inválida.');
  const datos = new Uint8Array(await request.arrayBuffer());
  if (!datos.length || datos.length > TROZO_BYTES) return error('Tamaño de parte inválido.');
  const ops = [];
  if (parte === 0) ops.push(env.DB.prepare('DELETE FROM ig_archivos WHERE nombre = ?').bind(nombre));
  ops.push(env.DB.prepare('INSERT OR REPLACE INTO ig_archivos (nombre, parte, datos) VALUES (?, ?, ?)').bind(nombre, parte, datos));
  await env.DB.batch(ops);
  return json({ ok: true, parte, bytes: datos.length });
}

async function apiSyncHero(request, env) {
  const b = await leerJSON(request);
  if (!b || !/^[A-Za-z0-9_-]{5,20}$/.test(b.shortcode || '')) return error('Código inválido.');
  if (!/^https:\/\/www\.instagram\.com\/(reel|p)\/[A-Za-z0-9_-]+\/?$/.test(b.permalink || '')) return error('Enlace inválido.');
  const tam = {};
  for (const n of Object.keys(IG_ARCHIVOS)) {
    const r = await env.DB.prepare('SELECT COALESCE(SUM(LENGTH(datos)), 0) AS bytes FROM ig_archivos WHERE nombre = ?').bind(n).first();
    tam[n] = r.bytes;
    if (!r.bytes || r.bytes > IG_MAX_ARCHIVO || (b.bytes && b.bytes[n] && b.bytes[n] !== r.bytes)) return error(`El archivo ${n} está incompleto.`);
  }
  const version = aleatorioHex(4);
  await env.DB.batch([
    ['hero_shortcode', b.shortcode], ['hero_permalink', b.permalink], ['hero_version', version],
    ['hero_mp4_bytes', String(tam['hero.mp4'])], ['hero_webp_bytes', String(tam['hero.webp'])],
  ].map(([k, v]) => env.DB.prepare('INSERT OR REPLACE INTO ig_meta (clave, valor) VALUES (?, ?)').bind(k, v)));
  igCacheArchivos = {};
  return json({ ok: true, version, bytes: tam });
}

async function igArchivo(env, nombre, version) {
  const c = igCacheArchivos[nombre];
  if (c && c.version === version) return c.bytes;
  const { results } = await env.DB.prepare('SELECT datos FROM ig_archivos WHERE nombre = ? ORDER BY parte').bind(nombre).all();
  if (!results.length) return null;
  const partes = results.map((r) => new Uint8Array(r.datos));
  const bytes = new Uint8Array(partes.reduce((s, p) => s + p.length, 0));
  let pos = 0;
  for (const p of partes) { bytes.set(p, pos); pos += p.length; }
  igCacheArchivos[nombre] = { version, bytes };
  return bytes;
}

// Rutas públicas /ig/*: videos.json, thumb/<código>.webp, hero.webp y hero.mp4 (con soporte de Range para Safari).
async function rutaIg(request, env) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return error('Método no permitido.', 405);
  const url = new URL(request.url);
  const ruta = url.pathname.replace(/^\/ig\//, '');
  if (ruta === 'videos.json') {
    const { results } = await env.DB.prepare('SELECT shortcode, permalink, caption, fecha FROM ig_videos ORDER BY orden').all();
    const meta = await igMeta(env);
    return json({
      videos: results.map((v) => ({ ...v, thumb: `/ig/thumb/${v.shortcode}.webp` })),
      hero: meta.hero_shortcode ? { shortcode: meta.hero_shortcode, permalink: meta.hero_permalink,
        poster: `/ig/hero.webp?v=${meta.hero_version}`, video: `/ig/hero.mp4?v=${meta.hero_version}` } : null,
    }, 200, { 'Cache-Control': 'public, max-age=300' });
  }
  let m = /^thumb\/([A-Za-z0-9_-]{5,20})\.webp$/.exec(ruta);
  if (m) {
    const r = await env.DB.prepare('SELECT thumb FROM ig_videos WHERE shortcode = ?').bind(m[1]).first();
    if (!r || !r.thumb) return error('No encontrado.', 404);
    return new Response(new Uint8Array(r.thumb), { headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=604800' } });
  }
  if (IG_ARCHIVOS[ruta]) {
    const meta = await igMeta(env);
    if (!meta.hero_version) return error('No encontrado.', 404);
    const bytes = await igArchivo(env, ruta, meta.hero_version);
    if (!bytes) return error('No encontrado.', 404);
    const base = { 'Content-Type': IG_ARCHIVOS[ruta], 'Cache-Control': 'public, max-age=86400', 'Accept-Ranges': 'bytes', ETag: `"${meta.hero_version}"` };
    const rango = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range') || '');
    if (rango && (rango[1] || rango[2])) {
      let ini, fin;
      if (rango[1]) { ini = Number(rango[1]); fin = rango[2] ? Math.min(Number(rango[2]), bytes.length - 1) : bytes.length - 1; }
      else { ini = Math.max(0, bytes.length - Number(rango[2])); fin = bytes.length - 1; }
      if (ini > fin || ini >= bytes.length) return new Response(null, { status: 416, headers: { ...base, 'Content-Range': `bytes */${bytes.length}` } });
      const trozo = bytes.slice(ini, fin + 1);
      return new Response(request.method === 'HEAD' ? null : trozo, { status: 206, headers: { ...base, 'Content-Range': `bytes ${ini}-${fin}/${bytes.length}`, 'Content-Length': String(trozo.length) } });
    }
    return new Response(request.method === 'HEAD' ? null : bytes, { headers: { ...base, 'Content-Length': String(bytes.length) } });
  }
  return error('No encontrado.', 404);
}

async function rutaApi(request, env, ctx) {
  const url = new URL(request.url);
  const partes = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  const m = request.method;
  if (!env.DB) return error('Falta la base de datos D1 (binding DB).', 503);
  await prepararDB(env);

  switch (partes[0]) {
    case 'config':
      if (m === 'GET') return apiConfig(env);
      break;
    case 'packs':
      if (m === 'GET') return apiPacks(env);
      break;
    case 'checkout':
      if (m === 'POST') return mismoOrigen(request) ? apiCheckout(request, env) : error('Origen no permitido.', 403);
      break;
    case 'pedido':
      if (m === 'GET') return apiPedido(request, env);
      break;
    case 'descarga':
      if (m === 'GET' && partes[1] && partes[2]) return apiDescarga(request, env, partes[1], partes[2]);
      break;
    case 'webhooks':
      if (partes[1] === 'mercadopago' && m === 'POST') return apiWebhookMP(request, env, ctx);
      if (partes[1] === 'flow' && m === 'POST') return apiWebhookFlow(request, env, ctx);
      if (partes[1] === 'paypal' && m === 'POST') return apiWebhookPayPal(request, env, ctx);
      break;
    case 'retorno':
      if (partes[1] === 'mp' && m === 'GET') return apiRetornoMP(request, env, ctx);
      if (partes[1] === 'flow' && (m === 'POST' || m === 'GET')) return apiRetornoFlow(request, env, ctx);
      if (partes[1] === 'paypal' && m === 'GET') return apiRetornoPayPal(request, env, ctx);
      break;
    case 'admin':
      return rutaAdmin(request, env, ctx, partes.slice(1));
    case 'sync':
      if (partes[1] !== 'instagram') break;
      if (!(await igAutorizado(request))) return error('No autorizado.', 401);
      if (partes[2] === 'videos' && m === 'POST') return apiSyncVideos(request, env);
      if (partes[2] === 'archivo' && partes[3] && m === 'PUT') return apiSyncArchivo(request, env, partes[3], url);
      if (partes[2] === 'hero' && m === 'POST') return apiSyncHero(request, env);
      break;
  }
  return error('Ruta no encontrada.', 404);
}

export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api' || pathname.startsWith('/api/')) {
      try {
        return await rutaApi(request, env, ctx);
      } catch (e) {
        console.log('error api', e.stack || e.message);
        return error('Ocurrió un error inesperado. Inténtalo de nuevo.', 500);
      }
    }
    if (pathname.startsWith('/ig/')) {
      try {
        if (!env.DB) return error('Falta la base de datos D1 (binding DB).', 503);
        await prepararDB(env);
        return await rutaIg(request, env);
      } catch (e) {
        console.log('error ig', e.stack || e.message);
        return error('Ocurrió un error inesperado.', 500);
      }
    }
    return env.ASSETS.fetch(request);
  },
};
