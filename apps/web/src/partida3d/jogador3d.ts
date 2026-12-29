/**
 * O jogador em 3D na tela: um corpo só para todos (`ferramentas/3d/blender`), com altura, peso e
 * ombros ajustáveis, peças trocáveis (cabelo, barba, luvas) e cores livres. O esqueleto recebe as
 * poses do motor.
 */
import * as THREE from "three";
import { materialDoCorpo, TOQUE } from "./materia3d";
import { JUNTAS, type Pose } from "@newbras/engine/futebol3d";

interface Peca {
  nome: string;
  pontos: number;
  pos: number;
  osso: number;
  peso: number;
  tom: number;
  cor: number;
  uv?: number;
}
interface Indice {
  altura: number;
  ossos: { pai: number; x: [number, number, number]; giro: [number, number, number, number] }[];
  pecas: Peca[];
}
interface Forma {
  pos: Float32Array;
  osso: Uint8Array;
  peso: Uint8Array;
  tom: Uint8Array;
  cor: Uint8Array;
  uv: Float32Array | null;
}
export interface Modelo {
  altura: number;
  ossos: Indice["ossos"];
  pecas: Map<string, Forma>;
}

export async function carregarModelo(base: string): Promise<Modelo> {
  const [indice, bin] = await Promise.all([
    fetch(`${base}3d/jogador.json`).then((r) => r.json() as Promise<Indice>),
    fetch(`${base}3d/jogador.bin`).then((r) => r.arrayBuffer()),
  ]);
  const pecas = new Map<string, Forma>();
  for (const p of indice.pecas)
    pecas.set(p.nome, {
      pos: new Float32Array(new Int16Array(bin, p.pos, p.pontos * 3)).map((v) => v / 10000),
      osso: new Uint8Array(bin, p.osso, p.pontos * 4),
      peso: new Uint8Array(bin, p.peso, p.pontos * 4),
      tom: new Uint8Array(bin, p.tom, p.pontos),
      cor: new Uint8Array(bin, p.cor, p.pontos),
      uv: p.uv === undefined ? null : new Float32Array(bin, p.uv, p.pontos * 2),
    });
  return { altura: indice.altura, ossos: indice.ossos, pecas };
}

export interface Uniforme {
  camisa: string;
  detalhe: string;
  calcao: string;
  meias: string;
  numero: string;
  estilo: "lisa" | "listras" | "argolas" | "diagonal" | "metades" | "mangas";
}
export type Corte =
  | "careca"
  | "maquina"
  | "curto"
  | "topete"
  | "cacheado"
  | "black"
  | "moicano"
  | "coque"
  | "comprido";
export interface Aparencia {
  pele: string;
  cabelo: string;
  corte: Corte;
  chuteira: string;
  barba?: "curta" | "cheia";
  faixa?: boolean;
  /** 1 é o corpo base: mais fino ou mais largo, e só os ombros. */
  peso?: number;
  ombros?: number;
  barriga?: number;
}

/** Os três tons de uma cor: é o que faz as facetas aparecerem, como no desenho aprovado. */
const TOM = [0.93, 1, 1.05];
const suave = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** O pano da camisa: a volta do corpo na largura (o meio da frente nas pontas, as costas no centro). */
function pano(u: Uniforme, numero: number): THREE.CanvasTexture {
  const L = 1024;
  const A = 256;
  const c = document.createElement("canvas");
  c.width = L;
  c.height = A;
  const x = c.getContext("2d")!;
  x.fillStyle = u.camisa;
  x.fillRect(0, 0, L, A);
  x.fillStyle = u.detalhe;
  if (u.estilo === "listras") {
    // Uma listra no meio da frente e outra no meio das costas: os dois lados ficam iguais.
    const n = 12;
    for (let k = 0; k <= n; k++) x.fillRect((k * L) / n - L / n / 4, 0, L / n / 2, A);
  }
  if (u.estilo === "argolas")
    for (let k = 0; k < 4; k++) x.fillRect(0, A * (0.13 + k * 0.25), L, A * 0.125);
  if (u.estilo === "metades") x.fillRect(0, 0, L / 2, A);
  if (u.estilo === "diagonal")
    // Desce de um ombro ao outro lado da cintura, na frente e nas costas.
    for (const [meio, s] of [
      [0, 1],
      [L, 1],
      [L / 2, -1],
    ] as const) {
      x.beginPath();
      for (const [dx, y] of [
        [-210, 0],
        [-120, 0],
        [210, A],
        [120, A],
      ] as const)
        x.lineTo(meio + s * dx, y);
      x.fill();
    }
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = `800 ${A * 0.46}px 'Big Shoulders Display Variable', Impact, sans-serif`;
  if (u.estilo !== "lisa" && u.estilo !== "mangas") {
    x.fillStyle = u.camisa;
    x.fillRect(L / 2 - 56, A * 0.2, 112, A * 0.5);
  }
  x.fillStyle = u.numero;
  if (numero) x.fillText(String(numero), L / 2, A * 0.46);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

export class Jogador3D {
  readonly grupo = new THREE.Group();
  private readonly lixo: { dispose(): void }[] = [];
  private readonly ossos: THREE.Bone[] = [];
  private readonly escala: number;
  private readonly matCor = materialDoCorpo();

  constructor(
    private readonly modelo: Modelo,
    uniforme: Uniforme,
    aparencia: Aparencia,
    { numero, goleiro, altura }: { numero: number; goleiro: boolean; altura: number },
  ) {
    const { peso = 1, ombros = 1, barriga = 0 } = aparencia;
    // O mesmo corpo, mais largo ou mais fino. A cabeça não muda.
    const molda = (x: number, y: number, z: number): [number, number, number] => {
      const corpo = 1 - suave(1.5, 1.58, z);
      const k = 1 + (peso - 1) * corpo;
      const o = 1 + (ombros - 1) * Math.exp(-(((z - 1.41) / 0.13) ** 2)) * corpo;
      const b = Math.abs(x) < 0.24 ? barriga * Math.exp(-(((z - 1.09) / 0.12) ** 2)) : 0;
      return [
        x * k * o * (1 + b * 2),
        y * (1 + (peso - 1) * corpo * 0.9) - b * Math.max(0, -y) * 7.5,
        z,
      ];
    };
    const mundo = modelo.ossos.map((o) => {
      const p = molda(...o.x);
      return new THREE.Matrix4().compose(
        new THREE.Vector3(...p),
        new THREE.Quaternion(...o.giro),
        new THREE.Vector3(1, 1, 1),
      );
    });
    // Cada osso fica no lugar dele em relação ao pai, com os braços para baixo, como nas animações.
    modelo.ossos.forEach((o, i) => {
      const b = new THREE.Bone();
      const m = mundo[i]!;
      const rel = o.pai < 0 ? m.clone() : mundo[o.pai]!.clone().invert().multiply(m);
      b.position.setFromMatrixPosition(rel);
      this.ossos.push(b);
      if (o.pai >= 0) this.ossos[o.pai]!.add(b);
    });
    this.grupo.add(this.ossos[0]!);
    const esqueleto = new THREE.Skeleton(
      this.ossos,
      mundo.map((m) => m.clone().invert()),
    );

    const camisaDeGoleiro = goleiro ? uniforme.camisa : null;
    const manga = uniforme.estilo === "mangas" ? uniforme.detalhe : uniforme.camisa;
    // Na ordem das cores do corpo: camisa, pele, calção, meias, chuteira, mangas, punhos, cabelo, faixa.
    const cores = [
      "#ffffff",
      aparencia.pele,
      uniforme.calcao,
      uniforme.meias,
      aparencia.chuteira,
      manga,
      uniforme.detalhe,
      aparencia.cabelo,
      "#f1efe8",
    ];
    const pecas = ["cabeca", "bracos", "maos", "pernas", "camisa", "calcao", "meioes", "chuteiras"];
    if (aparencia.corte !== "careca") pecas.push(`cabelo_${aparencia.corte}`);
    if (aparencia.barba) pecas.push(`barba_${aparencia.barba}`);
    if (aparencia.faixa) pecas.push("faixa");

    const juntar = (lista: string[], doPano: boolean) => {
      const formas = lista.map((n) => [n, modelo.pecas.get(n)!] as const);
      const usa = (f: Forma, i: number, n: string) => (n === "camisa" && f.cor[i] === 0) === doPano;
      let n = 0;
      for (const [nome, f] of formas)
        for (let i = 0; i < f.tom.length; i++) if (usa(f, i, nome)) n++;
      const pos = new Float32Array(n * 3);
      const osso = new Uint8Array(n * 4);
      const pesos = new Float32Array(n * 4);
      const cor = new Float32Array(n * 3);
      const uv = new Float32Array(n * 2);
      const toque = new Float32Array(n * 2);
      const tinta = new THREE.Color();
      let k = 0;
      for (const [nome, f] of formas)
        for (let i = 0; i < f.tom.length; i++) {
          if (!usa(f, i, nome)) continue;
          let [x, y, z] = [f.pos[i * 3]!, f.pos[i * 3 + 1]!, f.pos[i * 3 + 2]!];
          if (nome === "maos" && goleiro) {
            // A luva: a mesma mão, maior.
            const c = Math.sign(x) * 0.485;
            x = c + (x - c) * 1.34;
            y = -0.01 + (y + 0.01) * 1.28;
            z = 0.955 + (z - 0.955) * 1.16;
          }
          pos.set(molda(x, y, z), k * 3);
          osso.set(f.osso.subarray(i * 4, i * 4 + 4), k * 4);
          for (let q = 0; q < 4; q++) pesos[k * 4 + q] = f.peso[i * 4 + q]! / 255;
          const c =
            nome === "maos" && goleiro
              ? "#e9ecee"
              : nome === "bracos" && camisaDeGoleiro
                ? camisaDeGoleiro
                : cores[f.cor[i]!]!;
          tinta.set(c).multiplyScalar(TOM[f.tom[i]!]! ** 1.6);
          cor.set([tinta.r, tinta.g, tinta.b], k * 3);
          toque.set(TOQUE[nome === "maos" && goleiro ? 0 : f.cor[i]!] ?? [0.8, 0], k * 2);
          if (f.uv) uv.set([f.uv[i * 2]!, f.uv[i * 2 + 1]!], k * 2);
          k++;
        }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      g.setAttribute("skinIndex", new THREE.BufferAttribute(osso, 4));
      g.setAttribute("skinWeight", new THREE.BufferAttribute(pesos, 4));
      g.setAttribute("color", new THREE.BufferAttribute(cor, 3));
      g.setAttribute("toque", new THREE.BufferAttribute(toque, 2));
      if (doPano) g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      g.computeVertexNormals();
      return g;
    };
    const malhas: [THREE.BufferGeometry, THREE.Material][] = [
      [juntar(pecas, false), this.matCor],
      [juntar(["camisa"], true), materialDoCorpo({ map: pano(uniforme, numero) })],
    ];
    for (const [g, m] of malhas) {
      this.lixo.push(g);
      this.lixo.push(m);
      const { map } = m as THREE.MeshLambertMaterial;
      if (map) this.lixo.push(map);
      const malha = new THREE.SkinnedMesh(g, m);
      malha.bind(esqueleto, new THREE.Matrix4());
      malha.castShadow = true;
      malha.receiveShadow = true;
      malha.frustumCulled = false;
      this.grupo.add(malha);
    }
    this.escala = altura / modelo.altura;
    this.grupo.scale.setScalar(this.escala);
  }

  /** Põe o jogador na pose, no chão em (x, y), virado pelo rumo. */
  posar(pose: Pose, x: number, y: number, rumo: number) {
    this.grupo.position.set(x, y, 0);
    this.grupo.rotation.z = rumo;
    // As pernas dele são um pouco mais curtas que as das animações: o quadril desce na proporção.
    const o = this.modelo.ossos;
    const pe = o[9]!.x[2];
    const perna = (o[0]!.x[2] - pe) / 0.87;
    this.ossos[0]!.position.set(0, 0, Math.max(0.12, pe + (0.87 + pose[2]!) * perna));
    for (let j = 0; j < JUNTAS; j++) {
      const q = 3 + j * 4;
      this.ossos[j]!.quaternion.set(pose[q]!, pose[q + 1]!, pose[q + 2]!, pose[q + 3]!);
    }
  }

  /** Põe uma coisa na mão direita. */
  segurar(coisa: THREE.Object3D, mao: "direito" | "esquerdo" = "direito") {
    this.ossos[mao === "direito" ? 6 : 4]!.add(coisa);
  }

  descartar() {
    this.grupo.removeFromParent();
    for (const l of this.lixo) l.dispose();
  }
}
