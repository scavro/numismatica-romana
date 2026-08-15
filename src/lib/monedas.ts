import { existsSync } from "node:fs";
import { join } from "node:path";

import { CoinsFileSchema, type Coin, type Bloque } from "./schemas/coin.schema";

import premonetal from "../data/monedas/premonetal.json";
import aesGrave from "../data/monedas/aes-grave.json";
import plataArcaica from "../data/monedas/plata-arcaica.json";
import denario from "../data/monedas/denario.json";
import mitosRepublica from "../data/monedas/mitos-republica.json";
import propaganda from "../data/monedas/propaganda.json";
import guerrasCiviles from "../data/monedas/guerras-civiles.json";
import augusto from "../data/monedas/augusto.json";
import bloquesRaw from "../data/bloques.json";
import glosarioRaw from "../data/glosario.json";

export type BloqueInfo = {
  id: Bloque;
  orden: number;
  titulo: string;
  rango: string;
  sumario: string;
  texto: string;
};

export type TerminoGlosario = {
  termino: string;
  grupo: string;
  definicion: string;
};

const ficheros: unknown[][] = [
  premonetal,
  aesGrave,
  plataArcaica,
  denario,
  mitosRepublica,
  propaganda,
  guerrasCiviles,
  augusto
];

/**
 * Valida en el momento de construir el sitio. Si un JSON del corpus no cumple
 * el contrato, el build falla en lugar de publicar una ficha rota.
 */
function cargarMonedas(): Coin[] {
  const todas = ficheros.flatMap((fichero) => CoinsFileSchema.parse(fichero));

  const vistos = new Set<string>();
  for (const moneda of todas) {
    if (vistos.has(moneda.id)) {
      throw new Error(`Id duplicado en el corpus: ${moneda.id}`);
    }
    vistos.add(moneda.id);
  }

  return todas.sort((a, b) => a.fecha.desde - b.fecha.desde || a.id.localeCompare(b.id));
}

export const monedas: Coin[] = cargarMonedas();

export const bloques: BloqueInfo[] = (bloquesRaw as BloqueInfo[])
  .slice()
  .sort((a, b) => a.orden - b.orden);

export const glosario: TerminoGlosario[] = glosarioRaw as TerminoGlosario[];

export function monedasDeBloque(bloque: Bloque): Coin[] {
  return monedas.filter((m) => m.bloque === bloque);
}

export function bloquePorId(id: Bloque): BloqueInfo {
  const encontrado = bloques.find((b) => b.id === id);
  if (!encontrado) throw new Error(`Bloque desconocido: ${id}`);
  return encontrado;
}

export function monedaPorId(id: string): Coin | undefined {
  return monedas.find((m) => m.id === id);
}

/** Formatea un anio con signo como texto historico legible. */
export function formatearAnio(anio: number): string {
  return anio < 0 ? `${Math.abs(anio)} a. C.` : `${anio} d. C.`;
}

/** Etiquetas unicas ordenadas por frecuencia descendente, para los filtros. */
export function etiquetasFrecuentes(limite = 24): string[] {
  const cuenta = new Map<string, number>();
  for (const moneda of monedas) {
    for (const etiqueta of moneda.etiquetas) {
      cuenta.set(etiqueta, (cuenta.get(etiqueta) ?? 0) + 1);
    }
  }
  return [...cuenta.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limite)
    .map(([etiqueta]) => etiqueta);
}

/**
 * Un modelo declarado en el corpus solo cuenta si su fichero esta en disco.
 * Se resuelve en tiempo de build, asi que la ficha nunca ofrece una pestania
 * que lleve a un hueco vacio.
 */
export function tieneModelo3d(moneda: Coin): boolean {
  if (!moneda.modelo3d) return false;
  return existsSync(join(process.cwd(), "public", moneda.modelo3d.src));
}

/** Metales presentes en el corpus, en orden de aparicion cronologica. */
export function metalesPresentes(): string[] {
  return [...new Set(monedas.map((m) => m.metal))];
}
