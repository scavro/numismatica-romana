<div align="center">

# Numismática Romana

**Catálogo divulgativo de la moneda romana, de la fundación de la ciudad a la muerte de Augusto**

_753 a. C. — 14 d. C._

</div>

---

## Qué es

Un recorrido por la moneda romana en ocho etapas, del bronce informe que se pesaba en cada
transacción al sistema monetario de Augusto. Cada pieza tiene ficha propia con su descripción de
anverso y reverso, la explicación del mito que representa, su contexto político, sus referencias
de catálogo y un visor tridimensional.

**53 piezas. 8 etapas. 6 metales y aleaciones.**

## Características

- **Visor 3D real** — volteo en CSS 3D con canto cilíndrico construido por segmentos, arrastre
  para girar y encaje en la cara más cercana.
- **Relieve metálico por WebGL** — un mapa de normales derivado por Sobel de la propia imagen,
  iluminado por una luz que sigue al puntero. Es la luz rasante del flexo de un gabinete, no un
  efecto inventado.
- **Facsímiles honestos** — mientras una pieza no tiene fotografía, se muestra un esquema con su
  módulo, metal, leyenda y marca de valor reales. No dibuja el tipo: inventar la imagen de una
  moneda sería lo contrario de lo que hace un catálogo.
- **Una sola variante por tipo** — se recoge la mayoritaria, y cada ficha explica qué se ha dejado
  fuera.
- **Estado de verificación explícito** — las fichas cuyo número exacto de catálogo falta por
  contrastar se marcan como tales en lugar de presentarse como definitivas.
- **Corpus validado** — esquemas Zod más reglas históricas propias; el build falla antes que
  publicar una ficha rota.
- **Sin peticiones externas** — nada de CDN, fuentes remotas ni analítica.

## Stack

| Tecnología | Uso |
|-|-|
| **[Astro 6](https://astro.build)** | Sitio estático, sin framework de UI |
| **TypeScript** | Modo estricto |
| **[Zod](https://zod.dev)** | Contrato del corpus |
| **Tailwind (PostCSS)** | Reset y utilidades; el grueso es CSS propio con tokens |
| **WebGL** | Shader de relieve, sin dependencias |

**Requisito:** Node `>= 22`.

## Puesta en marcha

```bash
npm install
npm run dev        # http://localhost:4321
```

### Scripts

| Comando | Descripción |
|-|-|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build estático a `dist/` |
| `npm run preview` | Previsualiza el build |
| `npm run typecheck` | TypeScript sin emitir |
| `npm run check` | `astro check` |
| `npm run validate` | Suite completa (corpus + imágenes) |
| `npm run validate:coins` | Solo el corpus |
| `npm run validate:images` | Coherencia entre corpus y ficheros en disco |
| `npm run images:report` | Qué fotografías faltan y por qué |
| `npm run images:fetch` | Descarga, recorta y convierte a WebP las fotografías |

## Estructura

```
src/
├── data/
│   ├── monedas/*.json     # el corpus, un fichero por etapa
│   ├── bloques.json       # descripción de las ocho etapas
│   └── glosario.json
├── lib/
│   ├── schemas/           # contrato Zod de una pieza
│   └── monedas.ts         # carga + validación en tiempo de build
├── components/            # CoinViewer (3D), CoinFace, CoinCard
├── scripts/relieve.ts     # shader WebGL
├── pages/
│   ├── index.astro        # portada
│   ├── tipos.astro        # denominaciones del periodo y equivalencias
│   ├── catalogo.astro     # las 53 piezas, con filtros
│   ├── moneda/[id].astro  # ficha
│   ├── anatomia.astro     # cómo se lee una moneda
│   ├── glosario.astro
│   ├── creditos.astro     # licencias y estado de verificación
│   └── api/coins.json.ts  # el corpus como endpoint
scripts/                   # validadores y descarga de imágenes
```

## Las fotografías

El corpus declara, por cada cara de cada pieza, su URL de origen, la institución, la licencia y
el crédito. Mientras `origen` sea `null`, la web muestra el facsímil esquemático.

Para materializar las fotografías:

1. Rellena `imagenes.<cara>.origen`, `institucion`, `licencia` y `credito` en
   `src/data/monedas/*.json`, a partir de la ficha de CRRO u OCRE de esa pieza.
2. Ejecuta `npm run images:fetch`. Descarga cada original, lo recorta a cuadrado, lo convierte a
   WebP y lo deja en `public/assets/monedas/<id>/<cara>.webp`.
3. `npm run validate:images` comprueba que no queden ficheros sin procedencia declarada.

**Política de licencias.** Se priorizan, por este orden: fondos de la American Numismatic
Society, material de Wikimedia Commons con licencia CC BY o CC BY-SA, y colecciones
institucionales con licencia declarada. Se evitan las imágenes de casas de subastas con derechos
reservados. Toda imagen incorporada aparece listada en `/creditos`.

## Referencias

Las fichas siguen a **Crawford, _Roman Republican Coinage_ (RRC)** para la República y
**_Roman Imperial Coinage_ I², RIC** para Augusto, con enlace permanente a
[CRRO](https://numismatics.org/crro/) y [OCRE](https://numismatics.org/ocre/) de la American
Numismatic Society.

## Acople con Uchronia Romae

El proyecto está diseñado para poder integrarse después con
[Uchronia Romae](https://github.com/scavro/uchronia-romae) sin reescribir nada:

- el corpus vive en JSON validado, independiente de la capa de presentación;
- `/api/coins.json` publica el corpus completo con un campo `version` que solo cambia cuando
  cambia la forma de los datos;
- todos los tokens CSS van prefijados con `--nr-`, de modo que las dos hojas de estilo pueden
  convivir sin colisionar.

La vía más directa de integración es que Uchronia consuma ese endpoint para ilustrar personajes y
etapas con la moneda real del momento. La alternativa, montar estas rutas dentro de aquel sitio
Astro, solo requiere copiar `src/data`, `src/lib` y `src/components`.

## Licencia

Textos del catálogo © del proyecto. Las imágenes conservan la licencia de su institución de
origen, declarada pieza a pieza en `/creditos`.
