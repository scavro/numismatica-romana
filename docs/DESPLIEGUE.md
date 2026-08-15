# Despliegue en Cloudflare Pages

**Todavía no.** El acuerdo es no publicar hasta tener las fotografías: un catálogo numismático
sin fotos de las piezas no está listo para enseñarse. Esto queda escrito para cuando llegue el
momento.

## Por qué Pages y no Workers

Uchronia Romae usa Cloudflare **Workers** porque necesita servidor: tiene un endpoint que llama a
un modelo de lenguaje. Este proyecto no. `astro build` produce HTML, CSS, JS e imágenes estáticas
en `dist/`, y eso lo sirve **Pages** directamente, sin runtime, sin coste y con CDN global.

Si algún día hiciera falta servidor —una búsqueda con índice, por ejemplo— la migración a Workers
es cambiar el adaptador en `astro.config.mjs`.

## Configuración

En el panel de Cloudflare, **Workers & Pages → Create → Pages → Connect to Git**, y elegir
`scavro/numismatica-romana`.

| Ajuste | Valor |
|-|-|
| Framework preset | Astro |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Root directory | *(vacío)* |
| Node version | `22` |

La versión de Node se fija con una variable de entorno `NODE_VERSION = 22`, o con un fichero
`.nvmrc`. El `package.json` ya declara `engines.node >= 22`.

No hay ninguna variable de entorno secreta que configurar: el sitio es estático y no llama a
ninguna API en tiempo de ejecución. `SMITHSONIAN_API_KEY` es solo para los scripts locales de
descarga, nunca para el build.

## Antes de publicar

```bash
npm run validate   # corpus + procedencia de imágenes y modelos
npm run typecheck
npm run build
```

Merece la pena que el despliegue falle si el corpus está roto. Si se quiere, se cambia el build
command a `npm run validate && npm run build`.

## Dominio

Pages da un `*.pages.dev` automático. Si se usa un dominio propio, hay que actualizar `site` en
`astro.config.mjs`, porque de ahí salen la URL canónica, las etiquetas Open Graph y el sitemap.

## Cabeceras

Opcional, pero recomendable dado que el sitio no hace ninguna petición externa: un fichero
`public/_headers` permite una política de seguridad de contenido estricta.

```
/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; font-src 'self'; connect-src 'self'
```

Conviene comprobarlo en una previsualización antes de aplicarlo a producción: el visor 3D y el
shader de relieve cargan sus recursos desde el propio origen, pero cualquier cambio futuro que
introduzca un recurso externo chocaría con esa política, que es justamente la intención.
