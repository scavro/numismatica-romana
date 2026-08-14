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
