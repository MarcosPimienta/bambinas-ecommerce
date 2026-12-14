# Bambinas · tienda en línea (maqueta)

Landing page de Bambinas, panadería y repostería artesanal, con un configurador 3D para armar cajas de torticas.

## Qué hay

- `index.html`: página completa (hero, valores de marca, **Arma tu caja** en 3D, cómo pedir, manifiesto y footer).
- `img/`: foto principal, ilustraciones de los 7 sabores e íconos de marca.

## Tecnología

- HTML, CSS y JavaScript sin framework ni paso de build.
- [Three.js](https://threejs.org/) 0.170.0 desde jsDelivr (import map), con `OrbitControls` y `RoundedBoxGeometry`.
- Google Fonts: Playball (títulos) y Montserrat (texto).

## Correr localmente

Sirve la carpeta con cualquier servidor estático, por ejemplo:

```sh
npx serve .
# o
python3 -m http.server 8000
```

y abre `http://localhost:8000`.

## Estado

Maqueta: precios, pago y datos de contacto aún por definir.
