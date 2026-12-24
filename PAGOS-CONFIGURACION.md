# Packs digitales: configuración en Cloudflare

El sitio sigue siendo estático. El archivo `worker/index.js` agrega la parte de servidor
para cobrar con Mercado Pago, Flow y PayPal, entregar las descargas y alimentar el panel `/admin/`.

## 1. Base de datos D1
Cloudflare → Storage & Databases → D1 → **Create database** → nombre `vendolanas-db`.
El **Database ID** ya está en `wrangler.jsonc`.
Las tablas se crean solas la primera vez que alguien usa la API.

## 2. Secrets del Worker
Cloudflare → Workers & Pages → (tu Worker) → Settings → Variables and Secrets → **Add** → tipo *Secret*:

| Nombre | Valor |
|---|---|
| `MP_ACCESS_TOKEN` | Access Token de Mercado Pago (producción: empieza con `APP_USR-`; pruebas: `TEST-`) |
| `FLOW_API_KEY` | API Key de Flow |
| `FLOW_SECRET_KEY` | Secret Key de Flow |
| `PAYPAL_CLIENT_ID` | Client ID de la app de PayPal, pestaña **Live** |
| `PAYPAL_SECRET` | Secret de la misma app, pestaña **Live** |
| `ADMIN_PASSWORD` | Contraseña larga para entrar a `/admin/` |
| `MP_WEBHOOK_SECRET` | (opcional) Clave secreta de webhooks de Mercado Pago |
| `RESEND_API_KEY` | (opcional) Para enviar el enlace por correo; además completa `EMAIL_FROM` en `wrangler.jsonc` |

La Public Key de Mercado Pago no se necesita: el pago se hace en la página de Mercado Pago (Checkout Pro).
Para probar Flow en sandbox cambia `FLOW_API_URL` a `https://sandbox.flow.cl/api` y usa las credenciales de sandbox.

### PayPal
1. Con una cuenta **Business**, entra a https://developer.paypal.com/dashboard/ → **Apps & Credentials** → **Live** → **Create App**.
2. Copia el *Client ID* y el *Secret* a los secrets de la tabla. PayPal aparece en el carrito cuando están los dos.
3. PayPal no acepta pesos chilenos: se cobra en dólares con el valor que se define en `/admin/` → Packs → **PayPal: valor del dólar**.
4. Para que PayPal ofrezca pagar con tarjeta sin cuenta: Configuración de la cuenta → **Pagos en el sitio web** →
   *Preferencias del sitio web* → **Actualizar** → *Cuenta PayPal opcional* → **Activado**.
5. (Opcional) En la misma app, **Add Webhook** con `https://vendolanas.cl/api/webhooks/paypal` y los eventos
   *Checkout order approved* y *Payment capture completed*. Sirve si el cliente cierra la ventana antes de volver a la tienda.

Para probar en sandbox cambia `PAYPAL_API_URL` a `https://api-m.sandbox.paypal.com` y usa las credenciales de la pestaña *Sandbox*.

## 3. Subir el PDF
El repositorio es público, por eso los PDF **no** se guardan aquí. Entra a `https://vendolanas.cl/admin/`
→ pestaña **Packs** → elige el PDF → **Subir PDF**. El pack solo se puede comprar cuando tiene su PDF.

## Direcciones que usan los medios de pago
- Mercado Pago (aviso de pago): `https://vendolanas.cl/api/webhooks/mercadopago` (se envía sola en cada pago).
- Flow (confirmación): `https://vendolanas.cl/api/webhooks/flow` (se envía sola en cada pago).
