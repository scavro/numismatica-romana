/**
 * Ejecuta toda la suite de validacion en orden.
 * Uso: npm run validate
 */
import { spawnSync } from "node:child_process";

const validadores = [
  { nombre: "corpus", script: "scripts/validate-coins.ts" },
  { nombre: "imagenes", script: "scripts/validate-images.ts" }
];

let fallos = 0;

for (const validador of validadores) {
  console.log(`\n=== ${validador.nombre} ===`);
  const resultado = spawnSync("npx", ["tsx", validador.script], { stdio: "inherit" });
  if (resultado.status !== 0) fallos += 1;
}

console.log("");
if (fallos > 0) {
  console.error(`${fallos} de ${validadores.length} validadores han fallado.`);
  process.exit(1);
}
console.log(`Los ${validadores.length} validadores han pasado.`);
