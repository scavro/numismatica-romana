# Fuentes de fotografías

Dónde conseguir fotografías de anverso y reverso de moneda romana, y qué se puede hacer con
cada una. La pregunta que decide todo es si el sitio va a tener algún uso comercial: hay
colecciones excelentes que son **NC**, no comerciales, y usarlas cierra esa puerta para siempre.

## Nivel 1 — libres sin condiciones

Sirven para cualquier uso, incluido el comercial.

| Fuente | Licencia | Qué tiene | Cómo se accede |
|-|-|-|-|
| **[Wikimedia Commons — Category:CNG coins](https://commons.wikimedia.org/wiki/Category:CNG_coins)** | CC BY-SA 3.0 | Classical Numismatic Group donó miles de fotografías de estudio, con anverso y reverso emparejados, de exactamente los tipos republicanos y augusteos de este catálogo. **Es la fuente más útil del conjunto.** | Descarga directa desde `upload.wikimedia.org` |
| **[Smithsonian Open Access](https://www.si.edu/openaccess)** — National Numismatic Collection | CC0 | 1,6 millones de objetos en la colección; la parte digitalizada crece. Incluye [modelos 3D reales](https://3d.si.edu/collections/numismatics) | API pública y volcado en AWS |
| **[The Metropolitan Museum of Art](https://www.metmuseum.org/art/collection)** | CC0 (Open Access) | Fondo de numismática antigua | API `collectionapi.metmuseum.org` |
| **[Cleveland Museum of Art](https://www.clevelandart.org/open-access)** | CC0 | ~30.000 obras en acceso abierto, con moneda antigua | [API abierta](https://www.clevelandart.org/open-access-api) |
| **[Yale University Art Gallery](https://artgallery.yale.edu/using-images)** | Dominio público, sin licencia ni tasa | Colección numismática importante, publicada online desde 2011 | Descarga directa |
| **[American Numismatic Society](https://numismatics.org)** | Ver ficha por objeto | La colección de referencia mundial, y el motor detrás de CRRO y OCRE | API JSON-LD, ver abajo |

## Nivel 2 — buenas, pero no comerciales

Solo si el sitio se queda en divulgación sin ánimo de lucro. Fotografía excelente.

| Fuente | Licencia | Nota |
|-|-|-|
| **[Münzkabinett Berlin (IKMK)](https://ikmk.smb.museum/)** | CC BY-NC-SA | Más de 40.000 objetos, fotografía impecable, fichas muy completas |
| **[Red IKMK](https://ikmk.net/about?lang=en)** | Varía por gabinete | Viena, Múnich, Berna y otros comparten el mismo software |
| **British Museum** | CC BY-NC-SA 4.0 | Fondo enorme de República e Imperio |
| **Bibliothèque nationale de France / Gallica** | Varía | Comprobar objeto a objeto |
| **Harvard Art Museums** | Restringida por defecto | Fichas útiles, imágenes con condiciones |

## Nivel 3 — no usar

Fotografía magnífica y derechos reservados. Aparecen las primeras en cualquier búsqueda, y por
eso conviene decirlo explícitamente.

- Casas de subastas: CNG en su propio sitio, Roma Numismatics, NAC, Heritage.
- Agregadores de subastas: **acsearch**, **CoinArchives**, **VCoins**, **MA-Shops**.
- **Wildwinds**: catálogo utilísimo para identificar tipos, pero las imágenes pertenecen a los
  comerciantes que las cedieron.

Sirven para *verificar* que un tipo existe y cómo es. No para publicar.

## La vía automática: CRRO y OCRE

Es lo que hace que esto sea manejable. Cada ficha del corpus guarda ya su `enlacePermanente` a
`numismatics.org`, y esos registros son Linked Open Data:

- [CRRO API](http://numismatics.org/crro/apis) — República, indexado por RRC
- [OCRE API](http://numismatics.org/ocre/apis) — Imperio, indexado por RIC
- [Nomisma.org APIs](http://nomisma.org/documentation/apis/) — el vocabulario común

Numishare, el motor que hay detrás, sirve el mismo recurso en RDF/XML, Turtle y **JSON-LD** por
negociación de contenido o añadiendo la extensión:

```
https://numismatics.org/crro/id/rrc-235.1.jsonld
```

Dentro, los ejemplares asociados traen sus imágenes en `foaf:depiction` y `foaf:thumbnail` como
`edm:WebResource`, y esos ejemplares proceden de decenas de museos distintos. Es decir: **de RRC
235/1 se llega a la fotografía sin buscarla a mano**, y de paso se sabe de qué institución sale.

`scripts/resolve-images.ts` hace exactamente eso y escribe el resultado en el corpus.

### Flujo completo

```bash
npm run images:resolve -- --dry   # qué encontraría, sin escribir
npm run images:resolve            # escribe origen, institución y licencia en el corpus
git diff                          # revisar: la resolución automática no es autoridad
npm run images:fetch              # descarga, recorta y convierte a WebP
npm run validate:images           # impide servir nada sin procedencia declarada
```

La licencia se deduce de una tabla por institución en `resolve-images.ts`. Si una institución no
está en la tabla, la licencia queda como `pendiente` y el validador **bloquea** la publicación de
esa imagen hasta que alguien la compruebe. Preferimos bloquear a suponer.

## Los escaneos 3D

El Smithsonian publica [modelos 3D de numismática](https://3d.si.edu/collections/numismatics)
bajo CC0, a través de [Smithsonian Open Access](https://www.si.edu/openaccess). Son escaneos
reales por fotogrametría, no relieve derivado de una foto.

El soporte está implementado: `scripts/fetch-models.ts` consulta la API, escribe la procedencia
en el corpus y descarga los `.glb`; `src/scripts/modelo3d.ts` los muestra con three.js cargado
bajo demanda. Se ha verificado de extremo a extremo con un modelo de prueba generado localmente
—carga, orientación de cara, iluminación, órbita— y después retirado.

**Lo que no se sabe todavía:** cuántas piezas romanas de este catálogo tienen escaneo. La
National Numismatic Collection pertenece al National Museum of American History y su
digitalización 3D está muy escorada hacia moneda estadounidense, así que el resultado podría ser
bajo o cero. El corpus trata `modelo3d` como opcional precisamente por eso.

Otras vías, si el Smithsonian no cubre lo que necesitamos:

- **Sketchfab** tiene escaneos de numismática antigua subidos por museos y aficionados, muchos
  con licencia CC. Hay que comprobar la licencia modelo a modelo.
- **Museos con programa de fotogrametría propio**: varios gabinetes europeos publican escaneos
  puntuales de piezas destacadas.
- **Escaneo propio**: la fotogrametría de una moneda es factible con cámara y plato giratorio,
  si en algún momento hay acceso físico a piezas.
