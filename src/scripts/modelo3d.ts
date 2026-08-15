/**
 * Visor de escaneos tridimensionales reales (glTF binario).
 *
 * Esto no es el volteo simulado del CoinViewer: aqui hay geometria de verdad,
 * procedente de fotogrametria, y se puede orbitar alrededor de la pieza.
 *
 * three.js se carga con `import()` dinamico y solo cuando la pagina contiene
 * un modelo, asi que las 50 fichas que no lo tienen no pagan ni un byte.
 *
 * La iluminacion es deliberadamente sobria: una luz clave, una de relleno y un
 * entorno neutro. Un escaneo museistico ya trae su color; sobreiluminarlo lo
 * convierte en una baratija dorada.
 */

export type VisorModelo = {
  destruir(): void;
};

export async function montarModelo(
  contenedor: HTMLElement,
  url: string,
  opciones: { alSuceder?: (estado: "cargando" | "listo" | "error") => void } = {}
): Promise<VisorModelo | null> {
  const avisar = opciones.alSuceder ?? (() => {});
  avisar("cargando");

  const [THREE, { GLTFLoader }, { OrbitControls }, { RoomEnvironment }] = await Promise.all([
    import("three"),
    import("three/examples/jsm/loaders/GLTFLoader.js"),
    import("three/examples/jsm/controls/OrbitControls.js"),
    import("three/examples/jsm/environments/RoomEnvironment.js")
  ]);

  const ancho = contenedor.clientWidth || 400;
  const alto = contenedor.clientHeight || 400;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(ancho, alto);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  // El entorno de estudio ya aporta casi toda la luz; con exposicion alta
  // cualquier metal se quema y pierde el relieve, que es lo unico que importa.
  renderer.toneMappingExposure = 0.78;
  contenedor.appendChild(renderer.domElement);

  const escena = new THREE.Scene();

  const camara = new THREE.PerspectiveCamera(35, ancho / alto, 0.01, 1000);
  camara.position.set(0, 0, 3);

  const controles = new OrbitControls(camara, renderer.domElement);
  controles.enableDamping = true;
  controles.dampingFactor = 0.08;
  controles.enablePan = false;
  controles.rotateSpeed = 0.8;
  controles.minDistance = 0.8;
  controles.maxDistance = 8;

  const clave = new THREE.DirectionalLight(0xfff4e2, 1.1);
  clave.position.set(2, 2.5, 3);
  escena.add(clave);

  const relleno = new THREE.DirectionalLight(0xbfd4e8, 0.45);
  relleno.position.set(-3, -1, -2);
  escena.add(relleno);

  escena.add(new THREE.AmbientLight(0xffffff, 0.15));

  // Entorno de estudio para que el metal tenga algo que reflejar. RoomEnvironment
  // lo genera con geometria en memoria, asi que no hay peticion externa a ningun
  // HDRI y el sitio sigue sin depender de dominios ajenos.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const entorno = pmrem.fromScene(new RoomEnvironment(), 0.04);
  escena.environment = entorno.texture;

  let animando = true;
  let modelo: import("three").Object3D | null = null;

  try {
    const gltf = await new GLTFLoader().loadAsync(url);
    modelo = gltf.scene;

    // Centrar y normalizar el tamanio: los escaneos vienen en escalas muy
    // dispares, en milimetros, metros o unidades arbitrarias.
    const caja = new THREE.Box3().setFromObject(modelo);
    const centro = caja.getCenter(new THREE.Vector3());
    const tamano = caja.getSize(new THREE.Vector3());
    const mayor = Math.max(tamano.x, tamano.y, tamano.z) || 1;

    modelo.position.sub(centro);
    modelo.scale.setScalar(1.6 / mayor);

    escena.add(modelo);

    // Una moneda es un disco: su eje mas corto es la normal de las caras. Si la
    // camara no se coloca ahi, el visor abre mostrando el canto, que es
    // exactamente lo que nadie quiere ver primero.
    const ejes: [number, number, number] = [tamano.x, tamano.y, tamano.z];
    const menor = ejes.indexOf(Math.min(...ejes));
    // Deja aire alrededor de la pieza en lugar de recortarla contra el marco.
    const distancia = 3.3;
    camara.position.set(
      menor === 0 ? distancia : 0,
      menor === 1 ? distancia : 0,
      menor === 2 ? distancia : 0
    );
    // Con la camara sobre el eje Y, `up` por defecto es paralelo a la vista y
    // OrbitControls se queda sin referencia de orientacion.
    if (menor === 1) camara.up.set(0, 0, -1);
    camara.lookAt(0, 0, 0);
    controles.update();

    avisar("listo");
  } catch {
    avisar("error");
    renderer.dispose();
    renderer.domElement.remove();
    pmrem.dispose();
    return null;
  }

  const observador = new ResizeObserver(() => {
    const w = contenedor.clientWidth || ancho;
    const h = contenedor.clientHeight || alto;
    camara.aspect = w / h;
    camara.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  observador.observe(contenedor);

  const bucle = () => {
    if (!animando) return;
    controles.update();
    renderer.render(escena, camara);
    requestAnimationFrame(bucle);
  };
  bucle();

  return {
    destruir() {
      animando = false;
      observador.disconnect();
      controles.dispose();
      entorno.texture.dispose();
      pmrem.dispose();
      modelo?.traverse((nodo) => {
        const malla = nodo as import("three").Mesh;
        if (malla.geometry) malla.geometry.dispose();
        const material = malla.material;
        if (Array.isArray(material)) {
          for (const m of material) m.dispose();
        } else if (material) {
          material.dispose();
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    }
  };
}
