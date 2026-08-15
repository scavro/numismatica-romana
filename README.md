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

- **Visor de moneda** — volteo en CSS 3D con canto cilíndrico construido por segmentos, arrastre
  para girar y encaje en la cara más cercana.
- **Escaneos tridimensionales reales** — cuando una pieza tiene un modelo glTF con licencia
  libre, la ficha añade una pestaña con geometría de verdad, orbitable, iluminada con un entorno
  de estudio generado en memoria. three.js se carga bajo demanda: las fichas sin modelo no
  descargan ni un byte de él.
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
- **Modo claro y modo oscuro** — el oscuro es el modo por defecto y la identidad del sitio; el
  claro es una decisión explícita del lector, que se recuerda entre páginas.
- **Sin peticiones externas** — nada de CDN, fuentes remotas ni analítica. Cinzel, Cormorant
  Garamond y DM Sans van autoalojadas, las mismas que Uchronia Romae.

## Stack

| Tecnología | Uso |
|-|-|
| **[Astro 6](https://astro.build)** | Sitio estático, sin framework de UI |
| **TypeScript** | Modo estricto |
| **[Zod](https://zod.dev)** | Contrato del corpus |
| **Tailwind (PostCSS)** | Reset y utilidades; el grueso es CSS propio con tokens |
| **WebGL** | Shader de relieve, escrito a mano y sin dependencias |
| **three.js** | Solo para los escaneos glTF, cargado con `import()` dinámico |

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
| `npm run models:report` | Qué escaneos 3D hay declarados y cuáles faltan en disco |
| `npm run models:search` | Busca escaneos en la API abierta del Smithsonian |
| `npm run models:fetch` | Descarga los `.glb` declarados en el corpus |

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
├── components/            # CoinViewer, CoinFace, CoinCard, CoinModel3D
├── scripts/
│   ├── relieve.ts         # shader WebGL de relieve
│   └── modelo3d.ts        # visor glTF con three.js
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

## Los escaneos tridimensionales

Opcionales y minoritarios: muy pocas monedas romanas están escaneadas con licencia libre. Cuando
una pieza declara `modelo3d` **y** el `.glb` está en disco, la ficha muestra una pestaña adicional
con el modelo real; si falta cualquiera de las dos cosas, la ficha se queda con el visor de
siempre y no aparece ninguna pestaña vacía.

```bash
npm run models:report                                   # qué hay declarado
SMITHSONIAN_API_KEY=... npm run models:search           # buscar en Smithsonian Open Access
npm run models:fetch                                    # descargar los .glb
```

La clave de la API se pide gratis en [api.data.gov](https://api.data.gov/signup/) y va por
entorno, nunca en el repositorio.

**Advertencia sobre la cobertura:** la National Numismatic Collection pertenece al National
Museum of American History, y su programa de digitalización 3D está muy escorado hacia moneda
estadounidense. Cuántas de nuestras 53 piezas romanas tienen escaneo es algo que no se sabrá
hasta consultar la API. El corpus está preparado para cualquier número, incluido cero.

Los modelos siguen exactamente la misma regla de procedencia que las fotografías:
`validate:images` bloquea cualquier `.glb` en disco que no declare origen y licencia.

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

## Documentación

| Documento | Para qué |
|-|-|
| [`docs/FUENTES-IMAGENES.md`](docs/FUENTES-IMAGENES.md) | Dónde conseguir las fotografías y qué licencia tiene cada fuente |
| [`docs/VERIFICACION-FICHAS.md`](docs/VERIFICACION-FICHAS.md) | Cómo cerrar las 18 fichas marcadas como `por-verificar` |
| [`docs/DESPLIEGUE.md`](docs/DESPLIEGUE.md) | Configuración de Cloudflare Pages, para cuando haya fotos |
| [`AGENTS.md`](AGENTS.md) | Reglas permanentes del proyecto |

## Licencia

Textos del catálogo © del proyecto. Las imágenes conservan la licencia de su institución de
origen, declarada pieza a pieza en `/creditos`.
