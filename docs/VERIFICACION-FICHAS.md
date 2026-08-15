# Cómo contrastar las fichas pendientes

Hay **18 fichas** marcadas como `por-verificar`. En todas ellas el tipo, la datación aproximada y
el contexto histórico son sólidos; lo que falta por confirmar es la **subdivisión exacta del
número de catálogo** y, en algún caso, un detalle concreto de la descripción.

No hace falta ser numismático para cerrarlas. Es un trabajo mecánico de comparar dos cosas.

## El procedimiento, ficha a ficha

1. **Abre el enlace de CRRO u OCRE** que aparece abajo para esa pieza.
2. **Compara tres cosas** con lo que dice nuestra ficha:
   - la **descripción del anverso y del reverso** (en inglés, en la ficha de la ANS);
   - la **leyenda** exacta, letra por letra, incluidos los puntos de interpunción;
   - la **datación** y la **ceca**.
3. **Decide:**
   - **Coinciden** → cambia `"revision": "por-verificar"` por `"revision": "verificada"` y borra la
     línea `notaRevision`. Listo.
   - **No coinciden** → busca la subdivisión correcta. En CRRO, la página de la serie
     (por ejemplo `rrc-480` sin el `/8`) lista todas las variantes; encuentra la que sí encaja,
     corrige `referencias.rrc` y `enlacePermanente`, y entonces márcala como verificada.
   - **No hay forma de saberlo** → déjala como está y anota en `notaRevision` qué has descartado.
     Una duda documentada vale más que una certeza inventada.
4. Al terminar, ejecuta `npm run validate` y `npm run build`.

## Un truco que ahorra tiempo

La URL de CRRO acepta la serie sin subdivisión:

```
https://numismatics.org/crro/id/rrc-480        → todas las variantes de la serie 480
https://numismatics.org/crro/id/rrc-480.8      → una variante concreta
```

Si la subdivisión concreta da error 404 o muestra algo que no encaja, sube a la serie y recorre
las variantes desde ahí. En OCRE funciona igual con `ric.1(2).aug.<número>`.

## Si prefieres ir por lo seguro

Las fuentes de papel son la autoridad última, por si alguna ficha se resiste:

- **Crawford, _Roman Republican Coinage_** (1974), los dos volúmenes. Es *la* referencia.
- **_Roman Imperial Coinage_ I²** (Sutherland y Carson, 1984) para Augusto.
- **Wildwinds** y **acsearch** sirven para *identificar* un tipo rápidamente por su imagen, aunque
  sus fotografías no se puedan publicar. Para verificar valen; para ilustrar, no.

## Las 18 fichas

### Denario de Luna en biga

- **Ficha del sitio:** `/moneda/denario-luna-biga`
- **Referencia declarada:** RRC 187/1
- **Comprobar en CRRO:** https://numismatics.org/crro/id/rrc-187.1
- **Qué falta:** Tipo y periodo solidos, pero conviene confirmar en CRRO la subdivision exacta de RRC 187 y el rango de fechas antes de darlo por cerrado.
- **Corpus:** `src/data/monedas/denario.json` → `id: "denario-luna-biga"`

### Denario de L. Cesio con los Lares Prestites

- **Ficha del sitio:** `/moneda/caesius-lares-praestites`
- **Referencia declarada:** RRC 298/1
- **Comprobar en CRRO:** https://numismatics.org/crro/id/rrc-298.1
- **Qué falta:** Confirmar en CRRO la lectura exacta de la leyenda y las variantes de control de RRC 298/1.
- **Corpus:** `src/data/monedas/mitos-republica.json` → `id: "caesius-lares-praestites"`

### Aureo de Sila con la cuadriga triunfal

- **Ficha del sitio:** `/moneda/sulla-imperator-cuadriga`
- **Referencia declarada:** RRC 359/1
- **Comprobar en CRRO:** https://numismatics.org/crro/id/rrc-359.1
- **Qué falta:** Confirmar en CRRO la correspondencia exacta entre RRC 359/1 y 359/2 y la denominacion de cada uno.
- **Corpus:** `src/data/monedas/propaganda.json` → `id: "sulla-imperator-cuadriga"`

### Denario de Procilio con Juno Sospita

- **Ficha del sitio:** `/moneda/procilius-juno-sospita`
- **Referencia declarada:** RRC 379/1
- **Comprobar en CRRO:** https://numismatics.org/crro/id/rrc-379.1
- **Qué falta:** Verificar en CRRO la presencia y posicion exacta de S·C y de la serpiente en la variante mayoritaria de RRC 379/1.
- **Corpus:** `src/data/monedas/mitos-republica.json` → `id: "procilius-juno-sospita"`

### Denario de Pomponio Musa con Clio

- **Ficha del sitio:** `/moneda/pomponius-musa-clio`
- **Referencia declarada:** RRC 410/5
- **Comprobar en CRRO:** https://numismatics.org/crro/id/rrc-410.5
- **Qué falta:** La serie RRC 410 es segura; conviene confirmar en CRRO que la subdivision /5 corresponde exactamente a Clio y no a otra Musa.
- **Corpus:** `src/data/monedas/mitos-republica.json` → `id: "pomponius-musa-clio"`

### Aureo triunfal de Cesar

- **Ficha del sitio:** `/moneda/caesar-aureo-vesta`
- **Referencia declarada:** RRC 466/1
- **Comprobar en CRRO:** https://numismatics.org/crro/id/rrc-466.1
- **Qué falta:** Confirmar en CRRO la identificacion de la figura del anverso y la titulatura exacta de RRC 466/1.
- **Corpus:** `src/data/monedas/propaganda.json` → `id: "caesar-aureo-vesta"`

### Denario de los hijos de Pompeyo en Hispania

- **Ficha del sitio:** `/moneda/pompeyo-hijos-hispania`
- **Referencia declarada:** RRC 469/1
- **Comprobar en CRRO:** https://numismatics.org/crro/id/rrc-469.1
- **Qué falta:** Confirmar en CRRO la composicion exacta del reverso de RRC 469/1 y la titulatura de Cn. Pompeius filius.
- **Corpus:** `src/data/monedas/propaganda.json` → `id: "pompeyo-hijos-hispania"`

### Denario del retrato de Cesar

- **Ficha del sitio:** `/moneda/caesar-retrato-dict-perpetuo`
- **Referencia declarada:** RRC 480/8
- **Comprobar en CRRO:** https://numismatics.org/crro/id/rrc-480.8
- **Qué falta:** La serie RRC 480 tiene muchas subdivisiones segun monetario y titulatura; confirmar en CRRO que /8 es la que empareja DICT PERPETVO con L. Aemilius Buca.
- **Corpus:** `src/data/monedas/propaganda.json` → `id: "caesar-retrato-dict-perpetuo"`

### Denario de Octavio, hijo del divino

- **Ficha del sitio:** `/moneda/octavio-divi-filius`
- **Referencia declarada:** RRC 535/1
- **Comprobar en CRRO:** https://numismatics.org/crro/id/rrc-535.1
- **Qué falta:** Confirmar en CRRO la subdivision exacta de RRC 535 y su datacion; existen tipos muy proximos con distinta titulatura.
- **Corpus:** `src/data/monedas/guerras-civiles.json` → `id: "octavio-divi-filius"`

### Denario de la corona civica

- **Ficha del sitio:** `/moneda/augusto-ob-civis-servatos`
- **Referencia declarada:** RIC I² 277
- **Comprobar en OCRE:** https://numismatics.org/ocre/id/ric.1(2).aug.277
- **Qué falta:** Confirmar en OCRE la ceca y el rango de fechas de RIC I² 277; la atribucion a Colonia Patricia se discute.
- **Corpus:** `src/data/monedas/augusto.json` → `id: "augusto-ob-civis-servatos"`

### Sestercio de oricalco

- **Ficha del sitio:** `/moneda/augusto-sestercio-oricalco`
- **Referencia declarada:** RIC I² 377
- **Comprobar en OCRE:** https://numismatics.org/ocre/id/ric.1(2).aug.377
- **Qué falta:** Confirmar en OCRE la referencia concreta de la serie de triunviros monetales; RIC I² 377 corresponde a un magistrado especifico.
- **Corpus:** `src/data/monedas/augusto.json` → `id: "augusto-sestercio-oricalco"`

### Dupondio de oricalco

- **Ficha del sitio:** `/moneda/augusto-dupondio-oricalco`
- **Referencia declarada:** RIC I² 379
- **Comprobar en OCRE:** https://numismatics.org/ocre/id/ric.1(2).aug.379
- **Qué falta:** Confirmar en OCRE la referencia exacta del dupondio dentro de la serie de triunviros monetales.
- **Corpus:** `src/data/monedas/augusto.json` → `id: "augusto-dupondio-oricalco"`

### Denario SIGNIS RECEPTIS

- **Ficha del sitio:** `/moneda/augusto-signis-receptis`
- **Referencia declarada:** RIC I² 287
- **Comprobar en OCRE:** https://numismatics.org/ocre/id/ric.1(2).aug.287
- **Qué falta:** Confirmar en OCRE la ceca de RIC I² 287 y si la leyenda del anverso corresponde a esta variante concreta.
- **Corpus:** `src/data/monedas/augusto.json` → `id: "augusto-signis-receptis"`

### Denario del cometa de Julio

- **Ficha del sitio:** `/moneda/augusto-cometa-divus-iulius`
- **Referencia declarada:** RIC I² 37
- **Comprobar en OCRE:** https://numismatics.org/ocre/id/ric.1(2).aug.37
- **Qué falta:** Confirmar en OCRE la subdivision exacta de RIC I² 37 y la orientacion de la cola en la variante mayoritaria.
- **Corpus:** `src/data/monedas/augusto.json` → `id: "augusto-cometa-divus-iulius"`

### Denario del Capricornio

- **Ficha del sitio:** `/moneda/augusto-capricornio`
- **Referencia declarada:** RIC I² 126
- **Comprobar en OCRE:** https://numismatics.org/ocre/id/ric.1(2).aug.126
- **Qué falta:** Confirmar en OCRE la correspondencia de RIC I² 126 con la variante que incluye timon y cornucopia.
- **Corpus:** `src/data/monedas/augusto.json` → `id: "augusto-capricornio"`

### Denario del toro de Lugdunum

- **Ficha del sitio:** `/moneda/augusto-toro-lugdunum`
- **Referencia declarada:** RIC I² 167
- **Comprobar en OCRE:** https://numismatics.org/ocre/id/ric.1(2).aug.167
- **Qué falta:** Confirmar en OCRE la subdivision de RIC I² 167 y la direccion de la embestida en la variante mayoritaria.
- **Corpus:** `src/data/monedas/augusto.json` → `id: "augusto-toro-lugdunum"`

### As del altar de Lugdunum

- **Ficha del sitio:** `/moneda/augusto-as-altar-lugdunum`
- **Referencia declarada:** RIC I² 230
- **Comprobar en OCRE:** https://numismatics.org/ocre/id/ric.1(2).aug.230
- **Qué falta:** Confirmar en OCRE que RIC I² 230 corresponde al grupo de titulatura descrito; la serie del altar tiene varios grupos.
- **Corpus:** `src/data/monedas/augusto.json` → `id: "augusto-as-altar-lugdunum"`

### Cuadrante de los triunviros monetales

- **Ficha del sitio:** `/moneda/augusto-quadrans`
- **Referencia declarada:** RIC I² 420
- **Comprobar en OCRE:** https://numismatics.org/ocre/id/ric.1(2).aug.420
- **Qué falta:** Confirmar en OCRE la referencia concreta dentro de la serie de cuadrantes de triunviros monetales.
- **Corpus:** `src/data/monedas/augusto.json` → `id: "augusto-quadrans"`

---

Cuando cierres una, el catálogo deja de mostrar la etiqueta «Referencia por verificar» en esa
pieza, y desaparece del listado de `/creditos`. Todo automático: solo hay que tocar el JSON.
