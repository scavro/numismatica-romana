/**
 * Materializa las fotografias del corpus.
 *
 * Lee el campo `imagenes.<cara>.origen` de cada pieza, descarga el original,
 * lo recorta a cuadrado, lo redimensiona y lo guarda como WebP en
 * `public/assets/monedas/<id>/<cara>.webp`, que es exactamente la ruta que la
 * web busca en tiempo de build.
 *
 * Las piezas sin `origen` se saltan: el sitio seguira mostrando su facsimil.
 *
 *   npm run images:report   Solo informa de que falta, no descarga nada.
 *   npm run images:fetch    Descarga lo que falte.
 *   npm run images:fetch -- --force   Vuelve a descargar aunque ya exista.
 */
import { readFileSync, readdirSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { CoinsFileSchema, type Coin } from "../src/lib/schemas/coin.schema";

const DIR_MONEDAS = join(process.cwd(), "src/data/monedas");
const DIR_SALIDA = join(process.cwd(), "public/assets/monedas");

const TAMANO = 900;
const soloInforme = process.argv.includes("--report");
const forzar = process.argv.includes("--force");

function cargar(): Coin[] {
  return readdirSync(DIR_MONEDAS)
    .filter((f) => f.endsWith(".json"))
    .flatMap((f) => CoinsFileSchema.parse(JSON.parse(readFileSync(join(DIR_MONEDAS, f), "utf8"))));
}

type Tarea = { coin: Coin; cara: "anverso" | "reverso"; origen: string; destino: string };

function planificar(monedas: Coin[]): { tareas: Tarea[]; sinOrigen: string[]; yaEstan: number } {
  const tareas: Tarea[] = [];
  const sinOrigen: string[] = [];
  let yaEstan = 0;

  for (const coin of monedas) {
    for (const cara of ["anverso", "reverso"] as const) {
      const imagen = coin.imagenes[cara];
      const destino = join(process.cwd(), "public", imagen.src);

      if (!imagen.origen) {
        sinOrigen.push(`${coin.id}/${cara}`);
        continue;
      }
      if (existsSync(destino) && !forzar) {
        yaEstan += 1;
        continue;
      }
      tareas.push({ coin, cara, origen: imagen.origen, destino });
    }
  }

  return { tareas, sinOrigen, yaEstan };
}

async function descargar(tarea: Tarea): Promise<void> {
  const respuesta = await fetch(tarea.origen, {
    headers: {
      // Wikimedia y varias colecciones rechazan peticiones sin User-Agent
      // identificable. Conviene poner aqui un contacto real del proyecto.
      "user-agent": "numismatica-romana/0.1 (catalogo divulgativo; contacto pendiente)"
    }
  });

  if (!respuesta.ok) {
    throw new Error(`HTTP ${respuesta.status} al descargar ${tarea.origen}`);
  }

  const bytes = Buffer.from(await respuesta.arrayBuffer());

  // sharp es dependencia de desarrollo: solo hace falta para este script.
  const { default: sharp } = await import("sharp");

  mkdirSync(join(DIR_SALIDA, tarea.coin.id), { recursive: true });

  await sharp(bytes)
    .resize(TAMANO, TAMANO, { fit: "cover", position: "center" })
    .webp({ quality: 86, effort: 5 })
    .toFile(tarea.destino);
}

async function main(): Promise<void> {
  const monedas = cargar();
  const { tareas, sinOrigen, yaEstan } = planificar(monedas);

  console.log(`Corpus: ${monedas.length} piezas, ${monedas.length * 2} caras.`);
  console.log(`  Ya descargadas: ${yaEstan}`);
  console.log(`  Sin URL de origen: ${sinOrigen.length}`);
  console.log(`  Pendientes de descargar: ${tareas.length}`);

  if (sinOrigen.length > 0) {
    console.log("\nCaras sin URL de origen en el corpus:");
    for (const cara of sinOrigen) console.log(`  - ${cara}`);
    console.log(
      "\nPara resolverlas, rellena `imagenes.<cara>.origen`, `institucion`, `licencia` y" +
        " `credito` en src/data/monedas/*.json a partir de la ficha de CRRO u OCRE."
    );
  }

  if (soloInforme || tareas.length === 0) return;

  let bien = 0;
  const fallos: string[] = [];

  for (const tarea of tareas) {
    try {
      await descargar(tarea);
      bien += 1;
      console.log(`  ok ${tarea.coin.id}/${tarea.cara}`);
    } catch (error) {
      const motivo = error instanceof Error ? error.message : String(error);
      fallos.push(`${tarea.coin.id}/${tarea.cara}: ${motivo}`);
      console.error(`  fallo ${tarea.coin.id}/${tarea.cara}: ${motivo}`);
    }
  }

  console.log(`\nDescargadas ${bien} de ${tareas.length}.`);
  if (fallos.length > 0) process.exitCode = 1;
}

void main();
