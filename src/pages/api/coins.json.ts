import type { APIRoute } from "astro";
import { monedas, bloques } from "../../lib/monedas";

/**
 * Endpoint estatico del corpus.
 *
 * Existe para el acople previsto con Uchronia Romae: aquel sitio puede
 * consumir este JSON para ilustrar personajes y etapas con la moneda real del
 * momento, sin duplicar el corpus ni acoplarse a este repositorio.
 *
 * Contrato: `version` cambia cuando cambia la forma de los datos, no cuando
 * cambia su contenido.
 */
export const GET: APIRoute = () => {
  const cuerpo = {
    version: 1,
    generado: new Date().toISOString().slice(0, 10),
    licencia: "Textos del catalogo. Las imagenes conservan la licencia de su institucion.",
    bloques: bloques.map((b) => ({
      id: b.id,
      titulo: b.titulo,
      rango: b.rango,
      sumario: b.sumario
    })),
    monedas: monedas.map((m) => ({
      id: m.id,
      nombre: m.nombre,
      bloque: m.bloque,
      denominacion: m.denominacion,
      metal: m.metal,
      fecha: m.fecha,
      ceca: m.ceca,
      autoridad: m.autoridad,
      anverso: m.anverso,
      reverso: m.reverso,
      mito: m.mito,
      referencias: m.referencias,
      enlacePermanente: m.enlacePermanente,
      etiquetas: m.etiquetas,
      revision: m.revision,
      ficha: `/moneda/${m.id}`,
      imagenes: {
        anverso: m.imagenes.anverso.src,
        reverso: m.imagenes.reverso.src
      }
    }))
  };

  return new Response(JSON.stringify(cuerpo, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=3600"
    }
  });
};
