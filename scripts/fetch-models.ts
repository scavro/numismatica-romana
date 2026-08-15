/**
 * Descarga los escaneos tridimensionales declarados en el corpus.
 *
 * Origen previsto: Smithsonian Open Access, que publica su digitalizacion 3D
 * bajo CC0. Tambien sirve cualquier otra fuente que entregue un glTF binario
 * con licencia libre; el script solo necesita una URL directa al .glb.
 *
 * Aviso honesto sobre la cobertura: la National Numismatic Collection del
 * Smithsonian pertenece al National Museum of American History, y su programa
 * de digitalizacion 3D esta muy escorado hacia moneda estadounidense. Cuantas
 * de nuestras 53 piezas romanas tienen escaneo es algo que no se puede saber
 * sin consultar la API. Por eso el corpus trata `modelo3d` como opcional y
 * minoritario, y la web funciona igual cuando no lo hay.
 *
 *   npm run models:report   Lista lo declarado y lo que falta, sin descargar.
 *   npm run models:search   Consulta la API del Smithsonian por cada pieza.
 *   npm run models:fetch    Descarga los .glb declarados en el corpus.
 */
import { readFileSync, readdirSync, mkdirSync, existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { CoinsFileSchema, type Coin } from "../src/lib/schemas/coin.schema";

const DIR_MONEDAS = join(process.cwd(), "src/data/monedas");
const DIR_MODELOS = join(process.cwd(), "public/assets/modelos");

const soloInforme = process.argv.includes("--report");
const buscar = process.argv.includes("--search");
const forzar = process.argv.includes("--force");

/**
 * Clave de api.data.gov para la API abierta del Smithsonian. Se pide gratis en
 * https://api.data.gov/signup/ y se pasa por entorno; nunca va en el repo.
 */
const CLAVE_SI = process.env.SMITHSONIAN_API_KEY;

const AGENTE = "numismatica-romana/0.1 (catalogo divulgativo; contacto pendiente)";

function cargar(): { fichero: string; monedas: Coin[]; crudo: Record<string, unknown>[] }[] {
  return readdirSync(DIR_MONEDAS)
    .filter((f) => f.endsWith(".json"))
    .map((fichero) => {
      const bruto: unknown = JSON.parse(readFileSync(join(DIR_MONEDAS, fichero), "utf8"));
      return {
        fichero,
        monedas: CoinsFileSchema.parse(bruto),
        crudo: bruto as Record<string, unknown>[]
      };
    });
}

/**
 * Busca en la API abierta del Smithsonian objetos con contenido 3D que
 * coincidan con una pieza.
 *
 * La respuesta se recorre de forma defensiva: en lugar de asumir la forma
 * exacta del documento, se recolectan las URLs que apuntan a un glTF binario y
 * se descartan los objetos que no traen ninguna. Si la API cambia de forma, el
 * script deja de encontrar cosas, pero no escribe basura en el corpus.
 */
async function buscarEnSmithsonian(moneda: Coin): Promise<{ url: string; ficha: string } | null> {
  if (!CLAVE_SI) throw new Error("Falta SMITHSONIAN_API_KEY en el entorno");

  const consulta = [moneda.denominacion, moneda.autoridad.split(",")[0], "Roman coin"]
    .filter(Boolean)
    .join(" ");

  const url = new URL("https://api.si.edu/openaccess/api/v1.0/search");
  url.searchParams.set("api_key", CLAVE_SI);
  url.searchParams.set("q", `${consulta} AND online_media_type:"3D Images"`);
  url.searchParams.set("rows", "10");

  const respuesta = await fetch(url, { headers: { "user-agent": AGENTE } });
  if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status} en la API del Smithsonian`);

  const documento: unknown = await respuesta.json();

  const urls: string[] = [];
  const fichas: string[] = [];

  const recorrer = (nodo: unknown): void => {
    if (typeof nodo === "string") {
      if (/\.glb(\?.*)?$/i.test(nodo) && /^https?:\/\//.test(nodo)) urls.push(nodo);
      if (/^https?:\/\/[^ ]*si\.edu\/object\//.test(nodo)) fichas.push(nodo);
      return;
    }
    if (Array.isArray(nodo)) {
      for (const hijo of nodo) recorrer(hijo);
      return;
    }
    if (nodo && typeof nodo === "object") {
      for (const valor of Object.values(nodo)) recorrer(valor);
    }
  };

  recorrer(documento);

  const primera = urls[0];
  if (!primera) return null;
  return { url: primera, ficha: fichas[0] ?? "https://www.si.edu/openaccess" };
}

async function descargar(url: string, destino: string): Promise<number> {
  const respuesta = await fetch(url, { headers: { "user-agent": AGENTE } });
  if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status} al descargar ${url}`);

  const bytes = Buffer.from(await respuesta.arrayBuffer());
  mkdirSync(DIR_MODELOS, { recursive: true });
  writeFileSync(destino, bytes);
  return bytes.byteLength;
}

async function main(): Promise<void> {
  const ficheros = cargar();
  const todas = ficheros.flatMap((f) => f.monedas);

  const declarados = todas.filter((m) => m.modelo3d !== null);
  const enDisco = declarados.filter(
    (m) => m.modelo3d && existsSync(join(process.cwd(), "public", m.modelo3d.src))
  );

  console.log(`Corpus: ${todas.length} piezas.`);
  console.log(`  Con modelo 3D declarado: ${declarados.length}`);
  console.log(`  Con el fichero .glb ya en disco: ${enDisco.length}`);

  if (soloInforme) {
    for (const m of declarados) {
      const hay = m.modelo3d && existsSync(join(process.cwd(), "public", m.modelo3d.src));
      console.log(`  ${hay ? "ok" : "falta"}  ${m.id} -> ${m.modelo3d?.src}`);
    }
    return;
  }

  if (buscar) {
    if (!CLAVE_SI) {
      console.error(
        "\nFalta SMITHSONIAN_API_KEY. Pide una clave gratuita en https://api.data.gov/signup/\n" +
          "y ejecuta: SMITHSONIAN_API_KEY=... npm run models:search"
      );
      process.exitCode = 1;
      return;
    }

    let encontrados = 0;

    for (const grupo of ficheros) {
      let tocado = false;

      for (const [indice, moneda] of grupo.monedas.entries()) {
        if (moneda.modelo3d && !forzar) continue;

        let hallado: { url: string; ficha: string } | null = null;
        try {
          hallado = await buscarEnSmithsonian(moneda);
        } catch (error) {
          console.error(
            `  x ${moneda.id}: ${error instanceof Error ? error.message : String(error)}`
          );
          continue;
        }

        if (!hallado) continue;

        const entrada = grupo.crudo[indice] as Record<string, unknown>;
        entrada.modelo3d = {
          src: `/assets/modelos/${moneda.id}.glb`,
          origen: hallado.url,
          referencia: hallado.ficha,
          institucion: "Smithsonian Institution",
          licencia: "cc0",
          credito: "Smithsonian Open Access, dominio publico (CC0)",
          descripcion: `Escaneo tridimensional de ${moneda.nombre}, ${moneda.denominacion} de ${moneda.fecha.texto}`
        };

        tocado = true;
        encontrados += 1;
        console.log(`  ok ${moneda.id} -> ${hallado.url}`);
      }

      if (tocado) {
        writeFileSync(
          join(DIR_MONEDAS, grupo.fichero),
          `${JSON.stringify(grupo.crudo, null, 2)}\n`,
          "utf8"
        );
      }
    }

    console.log(`\nModelos localizados: ${encontrados}`);
    if (encontrados > 0) {
      console.log("Revisa el diff y despues ejecuta `npm run models:fetch`.");
    } else {
      console.log(
        "Ninguna coincidencia. Es un resultado plausible: la digitalizacion 3D del\n" +
          "Smithsonian cubre sobre todo moneda estadounidense."
      );
    }
    return;
  }

  // Descarga
  const pendientes = declarados.filter(
    (m) => m.modelo3d?.origen && (forzar || !existsSync(join(process.cwd(), "public", m.modelo3d.src)))
  );

  if (pendientes.length === 0) {
    console.log("\nNada que descargar.");
    return;
  }

  let bien = 0;
  for (const moneda of pendientes) {
    const modelo = moneda.modelo3d;
    if (!modelo?.origen) continue;
    try {
      const bytes = await descargar(modelo.origen, join(process.cwd(), "public", modelo.src));
      bien += 1;
      console.log(`  ok ${moneda.id} (${(bytes / 1024 / 1024).toFixed(1)} MB)`);
    } catch (error) {
      console.error(
        `  x ${moneda.id}: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  console.log(`\nDescargados ${bien} de ${pendientes.length}.`);
  if (bien < pendientes.length) process.exitCode = 1;
}

void main();
