/**
 * Valida el corpus contra el contrato Zod y contra reglas historicas propias
 * que el esquema por si solo no puede expresar.
 *
 * Uso: npm run validate:coins
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { CoinsFileSchema, BLOQUES, type Coin } from "../src/lib/schemas/coin.schema";

const DIR_MONEDAS = join(process.cwd(), "src/data/monedas");
const DIR_BLOQUES = join(process.cwd(), "src/data/bloques.json");

/** Limites del periodo cubierto: fundacion legendaria y muerte de Augusto. */
const ANIO_MINIMO = -753;
const ANIO_MAXIMO = 14;

type Problema = { nivel: "error" | "aviso"; mensaje: string };

const problemas: Problema[] = [];
const error = (m: string) => problemas.push({ nivel: "error", mensaje: m });
const aviso = (m: string) => problemas.push({ nivel: "aviso", mensaje: m });

function cargar(): Coin[] {
  const ficheros = readdirSync(DIR_MONEDAS).filter((f) => f.endsWith(".json"));
  if (ficheros.length === 0) {
    error("No hay ficheros de corpus en src/data/monedas");
    return [];
  }

  const monedas: Coin[] = [];
  for (const fichero of ficheros) {
    const bruto: unknown = JSON.parse(readFileSync(join(DIR_MONEDAS, fichero), "utf8"));
    const resultado = CoinsFileSchema.safeParse(bruto);
    if (!resultado.success) {
      for (const issue of resultado.error.issues) {
        error(`${fichero} -> ${issue.path.join(".")}: ${issue.message}`);
      }
      continue;
    }

    // El nombre del fichero debe coincidir con el bloque de todas sus piezas.
    const bloqueEsperado = fichero.replace(/\.json$/, "");
    for (const moneda of resultado.data) {
      if (moneda.bloque !== bloqueEsperado) {
        error(`${fichero} -> ${moneda.id}: bloque "${moneda.bloque}" no coincide con el fichero`);
      }
    }

    monedas.push(...resultado.data);
  }
  return monedas;
}

function comprobarIdsUnicos(monedas: Coin[]): void {
  const vistos = new Map<string, number>();
  for (const m of monedas) vistos.set(m.id, (vistos.get(m.id) ?? 0) + 1);
  for (const [id, n] of vistos) {
    if (n > 1) error(`Id duplicado ${n} veces: ${id}`);
  }
}

function comprobarPeriodo(monedas: Coin[]): void {
  for (const m of monedas) {
    if (m.fecha.desde < ANIO_MINIMO || m.fecha.hasta > ANIO_MAXIMO) {
      error(
        `${m.id}: fecha ${m.fecha.desde}..${m.fecha.hasta} fuera del periodo cubierto ` +
          `(${ANIO_MINIMO}..${ANIO_MAXIMO})`
      );
    }
  }
}

function comprobarRutasDeImagen(monedas: Coin[]): void {
  for (const m of monedas) {
    for (const cara of ["anverso", "reverso"] as const) {
      const esperada = `/assets/monedas/${m.id}/${cara}.webp`;
      if (m.imagenes[cara].src !== esperada) {
        error(`${m.id}: la ruta de imagen de ${cara} deberia ser ${esperada}`);
      }
    }
  }
}

function comprobarCoherenciaDeMetal(monedas: Coin[]): void {
  // El oricalco solo existe en Roma a partir de la reforma de Augusto.
  for (const m of monedas) {
    if (m.metal === "oricalco" && m.fecha.desde < -25) {
      error(`${m.id}: oricalco datado en ${m.fecha.desde}, anterior a la reforma augustea`);
    }
    // La acunacion de piezas de mas de 200 g no es viable tecnicamente.
    if (m.tecnica === "acunacion" && m.pesoG !== null && m.pesoG > 200) {
      error(`${m.id}: ${m.pesoG} g acunados no es plausible; deberia ser fundicion`);
    }
  }
}

function comprobarReferencias(monedas: Coin[]): void {
  for (const m of monedas) {
    const enlace = m.enlacePermanente;
    if (!enlace) continue;

    const esRepublicano = enlace.includes("/crro/");
    const esImperial = enlace.includes("/ocre/");
    if (!esRepublicano && !esImperial) {
      aviso(`${m.id}: el enlace permanente no apunta ni a CRRO ni a OCRE`);
      continue;
    }
    if (esRepublicano && !m.referencias.rrc) {
      error(`${m.id}: enlace a CRRO sin numero RRC`);
    }
    if (esImperial && !m.referencias.ric) {
      error(`${m.id}: enlace a OCRE sin numero RIC`);
    }
  }
}

function comprobarBloques(monedas: Coin[]): void {
  const bloquesDeclarados: { id: string }[] = JSON.parse(readFileSync(DIR_BLOQUES, "utf8"));
  const ids = new Set(bloquesDeclarados.map((b) => b.id));

  for (const bloque of BLOQUES) {
    if (!ids.has(bloque)) error(`El bloque "${bloque}" del esquema no esta descrito en bloques.json`);
    if (!monedas.some((m) => m.bloque === bloque)) {
      aviso(`El bloque "${bloque}" no tiene ninguna pieza en el corpus`);
    }
  }
}

function informarDeRevision(monedas: Coin[]): void {
  const pendientes = monedas.filter((m) => m.revision === "por-verificar");
  if (pendientes.length === 0) return;

  console.log(`\nFichas marcadas como por verificar (${pendientes.length}):`);
  for (const m of pendientes) {
    console.log(`  - ${m.id}: ${m.notaRevision ?? "sin nota"}`);
  }
}

function informarDeImagenes(monedas: Coin[]): void {
  const sinOrigen = monedas.filter(
    (m) => m.imagenes.anverso.origen === null || m.imagenes.reverso.origen === null
  );
  console.log(
    `\nImagenes: ${monedas.length - sinOrigen.length} de ${monedas.length} piezas tienen origen ` +
      `asignado para ambas caras.`
  );
}

function main(): void {
  const monedas = cargar();

  comprobarIdsUnicos(monedas);
  comprobarPeriodo(monedas);
  comprobarRutasDeImagen(monedas);
  comprobarCoherenciaDeMetal(monedas);
  comprobarReferencias(monedas);
  comprobarBloques(monedas);

  const errores = problemas.filter((p) => p.nivel === "error");
  const avisos = problemas.filter((p) => p.nivel === "aviso");

  console.log(`Corpus: ${monedas.length} piezas en ${BLOQUES.length} bloques.`);

  if (avisos.length > 0) {
    console.log(`\nAvisos (${avisos.length}):`);
    for (const a of avisos) console.log(`  ! ${a.mensaje}`);
  }

  if (errores.length > 0) {
    console.error(`\nErrores (${errores.length}):`);
    for (const e of errores) console.error(`  x ${e.mensaje}`);
    process.exit(1);
  }

  informarDeRevision(monedas);
  informarDeImagenes(monedas);
  console.log("\nValidacion del corpus correcta.");
}

main();
