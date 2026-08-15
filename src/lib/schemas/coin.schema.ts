import { z } from "zod";

/**
 * Contrato de una pieza del catalogo.
 *
 * Decisiones de modelado:
 * - Las fechas se guardan como anios enteros con signo (negativo = a. C.) para
 *   poder ordenar y filtrar sin parsear texto. `-753` es 753 a. C., `14` es
 *   14 d. C. No existe el anio 0 en la cronologia historica, y el validador lo
 *   rechaza.
 * - `revision` es deliberadamente explicito: distingue lo verificado contra
 *   fuente numismatica de lo que todavia depende de memoria bibliografica.
 *   La web muestra un marcador discreto en las fichas `por-verificar`.
 * - `imagenes` describe el origen y la licencia de cada foto aunque el fichero
 *   todavia no exista en disco: el catalogo es utilizable antes de tener las
 *   fotografias, y `scripts/fetch-images.ts` las materializa despues.
 */

export const BLOQUES = [
  "premonetal",
  "aes-grave",
  "plata-arcaica",
  "denario",
  "mitos-republica",
  "propaganda",
  "guerras-civiles",
  "augusto"
] as const;

export const METALES = [
  "bronce",
  "cobre",
  "plata",
  "oro",
  "oricalco",
  "electro"
] as const;

export const TECNICAS = ["fundicion", "acunacion"] as const;

export const REVISIONES = ["verificada", "por-verificar"] as const;

const anioHistorico = z
  .number()
  .int()
  .min(-800)
  .max(50)
  .refine((n) => n !== 0, { message: "No existe el anio 0 en la cronologia historica" });

export const FechaSchema = z
  .object({
    desde: anioHistorico,
    hasta: anioHistorico,
    texto: z.string().min(3).max(80)
  })
  .refine((f) => f.desde <= f.hasta, {
    message: "`desde` debe ser anterior o igual a `hasta`"
  });

export const CaraSchema = z.object({
  descripcion: z.string().min(20).max(600),
  leyenda: z.string().max(120).optional(),
  leyendaTraducida: z.string().max(200).optional()
});

export const LICENCIAS = [
  "dominio-publico",
  "cc0",
  "cc-by",
  "cc-by-sa",
  "cc-by-nc-sa",
  "pendiente"
] as const;

export const ImagenSchema = z.object({
  /** Ruta local servida por el sitio. Puede no existir aun en disco. */
  src: z.string().regex(/^\/assets\/monedas\/[a-z0-9-]+\/(anverso|reverso)\.webp$/),
  /** URL de descarga directa del original. `null` mientras no se haya localizado. */
  origen: z.string().url().nullable(),
  /** Pagina de referencia del objeto (no el fichero) para citar la fuente. */
  referencia: z.string().url().nullable(),
  institucion: z.string().min(2).max(120),
  licencia: z.enum(LICENCIAS),
  credito: z.string().min(2).max(200),
  alt: z.string().min(15).max(300)
});

/**
 * Modelo tridimensional real de la pieza, escaneado por fotogrametria.
 *
 * Es opcional y sera minoritario: muy pocas monedas romanas estan escaneadas
 * con licencia libre. Cuando existe, sustituye al volteo simulado por la
 * geometria de verdad. Cuando no, el visor de siempre sigue funcionando.
 */
export const Modelo3DSchema = z.object({
  src: z.string().regex(/^\/assets\/modelos\/[a-z0-9-]+\.glb$/),
  origen: z.string().url().nullable(),
  referencia: z.string().url().nullable(),
  institucion: z.string().min(2).max(120),
  licencia: z.enum(LICENCIAS),
  credito: z.string().min(2).max(200),
  descripcion: z.string().min(15).max(300)
});

export const MitoSchema = z.object({
  titulo: z.string().min(3).max(90),
  texto: z.string().min(80).max(1200)
});

export const CoinSchema = z.object({
  id: z
    .string()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "El id debe ser un slug en minusculas"),
  nombre: z.string().min(4).max(120),
  bloque: z.enum(BLOQUES),
  denominacion: z.string().min(2).max(60),
  metal: z.enum(METALES),
  tecnica: z.enum(TECNICAS),
  pesoG: z.number().positive().max(2600).nullable(),
  diametroMm: z.number().positive().max(200).nullable(),
  /** Solo para lingotes y piezas no circulares: alto x ancho en mm. */
  dimensionesMm: z
    .object({ alto: z.number().positive(), ancho: z.number().positive() })
    .nullable()
    .optional(),
  fecha: FechaSchema,
  ceca: z.string().min(2).max(80),
  autoridad: z.string().min(2).max(120),
  anverso: CaraSchema,
  reverso: CaraSchema,
  mito: MitoSchema.nullable(),
  significado: z.string().min(80).max(1400),
  /**
   * Nota sobre las variantes del tipo. El catalogo recoge solo la variante
   * mayoritaria; este campo explica que se ha dejado fuera y por que.
   */
  variantes: z.string().max(600).nullable(),
  referencias: z
    .object({
      rrc: z.string().max(40).optional(),
      ric: z.string().max(40).optional(),
      sydenham: z.string().max(40).optional(),
      bmcrr: z.string().max(60).optional(),
      hn: z.string().max(40).optional()
    })
    .refine((r) => Object.values(r).some((v) => typeof v === "string" && v.length > 0), {
      message: "Cada pieza necesita al menos una referencia de catalogo"
    }),
  /** Enlace permanente a CRRO (republica) u OCRE (imperio), ANS. */
  enlacePermanente: z.string().url().nullable(),
  imagenes: z.object({
    anverso: ImagenSchema,
    reverso: ImagenSchema
  }),
  /** Escaneo tridimensional real, cuando existe con licencia libre. */
  modelo3d: Modelo3DSchema.nullable().default(null),
  etiquetas: z.array(z.string().min(2).max(40)).min(1).max(12),
  revision: z.enum(REVISIONES),
  notaRevision: z.string().max(400).optional()
});

export const CoinsFileSchema = z.array(CoinSchema).min(1);

export type Coin = z.infer<typeof CoinSchema>;
export type Bloque = (typeof BLOQUES)[number];
export type Metal = (typeof METALES)[number];
export type Imagen = z.infer<typeof ImagenSchema>;
export type Modelo3D = z.infer<typeof Modelo3DSchema>;
