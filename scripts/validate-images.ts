/**
 * Comprueba la coherencia entre lo que el corpus declara sobre las imagenes y
 * lo que hay realmente en `public/`.
 *
 * No exige que las fotografias existan: mientras no esten, la web muestra un
 * facsimil. Lo que si exige es que no haya mentiras, por ejemplo una pieza que
 * declare una licencia concreta sin tener origen, o un fichero huerfano.
 */
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { CoinsFileSchema, type Coin } from "../src/lib/schemas/coin.schema";

const DIR_MONEDAS = join(process.cwd(), "src/data/monedas");
const DIR_ASSETS = join(process.cwd(), "public/assets/monedas");

const errores: string[] = [];

function cargar(): Coin[] {
  return readdirSync(DIR_MONEDAS)
    .filter((f) => f.endsWith(".json"))
    .flatMap((f) => CoinsFileSchema.parse(JSON.parse(readFileSync(join(DIR_MONEDAS, f), "utf8"))));
}

const monedas = cargar();
const idsValidos = new Set(monedas.map((m) => m.id));

for (const moneda of monedas) {
  for (const cara of ["anverso", "reverso"] as const) {
    const imagen = moneda.imagenes[cara];
    const enDisco = existsSync(join(process.cwd(), "public", imagen.src));

    // Una licencia declarada sin origen no se puede comprobar y es peor que
    // no declarar nada.
    if (imagen.licencia !== "pendiente" && !imagen.origen) {
      errores.push(
        `${moneda.id}/${cara}: declara licencia "${imagen.licencia}" pero no tiene URL de origen`
      );
    }

    // Un fichero servido sin procedencia declarada es exactamente el problema
    // que este proyecto quiere evitar.
    if (enDisco && imagen.licencia === "pendiente") {
      errores.push(
        `${moneda.id}/${cara}: la imagen existe en disco pero su licencia sigue como "pendiente"`
      );
    }

    if (enDisco && !imagen.origen) {
      errores.push(`${moneda.id}/${cara}: la imagen existe en disco pero no declara origen`);
    }
  }
}

// Los modelos 3D siguen exactamente la misma regla que las imagenes: nada se
// sirve sin procedencia y licencia declaradas.
for (const moneda of monedas) {
  const modelo = moneda.modelo3d;
  if (!modelo) continue;

  const esperada = `/assets/modelos/${moneda.id}.glb`;
  if (modelo.src !== esperada) {
    errores.push(`${moneda.id}: la ruta del modelo deberia ser ${esperada}`);
  }

  const enDisco = existsSync(join(process.cwd(), "public", modelo.src));

  if (modelo.licencia !== "pendiente" && !modelo.origen) {
    errores.push(
      `${moneda.id}/modelo3d: declara licencia "${modelo.licencia}" pero no tiene URL de origen`
    );
  }
  if (enDisco && modelo.licencia === "pendiente") {
    errores.push(`${moneda.id}/modelo3d: el fichero existe pero su licencia sigue como "pendiente"`);
  }
  if (enDisco && !modelo.origen) {
    errores.push(`${moneda.id}/modelo3d: el fichero existe pero no declara origen`);
  }
}

// Carpetas de assets que no corresponden a ninguna pieza del corpus.
if (existsSync(DIR_ASSETS)) {
  for (const carpeta of readdirSync(DIR_ASSETS, { withFileTypes: true })) {
    if (!carpeta.isDirectory()) continue;
    if (!idsValidos.has(carpeta.name)) {
      errores.push(`public/assets/monedas/${carpeta.name}: carpeta huerfana, sin pieza en el corpus`);
    }
  }
}

const conFoto = monedas.filter(
  (m) =>
    existsSync(join(process.cwd(), "public", m.imagenes.anverso.src)) &&
    existsSync(join(process.cwd(), "public", m.imagenes.reverso.src))
).length;

const conModelo = monedas.filter(
  (m) => m.modelo3d && existsSync(join(process.cwd(), "public", m.modelo3d.src))
).length;
const modelosDeclarados = monedas.filter((m) => m.modelo3d).length;

console.log(`Imagenes: ${conFoto} de ${monedas.length} piezas con las dos caras en disco.`);
console.log(`El resto se sirve con facsimil esquematico.`);
console.log(`Modelos 3D: ${conModelo} en disco de ${modelosDeclarados} declarados.`);

if (errores.length > 0) {
  console.error(`\nErrores (${errores.length}):`);
  for (const e of errores) console.error(`  x ${e}`);
  process.exit(1);
}

console.log("\nValidacion de imagenes correcta.");
