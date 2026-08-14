/**
 * Relieve metalico por WebGL.
 *
 * A partir de la imagen plana de una cara se deriva un mapa de normales
 * mediante un operador de Sobel sobre la luminancia, y se ilumina con una luz
 * puntual que sigue al puntero. No inventa geometria: realza el relieve que ya
 * esta en la fotografia, que es exactamente lo que hace la luz rasante cuando
 * un numismatico inclina una moneda bajo el flexo.
 *
 * Si WebGL no esta disponible, o el usuario pide reducir el movimiento, la
 * imagen original se queda visible y no pasa nada.
 */

const VERTEX = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAGMENT = `
precision mediump float;

uniform sampler2D uTex;
uniform vec2 uTexel;
uniform vec2 uLight;
uniform float uStrength;
uniform float uAmbient;

varying vec2 vUv;

float lum(vec2 uv) {
  vec3 c = texture2D(uTex, uv).rgb;
  return dot(c, vec3(0.299, 0.587, 0.114));
}

void main() {
  vec2 t = uTexel;

  float tl = lum(vUv + vec2(-t.x,  t.y));
  float tc = lum(vUv + vec2( 0.0,  t.y));
  float tr = lum(vUv + vec2( t.x,  t.y));
  float ml = lum(vUv + vec2(-t.x,  0.0));
  float mr = lum(vUv + vec2( t.x,  0.0));
  float bl = lum(vUv + vec2(-t.x, -t.y));
  float bc = lum(vUv + vec2( 0.0, -t.y));
  float br = lum(vUv + vec2( t.x, -t.y));

  float dx = (tr + 2.0 * mr + br) - (tl + 2.0 * ml + bl);
  float dy = (bl + 2.0 * bc + br) - (tl + 2.0 * tc + tr);

  vec3 n = normalize(vec3(-dx * uStrength, -dy * uStrength, 1.0));

  vec3 lightDir = normalize(vec3(uLight - vUv, 0.42));
  float diffuse = max(dot(n, lightDir), 0.0);

  vec3 viewDir = vec3(0.0, 0.0, 1.0);
  vec3 halfway = normalize(lightDir + viewDir);
  float spec = pow(max(dot(n, halfway), 0.0), 26.0);

  vec4 base = texture2D(uTex, vUv);
  vec3 color = base.rgb * (uAmbient + diffuse * 0.9) + vec3(1.0, 0.95, 0.84) * spec * 0.5;

  gl_FragColor = vec4(color, base.a);
}
`;

type Opciones = {
  /** Intensidad del relieve derivado. */
  strength?: number;
  /** Luz ambiente de base, para que las zonas en sombra no se cierren del todo. */
  ambient?: number;
};

function compilar(gl: WebGLRenderingContext, tipo: number, fuente: string): WebGLShader | null {
  const shader = gl.createShader(tipo);
  if (!shader) return null;
  gl.shaderSource(shader, fuente);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export type ControladorRelieve = {
  /** Mueve la luz. Coordenadas en el rango 0..1 sobre la cara. */
  luz(x: number, y: number): void;
  destruir(): void;
};

export function montarRelieve(
  canvas: HTMLCanvasElement,
  fuente: TexImageSource & { width: number; height: number },
  opciones: Opciones = {}
): ControladorRelieve | null {
  const gl =
    canvas.getContext("webgl", { alpha: true, premultipliedAlpha: false, antialias: true }) ??
    (canvas.getContext("experimental-webgl") as WebGLRenderingContext | null);

  if (!gl) return null;

  const vs = compilar(gl, gl.VERTEX_SHADER, VERTEX);
  const fs = compilar(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  if (!vs || !fs) return null;

  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

  const aPos = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const textura = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, textura);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fuente);

  const uTexel = gl.getUniformLocation(program, "uTexel");
  const uLight = gl.getUniformLocation(program, "uLight");
  const uStrength = gl.getUniformLocation(program, "uStrength");
  const uAmbient = gl.getUniformLocation(program, "uAmbient");

  gl.uniform1i(gl.getUniformLocation(program, "uTex"), 0);
  gl.uniform2f(uTexel, 1 / fuente.width, 1 / fuente.height);
  gl.uniform1f(uStrength, opciones.strength ?? 2.6);
  gl.uniform1f(uAmbient, opciones.ambient ?? 0.55);

  canvas.width = fuente.width;
  canvas.height = fuente.height;
  gl.viewport(0, 0, canvas.width, canvas.height);

  let objetivo: [number, number] = [0.32, 0.72];
  let actual: [number, number] = [...objetivo];
  let pendiente = 0;
  let vivo = true;

  const dibujar = () => {
    pendiente = 0;
    if (!vivo) return;

    // Suavizado exponencial: la luz persigue al puntero en lugar de saltar.
    actual = [
      actual[0] + (objetivo[0] - actual[0]) * 0.18,
      actual[1] + (objetivo[1] - actual[1]) * 0.18
    ];

    gl.uniform2f(uLight, actual[0], actual[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    const lejos =
      Math.abs(objetivo[0] - actual[0]) > 0.001 || Math.abs(objetivo[1] - actual[1]) > 0.001;
    if (lejos) pendiente = requestAnimationFrame(dibujar);
  };

  dibujar();

  return {
    luz(x, y) {
      objetivo = [x, y];
      if (!pendiente) pendiente = requestAnimationFrame(dibujar);
    },
    destruir() {
      vivo = false;
      if (pendiente) cancelAnimationFrame(pendiente);
      gl.deleteTexture(textura);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    }
  };
}

/**
 * Devuelve una imagen lista para texturizar a partir de una cara, sea un
 * `<img>` ya cargado o un facsimil SVG que hay que rasterizar antes.
 */
export async function fuenteDeCara(
  cara: HTMLElement
): Promise<(TexImageSource & { width: number; height: number }) | null> {
  const img = cara.querySelector<HTMLImageElement>("img.coin-face__img");
  if (img) {
    if (!img.complete) {
      await new Promise<void>((resolve) => {
        img.addEventListener("load", () => resolve(), { once: true });
        img.addEventListener("error", () => resolve(), { once: true });
      });
    }
    if (img.naturalWidth > 0) {
      return Object.assign(img, { width: img.naturalWidth, height: img.naturalHeight });
    }
    return null;
  }

  const svg = cara.querySelector<SVGSVGElement>("svg.coin-face__facsimil");
  if (!svg) return null;

  const serializado = new XMLSerializer().serializeToString(svg);
  const url = URL.createObjectURL(new Blob([serializado], { type: "image/svg+xml" }));

  try {
    const rasterizada = new Image();
    rasterizada.width = 512;
    rasterizada.height = 512;
    await new Promise<void>((resolve, reject) => {
      rasterizada.addEventListener("load", () => resolve(), { once: true });
      rasterizada.addEventListener("error", () => reject(new Error("svg")), { once: true });
      rasterizada.src = url;
    });
    // Pasamos por canvas para garantizar dimensiones concretas en todos los
    // navegadores: el tamanio intrinseco de un SVG no es fiable.
    const lienzo = document.createElement("canvas");
    lienzo.width = 512;
    lienzo.height = 512;
    const ctx = lienzo.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(rasterizada, 0, 0, 512, 512);
    return Object.assign(lienzo, { width: 512, height: 512 });
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}
