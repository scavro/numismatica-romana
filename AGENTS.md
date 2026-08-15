# AGENTS.md

Instrucciones permanentes para agentes que trabajen en este repositorio.

## Resumen

Catalogo divulgativo de numismatica romana. Periodo cubierto: **753 a. C. — 14 d. C.**, de la
fundacion legendaria de Roma a la muerte de Augusto. Sitio Astro estatico, sin framework de UI.

## Reglas historicas

- El corpus recoge **una sola variante por tipo**, la mayoritaria. Las demas se mencionan en el
  campo `variantes`, no se catalogan aparte.
- Cada pieza necesita al menos una referencia de catalogo: RRC para la Republica, RIC para
  Augusto.
- Si el numero exacto de catalogo no esta contrastado contra CRRO u OCRE, la ficha se marca
  `revision: "por-verificar"` con una `notaRevision` que diga que falta comprobar. **Nunca
  presentar como verificado lo que no se ha comprobado.**
- Usar **Octavio** antes de 27 a. C. y **Augusto** solo para el nombre concedido en 27 a. C.
  Evitar "Octaviano".
- Los pesos y modulos son valores tipicos, no medidas de un ejemplar concreto.
- No inventar tipos, leyendas ni cecas. Si un dato no se sabe, se deja fuera o se marca.

## Reglas sobre imagenes

- El facsimil SVG **no dibuja el tipo** de la moneda. Reproduce solo lo objetivo: modulo, metal,
  leyenda y marca de valor. Inventar la imagen de una moneda es lo contrario de catalogarla.
- Ninguna imagen se sirve sin `origen`, `institucion`, `licencia` y `credito` declarados. El
  validador `validate:images` lo comprueba y falla si detecta un fichero sin procedencia.
- No incorporar imagenes de casas de subastas con derechos reservados.

## Reglas sobre modelos 3D

- `modelo3d` es opcional y minoritario por diseno. La ficha solo muestra la pestania de escaneo
  si el `.glb` existe realmente en disco: nunca una pestania que lleve a un hueco vacio.
- Los modelos siguen la misma regla de procedencia que las imagenes. Un `.glb` en disco sin
  `origen` y sin licencia declarada hace fallar `validate:images`.
- Solo escaneos reales. **No generar geometria de moneda**: un modelo inventado presentado como
  escaneo es una falsificacion, no una ilustracion.
- three.js se carga siempre con `import()` dinamico, para que las fichas sin modelo no lo paguen.

## Reglas tecnicas

- El corpus se valida en tiempo de build (`src/lib/monedas.ts`). Un JSON que no cumpla el
  contrato debe romper el build, no degradarse en silencio.
- El nombre de cada fichero de `src/data/monedas/` debe coincidir con el `bloque` de todas sus
  piezas.
- Las rutas de imagen son deterministas: `/assets/monedas/<id>/<anverso|reverso>.webp`. El
  validador las comprueba.
- Los tokens CSS van prefijados con `--nr-` para poder convivir con Uchronia Romae.
- Sin peticiones a dominios externos: nada de CDN, fuentes remotas ni analitica de terceros.
- El contrato de `/api/coins.json` tiene un campo `version`. Cambiarlo solo cuando cambie la
  forma de los datos, no su contenido.

## Reglas de tema

- Hay dos temas y **todo color debe salir de un token**. Un color fijo en un componente rompe el
  modo claro sin avisar, porque solo se nota mirando.
- El modo oscuro es el defecto, tambien cuando el sistema pide claro: el cambio es siempre una
  decision explicita del lector, y se guarda en `localStorage` bajo `nr-tema`.
- El script que aplica el tema va en `<head>` y es sincrono, para que la pagina no parpadee.
- Los SVG incrustados no pueden llevar colores fijos. Si un atributo de presentacion estorba, se
  mueve el color a una clase CSS (ver el diagrama de `anatomia.astro`).

## Validaciones obligatorias

Ejecutar cuando se toque corpus, esquema o codigo:

```bash
npm run typecheck
npm run validate
npm run build
```

## Formato de respuesta

Al terminar una tarea, indicar: archivos modificados, resumen de cambios, validaciones
ejecutadas, y que ha quedado pendiente o dudoso.
