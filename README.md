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
| `npm run images:resolve` | Resuelve el origen de cada foto vía CRRO/OCRE y lo escribe en el corpus |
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

```bash
npm run images:resolve -- --dry   # qué encontraría, sin escribir
npm run images:resolve            # escribe origen, institución y licencia en el corpus
git diff                          # revisar: la resolución automática no es autoridad
npm run images:fetch              # descarga, recorta y convierte a WebP
npm run validate:images           # impide servir nada sin procedencia declarada
```

`images:resolve` aprovecha que cada ficha guarda su enlace permanente a `numismatics.org`: esos
registros son Linked Open Data y exponen las fotografías de sus ejemplares en `foaf:depiction`,
así que de `RRC 235/1` se llega a la imagen sin buscarla a mano. La licencia se deduce de una
tabla por institución; si una institución no está en la tabla, queda como `pendiente` y el
validador **bloquea** esa imagen hasta que alguien la compruebe.

**Dónde buscar y qué se puede usar:** ver [`docs/FUENTES-IMAGENES.md`](docs/FUENTES-IMAGENES.md),
con las fuentes clasificadas por licencia. En resumen: Wikimedia Commons (donación de CNG, CC
BY-SA), Smithsonian, Met, Cleveland y Yale son libres sin condiciones; Münzkabinett Berlin y el
British Museum son excelentes pero **no comerciales**; y las casas de subastas y sus agregadores
no se usan. Toda imagen incorporada aparece listada en `/creditos`.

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
