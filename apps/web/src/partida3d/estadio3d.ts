/** O estádio no estilo do jogo: gramado com pixel fino, medidas oficiais, torcida em blocos, bandeiras e luz de fim de tarde. */
import * as THREE from "three";
import { agora, emendar, fosco, LAMPADAS } from "./materia3d";
import { montarGramado, type Gramado } from "./gramado3d";

/** Sorteio fixo: o estádio sai sempre igual. */
function sorteio(semente: number) {
  let s = semente >>> 0;
  return () => {
    s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9) >>> 0;
    return ((s ^ (s >>> 13)) >>> 0) / 4294967296;
  };
}
/** À noite a luz é do campo: a arquibancada fica na penumbra. */
const penumbra = () => (agora.ambiente?.hora === "noite" ? 0.3 : 1);

type Caixa = [
  x: number,
  y: number,
  z: number,
  larg: number,
  fundo: number,
  alt: number,
  cor?: string,
];
/** Várias caixas numa malha só; (x, y) é o meio e z é a base. */
function caixas(lista: readonly Caixa[], material: THREE.Material): THREE.Mesh {
  const pos: number[] = [];
  const cor: number[] = [];
  const c = new THREE.Color();
  for (const [x, y, z, l, f, a, tinta] of lista) {
    const g = new THREE.BoxGeometry(l, f, a).toNonIndexed();
    const p = g.getAttribute("position");
    c.set(tinta ?? "#ffffff");
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z + a / 2);
      cor.push(c.r, c.g, c.b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(cor, 3));
  g.computeVertexNormals();
  return new THREE.Mesh(g, material);
}

// ---------- gramado

const MX = 63;
const MY = 41;
function gramado(): THREE.Mesh {
  const L = 1260;
  const A = 820;
  const c = document.createElement("canvas");
  c.width = L;
  c.height = A;
  const x = c.getContext("2d")!;
  const img = x.createImageData(L, A);
  const r = sorteio(11);
  const ruido = Array.from({ length: (L / 2) * (A / 2) }, () => r() * 2 - 1);
  for (let j = 0; j < A; j++)
    for (let i = 0; i < L; i++) {
      const mx = (i / L) * 2 * MX - MX;
      const my = (j / A) * 2 * MY - MY;
      const faixa = Math.floor((mx + 52.5) / 5.25) & 1;
      const quadro = Math.floor((my + 34) / 6.8) & 1;
      const k = 0.93 + 0.1 * faixa + 0.04 * quadro + 0.03 * ruido[(j >> 1) * (L / 2) + (i >> 1)]!;
      img.data.set([112 * k, 160 * k, 72 * k, 255], (j * L + i) * 4);
    }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.anisotropy = 8;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * MX, 2 * MY), fosco("#ffffff", { map: t }));
  m.receiveShadow = true;
  return m;
}

function linhas(): THREE.Mesh {
  const E = 0.12;
  const pos: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[]) => {
    for (const p of [a, b, c, a, c, d]) pos.push(p[0]!, p[1]!, 0.012);
  };
  const reta = (x0: number, y0: number, x1: number, y1: number) => {
    const [a, b] = [Math.min(x0, x1) - E / 2, Math.max(x0, x1) + E / 2];
    const [c, d] = [Math.min(y0, y1) - E / 2, Math.max(y0, y1) + E / 2];
    quad([a, c], [b, c], [b, d], [a, d]);
  };
  const arco = (cx: number, cy: number, r: number, a0: number, a1: number, n = 64) => {
    for (let i = 0; i < n; i++) {
      const p = (k: number, q: number) => {
        const a = a0 + ((a1 - a0) * k) / n;
        return [cx + q * Math.cos(a), cy + q * Math.sin(a)];
      };
      quad(p(i, r - E / 2), p(i, r + E / 2), p(i + 1, r + E / 2), p(i + 1, r - E / 2));
    }
  };
  reta(-52.5, -34, 52.5, -34);
  reta(-52.5, 34, 52.5, 34);
  reta(0, -34, 0, 34);
  arco(0, 0, 9.15, 0, 2 * Math.PI, 96);
  for (const s of [1, -1]) {
    reta(s * 52.5, -34, s * 52.5, 34);
    for (const [px, py] of [
      [36, 20.16],
      [47, 9.16],
    ] as const) {
      reta(s * px, -py, s * px, py);
      reta(s * px, -py, s * 52.5, -py);
      reta(s * px, py, s * 52.5, py);
    }
    reta(s * 41.5 - 0.05, -0.05, s * 41.5 + 0.05, 0.05);
    const meio = s > 0 ? Math.PI : 0;
    arco(s * 41.5, 0, 9.15, meio - 0.925, meio + 0.925);
    for (const y of [-34, 34]) {
      const a = Math.atan2(-Math.sign(y), -s);
      arco(s * 52.5, y, 1, a - Math.PI / 4, a + Math.PI / 4, 10);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, fosco("#f3f3ea", { side: THREE.DoubleSide }));
  m.receiveShadow = true;
  return m;
}

// ---------- gol

const LG = 52.5;
const TR = 3.72;
export type Rede = {
  lado: 1 | -1;
  base: Float32Array;
  pontos: THREE.BufferAttribute;
  mole: number;
};
function gol(s: 1 | -1): { grupo: THREE.Group; rede: Rede } {
  const g = new THREE.Group();
  const branco = fosco("#f6f6f2", { vertexColors: true, rugoso: 0.35, neve: true });
  const traves = caixas(
    [
      [s * LG, -TR, 0, 0.12, 0.12, 2.5],
      [s * LG, TR, 0, 0.12, 0.12, 2.5],
      [s * LG, 0, 2.44, 0.12, 2 * TR + 0.12, 0.12],
      [s * (LG + 2.1), -TR, 0, 0.05, 0.05, 1.7],
      [s * (LG + 2.1), TR, 0, 0.05, 0.05, 1.7],
    ],
    branco,
  );
  traves.castShadow = true;
  g.add(traves);
  // A rede fechada dos quatro lados, fio por fio.
  const fio: number[] = [];
  const liga = (a: THREE.Vector3, b: THREE.Vector3) => fio.push(a.x, a.y, a.z, b.x, b.y, b.z);
  const pano = (p: [number, number, number][], nx: number, ny: number) => {
    const [a, b, c, d] = p.map((q) => new THREE.Vector3(s * (LG + q[0]), q[1], q[2])) as [
      THREE.Vector3,
      THREE.Vector3,
      THREE.Vector3,
      THREE.Vector3,
    ];
    const em = (u: number, v: number) => a.clone().lerp(b, u).lerp(d.clone().lerp(c, u), v);
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j < ny; j++) liga(em(i / nx, j / ny), em(i / nx, (j + 1) / ny));
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i < nx; i++) liga(em(i / nx, j / ny), em((i + 1) / nx, j / ny));
  };
  const Y = 3.66;
  pano([[2.1, -Y, 0], [2.1, Y, 0], [2.1, Y, 1.7], [2.1, -Y, 1.7]], 40, 10); // prettier-ignore
  pano([[0, -Y, 2.44], [0, Y, 2.44], [2.1, Y, 1.7], [2.1, -Y, 1.7]], 40, 12); // prettier-ignore
  for (const y of [-Y, Y]) pano([[0, y, 0], [2.1, y, 0], [2.1, y, 1.7], [0, y, 2.44]], 12, 12); // prettier-ignore
  const pontos = new THREE.BufferAttribute(new Float32Array(fio), 3);
  const rede = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute("position", pontos),
    new THREE.LineBasicMaterial({ color: "#f4f4f0", transparent: true, opacity: 0.62 }),
  );
  rede.frustumCulled = false;
  g.add(rede);
  return { grupo: g, rede: { lado: s, base: new Float32Array(fio), pontos, mole: 0 } };
}

/** A bola estufa a rede onde bate, e o pano volta devagar. */
export function balancarRede(r: Rede, bola: { x: number; y: number; z: number }, dt: number) {
  const dentro = bola.x * r.lado - LG;
  const fundo = 2.1 - 0.4 * Math.min(1, bola.z / 1.7);
  const noGol = dentro > 0.6 && dentro < 3.6 && Math.abs(bola.y) < 4.2 && bola.z < 2.8;
  const quer = noGol ? Math.max(0.12, Math.min(0.9, dentro - fundo + 0.45)) : 0;
  if (quer === 0 && r.mole < 0.004) return;
  r.mole += (quer - r.mole) * (1 - Math.exp(-dt * (quer > r.mole ? 26 : 4)));
  const a = r.pontos.array as Float32Array;
  for (let i = 0; i < a.length; i += 3) {
    const [x, y, z] = [r.base[i]!, r.base[i + 1]!, r.base[i + 2]!];
    const d2 = (y - bola.y) ** 2 + (z - bola.z) ** 2;
    const k = r.mole * Math.exp(-d2 / 1.1) * Math.min(1, Math.max(0, (x * r.lado - LG) / 1.7));
    a[i] = x + r.lado * k;
  }
  r.pontos.needsUpdate = true;
}

// ---------- torcida

const FILAS = 24;
const FUNDO = 0.85;
const DEGRAU = 0.46;
const BASE = 1.5;
/** Tempo e animação da torcida (0 sentada, 1 no gol), para os panos e os pulos. */
export const vida = { t: { value: 0 }, festa: { value: 0.15 } };

function mexer(m: THREE.Material, corpo: string): THREE.Material {
  emendar(m, corpo, (s) => {
    s.uniforms.tempo = vida.t;
    s.uniforms.festa = vida.festa;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float tempo;\nuniform float festa;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${corpo}`);
  });
  return m;
}

/** O lado de lá e atrás dos gols; `soLado`: só o lado comprido (o de cá é o mesmo, virado). */
type Lugar = { x: number; y: number; z: number; vira: number };
function lugares(r: () => number, soLado: boolean): Lugar[] {
  const l: Lugar[] = [];
  for (let f = 0; f < FILAS; f++) {
    const z = BASE + f * DEGRAU;
    const d = f * FUNDO + 0.35;
    for (let x = -58; x < 58 + d; x += 0.6)
      if ((((x + 64) % 16) + 16) % 16 > 1.5 && r() > 0.05) l.push({ x, y: 40.5 + d, z, vira: 0 });
    for (const s of soLado ? [] : [1, -1])
      for (let y = -38; y < 40; y += 0.6)
        if ((((y + 40) % 16) + 16) % 16 > 1.5 && r() > 0.05)
          l.push({ x: s * (60.5 + d), y, z, vira: (-s * Math.PI) / 2 });
  }
  return l;
}

/** O canto da torcida visitante, atrás do gol da esquerda. */
const doVisitante = (x: number, y: number) => x < -60 && y > 9;

/** As luzes dos celulares piscando na arquibancada escura. */
function celulares(onde: readonly Lugar[]): THREE.Points {
  const geo = new THREE.BufferGeometry().setAttribute(
    "position",
    new THREE.Float32BufferAttribute(
      onde.flatMap((p) => [p.x + 0.3 * Math.sin(p.vira), p.y - 0.3 * Math.cos(p.vira), p.z + 1]),
      3,
    ),
  );
  const m = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { tempo: vida.t },
    vertexShader: `uniform float tempo; varying float vB; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.);
      float f = fract(sin(dot(position.xy, vec2(12.98, 78.23))) * 43758.5); vB = .25 + 1.1 * pow(.5 + .5 * sin(tempo * (.6 + f) + f * 60.), 6.);
      gl_PointSize = clamp(190. / -p.z, 1.6, 9.); gl_Position = projectionMatrix * p; }`,
    fragmentShader: `varying float vB; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(.85, .93, 1.) * vB * 2. * (1. - smoothstep(.1, .5, d)), 1.); }`,
  });
  const p = new THREE.Points(geo, m);
  p.frustumCulled = false;
  return p;
}

function torcida(
  cores: readonly string[],
  deFora: readonly string[],
  densidade: number,
  soLado = false,
): THREE.Group {
  const g = new THREE.Group();
  const r = sorteio(soLado ? 9 : 5);
  const todos = lugares(r, soLado).filter(() => r() < densidade);
  // Fora de ordem: com menos gente, os buracos ficam espalhados.
  for (let i = todos.length - 1; i > 0; i--) {
    const k = Math.floor(r() * (i + 1));
    [todos[i], todos[k]] = [todos[k]!, todos[i]!];
  }
  const peles = ["#d2a482", "#a5734f", "#6d4b39", "#e2bd9d"];
  const corpo = new THREE.BoxGeometry(0.42, 0.27, 0.72).translate(0, 0, 0.36);
  const cabeca = new THREE.BoxGeometry(0.2, 0.2, 0.24).translate(0, 0, 0.84);
  const braco = new THREE.BoxGeometry(0.1, 0.1, 0.5);
  const bracos = [-1, 1].map((s) => braco.clone().translate(s * 0.27, 0, 0.86));
  // Cada um pula no tempo dele; na hora do gol, todos.
  const pulo = `
    float fase = instanceMatrix[3].x * 1.7 + instanceMatrix[3].y * 2.3 + instanceMatrix[3].z * 5.1;
    float anima = step(0.72 - festa, fract(sin(fase * 12.9898) * 43758.5453));
    transformed.z += anima * abs(sin(tempo * (4.6 + fract(fase)) + fase)) * (0.08 + 0.34 * festa);
    transformed.x += sin(tempo * 1.3 + fase) * 0.03;`;
  const mat = mexer(fosco(new THREE.Color().setScalar(penumbra())), pulo);
  const c = new THREE.Color();
  const m4 = new THREE.Matrix4();
  const encher: ((quanto: number) => void)[] = [];
  const por = (geo: THREE.BufferGeometry, lista: Lugar[], cor: (i: number) => string) => {
    const im = new THREE.InstancedMesh(geo, mat, lista.length);
    lista.forEach((p, i) => {
      m4.makeRotationZ(p.vira).setPosition(p.x, p.y, p.z);
      im.setMatrixAt(i, m4);
      im.setColorAt(i, c.set(cor(i)));
    });
    im.frustumCulled = false;
    encher.push((quanto) => (im.count = Math.round(lista.length * quanto)));
    g.add(im);
  };
  const roupa = todos.map((p) => {
    const l = doVisitante(p.x, p.y) ? deFora : cores;
    return l[Math.floor(r() * l.length)]!;
  });
  const pele = todos.map(() => peles[Math.floor(r() * peles.length)]!);
  por(corpo, todos, (i) => roupa[i]!);
  por(cabeca, todos, (i) => pele[i]!);
  const eles = todos.map((p, i) => ({ p, i })).filter(() => r() < 0.3);
  for (const b of bracos)
    por(
      b,
      eles.map((e) => e.p),
      (i) => pele[eles[i]!.i]!,
    );
  if (agora.ambiente?.hora === "noite") g.add(celulares(todos.filter(() => r() < 0.03)));
  g.userData.encher = (quanto: number) => encher.forEach((f) => f(quanto));
  return g;
}

function arquibancada(soLado = false): THREE.Group {
  const g = new THREE.Group();
  const l: Caixa[] = [];
  for (let f = 0; f < FILAS; f++) {
    const d = f * FUNDO + FUNDO / 2;
    const z = BASE + f * DEGRAU;
    l.push([0, 40.5 + d, 0, 2 * (60.5 + d) + FUNDO, FUNDO, z]);
    if (!soLado) for (const s of [1, -1]) l.push([s * (60.5 + d), 0, 0, FUNDO, 81, z]);
  }
  const alto = BASE + FILAS * DEGRAU;
  const fim = FILAS * FUNDO;
  l.push([0, 41.2 + fim, 0, 180, 1.2, alto + 2.4]);
  const m = caixas(
    l,
    fosco(new THREE.Color("#a19c96").multiplyScalar(penumbra() * 1.2), {
      vertexColors: true,
      neve: true,
    }),
  );
  m.receiveShadow = true;
  g.add(m);
  // A cobertura e os refletores, no fundo.
  const teto = caixas(
    [
      [0, 41.5 + fim - 7, alto + 7.2, 180, 15, 0.5, "#6d7078"],
      ...Array.from({ length: 9 }, (_, i): Caixa => [
        -80 + i * 20,
        41.4 + fim,
        alto + 2,
        0.7,
        0.7,
        5.4,
        "#5a5d66",
      ]),
    ],
    new THREE.MeshLambertMaterial({ vertexColors: true, emissive: "#22201c" }),
  );
  g.add(teto);
  const noite = agora.ambiente?.hora === "noite";
  const luzes = caixas(
    Array.from({ length: 12 }, (_, i): Caixa => [
      -66 + i * 12,
      34.6 + fim,
      alto + 6.5,
      3.4,
      0.4,
      0.7,
    ]),
    new THREE.MeshBasicMaterial({ color: noite ? new THREE.Color(5, 4.8, 4.2) : "#fff6dc" }),
  );
  if (agora.ambiente) luzes.layers.set(LAMPADAS);
  g.add(luzes);
  return g;
}

/** Os bancos de reservas, no lado de cá (desenhados no lado de lá; o grupo inteiro é virado). */
function bancos(): THREE.Mesh {
  const l: Caixa[] = [];
  for (const x of [-14, 14]) {
    l.push([x, 39.9, 0, 9, 0.12, 2.1, "#39404f"], [x, 39.2, 2.05, 9, 1.6, 0.1, "#cfd6de"]);
    for (const s of [-4.5, 4.5]) l.push([x + s, 39.2, 0, 0.1, 1.6, 2.1, "#39404f"]);
    for (let k = -4; k <= 4; k++) l.push([x + k * 0.92, 39.5, 0.35, 0.6, 0.5, 0.12, "#8a2f2c"]);
  }
  return caixas(l, fosco("#ffffff", { vertexColors: true }));
}

function placas(soLado = false): THREE.Group {
  const g = new THREE.Group();
  const escrita = (texto: string, fundo: string, cor: string) => {
    const c = document.createElement("canvas");
    c.width = 768;
    c.height = 120;
    const x = c.getContext("2d")!;
    x.fillStyle = fundo;
    x.fillRect(0, 0, 768, 120);
    x.fillStyle = cor;
    x.font = "800 86px 'Big Shoulders Display Variable', Impact, sans-serif";
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(texto, 384, 64, 700);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return fosco("#ffffff", { map: t });
  };
  const tipos = [
    escrita("CRAQUE", "#22283e", "#f3c94b"),
    escrita("", "#b23330", "#ffffff"),
    escrita("HISTÓRIAS DE FUTEBOL", "#e7e2d6", "#22283e"),
    escrita("", "#205c54", "#ffffff"),
  ];
  const geo = new THREE.PlaneGeometry(5.9, 0.95).rotateX(Math.PI / 2).translate(0, 0, 0.5);
  for (let i = 0; i < 18; i++) {
    const p = new THREE.Mesh(geo, tipos[i % 4]!);
    p.position.set(-51 + i * 6, 37.6, 0);
    g.add(p);
  }
  for (const s of soLado ? [] : [1, -1])
    for (let i = 0; i < 12; i++) {
      const p = new THREE.Mesh(geo, tipos[(i + 1) % 4]!);
      p.position.set(s * 57.6, -33 + i * 6, 0);
      p.rotation.z = (-s * Math.PI) / 2;
      g.add(p);
    }
  return g;
}

function bandeiras(
  a: string,
  b: string,
  fora: readonly [string, string],
  soLado = false,
): THREE.Group {
  const g = new THREE.Group();
  const r = sorteio(soLado ? 31 : 23);
  const onda = `
    float f = position.x * 1.9 + tempo * 5.2 + modelMatrix[3].x;
    float solto = uv.x;
    transformed.z += sin(f) * 0.17 * solto + sin(f * 0.6) * 0.1 * solto;
    transformed.y += cos(f) * 0.28 * solto;`;
  const desenhos = (p: string, q: string) => [[p], [q], [p, q], [q, p, q]];
  const panos = [...desenhos(a, b), ...desenhos(...fora)].map((cores) => {
    const c = document.createElement("canvas");
    c.width = 8;
    c.height = 12;
    const x = c.getContext("2d")!;
    cores.forEach((cor, i) => {
      x.fillStyle = cor;
      x.fillRect(0, (i * 12) / cores.length, 8, 12 / cores.length);
    });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.NearestFilter;
    return mexer(fosco("#ffffff", { map: t, side: THREE.DoubleSide }), onda);
  });
  const mastro = fosco("#4a4038");
  for (let i = 0; i < 56; i++) {
    const fila = 1 + Math.floor(r() * (FILAS - 5));
    const lado = soLado ? 0 : i % 4;
    if (soLado && i % 2) continue;
    const l = 1.9 + r() * 1.7;
    const h = l * 0.66;
    const tubo = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, h + 1.6), mastro);
    const pano = new THREE.Mesh(
      new THREE.PlaneGeometry(l, h, 10, 4).rotateX(Math.PI / 2).translate(l / 2, 0, 0),
      panos[Math.floor(r() * 4) + (lado === 3 && i % 8 === 3 ? 4 : 0)]!,
    );
    const mais = new THREE.Group();
    tubo.position.z = (h + 1.6) / 2 + 0.7;
    pano.position.z = 0.7 + 1.6 + h / 2;
    mais.add(tubo, pano);
    const z = BASE + fila * DEGRAU;
    const d = fila * FUNDO + 0.3;
    const s = lado === 2 ? 1 : -1;
    if (lado < 2) mais.position.set(-58 + r() * 116, 40.5 + d, z);
    else {
      const y = lado === 3 ? (i % 8 === 3 ? 12 + r() * 24 : -34 + r() * 40) : -30 + r() * 66;
      mais.position.set(s * (60.5 + d), y, z);
      mais.rotation.z = (-s * Math.PI) / 2;
    }
    mais.rotation.y = (r() - 0.5) * 0.4;
    g.add(mais);
  }
  // As faixas penduradas na mureta.
  for (let i = 0; i < 9; i++) {
    const c = new THREE.Mesh(
      new THREE.PlaneGeometry(6.5, 1.15).rotateX(Math.PI / 2),
      fosco(i % 3 === 1 ? b : a),
    );
    c.position.set(-46 + i * 12.5, 40.44, 0.85);
    g.add(c);
  }
  return g;
}

export function montarEstadio(
  cena: THREE.Scene,
  {
    mandante,
    visitante,
    densidade = 1,
  }: {
    mandante: readonly [string, string];
    visitante: readonly [string, string];
    /** Quantos lugares ocupados (0 a 1): menos gente em aparelho fraco. */
    densidade?: number;
  },
): {
  redes: Rede[];
  perto: THREE.Group;
  gramado: Gramado | null;
  /** Quanto da torcida aparece (0 a 1). */
  encher: (quanto: number) => void;
} {
  const [a, b] = mandante;
  const claro = (cor: string, k: number) =>
    `#${new THREE.Color(cor).lerp(new THREE.Color("#8d857d"), k).getHexString()}`;
  const gols = [gol(1), gol(-1)];
  const campo = agora.ambiente ? montarGramado(agora.ambiente) : null;
  cena.add(
    campo?.grupo ?? gramado(),
    linhas(),
    ...gols.map((g) => g.grupo),
    arquibancada(),
    placas(),
  );
  cena.add(bandeiras(a, b, visitante));
  // Mais apagada que os jogadores: o olho fica no campo.
  const povo = (p: string, q: string) =>
    [p, p, p, q, q, "#77706a", "#58617a"].map((c, i) => claro(c, 0.22 + (i % 3) * 0.1));
  const la = torcida(povo(a, b), povo(...visitante), densidade);
  cena.add(la);
  const ca = torcida(povo(a, b), povo(...visitante), densidade, true);
  const vara = caixas(
    [52.5, -52.5].flatMap((x) =>
      [-34, 34].map((y): Caixa => [x, y, 0, 0.05, 0.05, 1.5, "#f4f0dc"]),
    ),
    fosco("#ffffff", { vertexColors: true }),
  );
  vara.castShadow = true;
  cena.add(vara);
  // O lado de cá, onde a câmera da TV fica: só aparece quando ela está dentro do campo.
  const perto = new THREE.Group();
  perto.add(arquibancada(true), placas(true), bancos(), bandeiras(a, b, visitante, true), ca);
  perto.rotation.z = Math.PI;
  perto.visible = false;
  cena.add(perto);
  const encher = (quanto: number) =>
    [la, ca].forEach((g) => (g.userData.encher as (q: number) => void)(quanto));
  return { redes: gols.map((g) => g.rede), perto, gramado: campo, encher };
}
