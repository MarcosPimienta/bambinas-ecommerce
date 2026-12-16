# Bambinas · tienda en línea

Tienda de Bambinas, panadería y repostería artesanal, hecha con **Next.js** y **React Three Fiber**. El cliente arma su caja de torticas en 3D, la agrega al carrito y finaliza el pedido.

> Estado: maqueta funcional. Precios, pago en línea y datos de contacto están por definir.

## Stack

- [Next.js 16](https://nextjs.org/) (App Router, TypeScript, Turbopack)
- [React Three Fiber](https://r3f.docs.pmnd.rs/) + [drei](https://drei.docs.pmnd.rs/) + [three.js](https://threejs.org/) para la caja 3D
- [Zustand](https://zustand.docs.pmnd.rs/) para el estado del configurador y el carrito (guardado en `localStorage`)
- `next/font` con Playball (títulos) y Montserrat (texto), según el manual de marca

## Desarrollo

```sh
npm install
npm run dev     # http://localhost:3000
npm run build   # build de producción
npm run lint
```

## Estructura

```
src/
  app/
    page.tsx            # Landing: hero, valores, Arma tu caja, cómo pedir, manifiesto
    carrito/page.tsx    # Carrito
    checkout/page.tsx   # Datos, entrega y confirmación (sin cobro todavía)
  components/
    builder/            # Configurador: panel (BoxBuilder) y escena 3D (BoxScene, CardboardBox, Torticas)
    cart/               # Vista del carrito, formulario de checkout y miniatura de caja
    SiteHeader.tsx, SiteFooter.tsx, Logo.tsx
  lib/
    catalog.ts          # Sabores, tamaños de caja, colores y precios (null = por definir)
    logo.ts             # Trazos del logo para SVG y texturas 3D
  store/
    builder.ts          # Estado de la caja que se está armando
    cart.ts             # Carrito persistente
public/img/             # Foto principal, ilustraciones de sabores e íconos
```

## Próximos pasos

- Definir precios en `src/lib/catalog.ts`
- Conectar pago en línea (por ejemplo Wompi o Mercado Pago) en el checkout
- Datos de contacto, ciudad y punto de recogida
