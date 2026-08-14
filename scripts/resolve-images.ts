/**
 * Resuelve automaticamente las fotografias de cada pieza a partir de CRRO y
 * OCRE, y escribe el resultado en el corpus.
 *
 * Por que existe: cada ficha ya guarda su `enlacePermanente` a
 * numismatics.org, y esos registros son Linked Open Data. Numishare, el motor
 * que hay detras, sirve el mismo recurso en JSON-LD por negociacion de
 * contenido o anadiendo la extension. Dentro del registro, los ejemplares
 * asociados traen sus imagenes en `foaf:depiction` / `foaf:thumbnail` como
 * `edm:WebResource`, y por convencion de Numishare las URLs terminan en
 * `...obv.jpg` y `...rev.jpg`. Eso permite pasar de RRC 235/1 a la fotografia
 * de anverso y reverso sin intervencion manual.
 *
 * Separacion deliberada de responsabilidades:
 *   images:resolve  -> averigua de donde sale cada foto y lo escribe en el
 *                      corpus, para que quede versionado y revisable.
 *   images:fetch    -> descarga los bytes de lo que el corpus ya declara.
 *
 * Nunca sobrescribe un `origen` puesto a mano: la resolucion automatica es un
 * punto de partida, no una autoridad.
 *
 *   npm run images:resolve            Resuelve lo que falte.
 *   npm run images:resolve -- --dry   Enseña lo que haria, sin escribir.
 *   npm run images:resolve -- --force Revisa tambien las ya resueltas.
 */
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { CoinsFileSchema, type Coin } from "../src/lib/schemas/coin.schema";

const DIR_MONEDAS = join(process.cwd(), "src/data/monedas");

const enSeco = process.argv.includes("--dry");
const forzar = process.argv.includes("--force");

/**
 * Licencia declarada por cada institucion para sus imagenes de coleccion.
 * Si una institucion no esta en esta tabla, la licencia se deja en
 * "pendiente" y `validate:images` impedira servir la imagen hasta que alguien
 * la compruebe a mano. Preferimos bloquear a suponer.
 */
const LICENCIAS_POR_INSTITUCION: Record<string, Coin["imagenes"]["anverso"]["licencia"]> = {
  "american numismatic society": "dominio-publico",
  "münzkabinett berlin": "cc-by-nc-sa",
  "muenzkabinett berlin": "cc-by-nc-sa",
  "staatliche museen zu berlin": "cc-by-nc-sa",
  "british museum": "cc-by-nc-sa",
  "yale university art gallery": "dominio-publico",
  "the cleveland museum of art": "cc0",
  "cleveland museum of art": "cc0",
  "the metropolitan museum of art": "cc0",
  "national numismatic collection": "cc0",
  "smithsonian institution": "cc0",
  "harvard art museums": "pendiente",
  "bibliothèque nationale de france": "pendiente"
};

type Resuelto = {
  anverso?: { url: string; institucion: string };
  reverso?: { url: string; institucion: string };
};

/** Recorre un grafo JSON-LD arbitrario y devuelve todas las cadenas. */
function* cadenas(nodo: unknown): Generator<string> {
  if (typeof nodo === "string") {
    yield nodo;
    return;
  }
  if (Array.isArray(nodo)) {
    for (const hijo of nodo) yield* cadenas(hijo);
    return;
  }
  if (nodo && typeof nodo === "object") {
    for (const valor of Object.values(nodo)) yield* cadenas(valor);
  }
}

const ES_IMAGEN = /\.(jpe?g|png|tiff?)(\?.*)?$/i;

/**
 * Clasifica una URL de imagen como anverso o reverso.
 *
 * Numishare y la mayoria de catalogos institucionales nombran los ficheros con
 * el sufijo `obv` / `rev`, a veces como `.obv.` o `_obverse`. Si una URL no se
 * puede clasificar, se descarta: una imagen de cara desconocida no sirve.
 */
function clasificar(url: string): "anverso" | "reverso" | null {
  const limpia = url.toLowerCase();
  if (/(^|[^a-z])(obv|obverse|anverso|av)([^a-z]|$)/.test(limpia)) return "anverso";
  if (/(^|[^a-z])(rev|reverse|reverso|rv)([^a-z]|$)/.test(limpia)) return "reverso";
  return null;
}

/** Adivina la institucion a partir del host de la URL de la imagen. */
function institucionDeUrl(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    const conocidas: Record<string, string> = {
      "numismatics.org": "American Numismatic Society",
      "ikmk.smb.museum": "Münzkabinett Berlin",
      "britishmuseum.org": "British Museum",
      "media.britishmuseum.org": "British Museum",
      "artgallery.yale.edu": "Yale University Art Gallery",
      "openaccess-cdn.clevelandart.org": "The Cleveland Museum of Art",
      "images.metmuseum.org": "The Metropolitan Museum of Art",
      "ids.si.edu": "National Numismatic Collection",
      "nrs.harvard.edu": "Harvard Art Museums",
      "upload.wikimedia.org": "Wikimedia Commons"
    };
    return conocidas[host] ?? host;
  } catch {
    return "Desconocida";
  }
}

async function consultar(enlace: string): Promise<Resuelto> {
  // Numishare sirve el mismo recurso en JSON-LD anadiendo la extension.
  const url = `${enlace.replace(/\/$/, "")}.jsonld`;

  const respuesta = await fetch(url, {
    headers: {
      accept: "application/ld+json, application/json",
      "user-agent": "numismatica-romana/0.1 (catalogo divulgativo; contacto pendiente)"
    }
  });

  if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status} en ${url}`);

  const documento: unknown = await respuesta.json();
  const resuelto: Resuelto = {};

  for (const cadena of cadenas(documento)) {
    if (!ES_IMAGEN.test(cadena) || !/^https?:\/\//.test(cadena)) continue;
    const cara = clasificar(cadena);
    if (!cara || resuelto[cara]) continue;
    resuelto[cara] = { url: cadena, institucion: institucionDeUrl(cadena) };
  }

  return resuelto;
}

async function main(): Promise<void> {
  const ficheros = readdirSync(DIR_MONEDAS).filter((f) => f.endsWith(".json"));

  let resueltas = 0;
  let sinEnlace = 0;
  let sinImagen = 0;
  const fallos: string[] = [];

  for (const fichero of ficheros) {
    const ruta = join(DIR_MONEDAS, fichero);
    const bruto: unknown = JSON.parse(readFileSync(ruta, "utf8"));
    const monedas = CoinsFileSchema.parse(bruto);
    // Trabajamos sobre el JSON crudo para no perder el formato del fichero.
    const crudo = bruto as Record<string, unknown>[];

    let tocado = false;

    for (const [indice, moneda] of monedas.entries()) {
      const yaTiene =
        moneda.imagenes.anverso.origen !== null && moneda.imagenes.reverso.origen !== null;
      if (yaTiene && !forzar) continue;

      if (!moneda.enlacePermanente) {
        sinEnlace += 1;
        continue;
      }

      let resuelto: Resuelto;
      try {
        resuelto = await consultar(moneda.enlacePermanente);
      } catch (error) {
        fallos.push(`${moneda.id}: ${error instanceof Error ? error.message : String(error)}`);
        continue;
      }

      if (!resuelto.anverso && !resuelto.reverso) {
        sinImagen += 1;
        console.log(`  · ${moneda.id}: el registro no expone imagenes clasificables`);
        continue;
      }

      const entrada = crudo[indice] as Record<string, unknown>;
      const imagenes = entrada.imagenes as Record<string, Record<string, unknown>>;

      for (const cara of ["anverso", "reverso"] as const) {
        const hallado = resuelto[cara];
        if (!hallado) continue;
        // Un `origen` puesto a mano manda sobre la resolucion automatica.
        if (moneda.imagenes[cara].origen !== null && !forzar) continue;

        const licencia =
          LICENCIAS_POR_INSTITUCION[hallado.institucion.toLowerCase()] ?? "pendiente";

        imagenes[cara]!.origen = hallado.url;
        imagenes[cara]!.institucion = hallado.institucion;
        imagenes[cara]!.licencia = licencia;
        imagenes[cara]!.credito =
          licencia === "pendiente"
            ? `${hallado.institucion}. Licencia por confirmar antes de publicar.`
            : `${hallado.institucion}, via ${moneda.enlacePermanente.includes("/crro/") ? "CRRO" : "OCRE"}`;

        tocado = true;
      }

      resueltas += 1;
      console.log(
        `  ok ${moneda.id}: ${resuelto.anverso ? "anverso" : ""}${
          resuelto.anverso && resuelto.reverso ? " + " : ""
        }${resuelto.reverso ? "reverso" : ""}`
      );
    }

    if (tocado && !enSeco) {
      writeFileSync(ruta, `${JSON.stringify(crudo, null, 2)}\n`, "utf8");
    }
  }

  console.log(`\nResueltas: ${resueltas}`);
  console.log(`Sin enlace permanente: ${sinEnlace}`);
  console.log(`Con registro pero sin imagen clasificable: ${sinImagen}`);

  if (fallos.length > 0) {
    console.error(`\nFallos (${fallos.length}):`);
    for (const f of fallos) console.error(`  x ${f}`);
  }

  if (enSeco) {
    console.log("\nEjecucion en seco: no se ha escrito nada.");
  } else if (resueltas > 0) {
    console.log(
      "\nRevisa el diff antes de confirmar, y despues ejecuta `npm run images:fetch`."
    );
  }
}

void main();
