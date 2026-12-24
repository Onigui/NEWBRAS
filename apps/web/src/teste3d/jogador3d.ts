/** O jogador em 3D na tela: a malha esculpida, o uniforme e o esqueleto que recebe as poses do motor. */
import * as THREE from "three";
import { JUNTAS, type Pose } from "@newbras/engine/futebol3d";

interface Peca {
  nome: string;
  pontos: number;
  faces: number;
  pos: number;
  nor: number;
  uv: number;
  osso: number;
  peso: number;
  sombra: number;
  face: number;
}
interface Indice {
  ossos: { nome: string; pai: number; desloc: [number, number, number]; pose: number }[];
  pecas: Peca[];
}

export interface Modelo {
  ossos: Indice["ossos"];
  pecas: Map<string, THREE.BufferGeometry>;
  inversas: THREE.Matrix4[];
}

export async function carregarModelo(base: string): Promise<Modelo> {
  const [indice, bin] = await Promise.all([
    fetch(`${base}3d/jogador.json`).then((r) => r.json() as Promise<Indice>),
    fetch(`${base}3d/jogador.bin`).then((r) => r.arrayBuffer()),
  ]);
  const pecas = new Map<string, THREE.BufferGeometry>();
  for (const p of indice.pecas) {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(new Int16Array(bin, p.pos, p.pontos * 3)).map((v) => v / 10000);
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const nor = new Float32Array(new Int8Array(bin, p.nor, p.pontos * 3)).map((v) => v / 127);
    g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    g.setAttribute(
      "uv",
      new THREE.BufferAttribute(new Uint16Array(bin, p.uv, p.pontos * 2), 2, true),
    );
    g.setAttribute(
      "skinIndex",
      new THREE.BufferAttribute(new Uint8Array(bin, p.osso, p.pontos * 4), 4),
    );
    const pesos = new Float32Array(new Uint8Array(bin, p.peso, p.pontos * 4));
    for (let i = 0; i < pesos.length; i += 4) {
      const s = pesos[i]! + pesos[i + 1]! + pesos[i + 2]! + pesos[i + 3]! || 1;
      for (let k = i; k < i + 4; k++) pesos[k]! /= s;
    }
    g.setAttribute("skinWeight", new THREE.BufferAttribute(pesos, 4));
    const som = new Uint8Array(bin, p.sombra, p.pontos);
    const cor = new Uint8Array(p.pontos * 3);
    som.forEach((v, i) => cor.fill(v, i * 3, i * 3 + 3));
    g.setAttribute("color", new THREE.BufferAttribute(cor, 3, true));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(bin, p.face, p.faces * 3), 1));
    pecas.set(p.nome, g);
  }
  // As matrizes da pose em que ele foi esculpido, ao contrário.
  const mundo: THREE.Matrix4[] = [];
  for (const o of indice.ossos) {
    const m = new THREE.Matrix4()
      .makeRotationY((o.pose * Math.PI) / 180)
      .setPosition(o.desloc[0], o.desloc[1], o.desloc[2]);
    mundo.push(o.pai < 0 ? m : mundo[o.pai]!.clone().multiply(m));
  }
  return { ossos: indice.ossos, pecas, inversas: mundo.map((m) => m.clone().invert()) };
}

export interface Uniforme {
  camisa: string;
  detalhe: string;
  calcao: string;
  meias: string;
  numero: string;
  estilo: "lisa" | "listras" | "faixa" | "mangas";
}

function clarear(cor: string, f: number): string {
  const c = new THREE.Color(cor);
  const alvo = f > 0 ? 1 : 0;
  const k = Math.abs(f);
  return `#${c.lerp(new THREE.Color(alvo, alvo, alvo), k).getHexString()}`;
}

/** A camisa aberta num pano: frente à esquerda, costas à direita. */
function tecidoDaCamisa(u: Uniforme, numero: number, nome: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 512;
  const x = c.getContext("2d")!;
  x.fillStyle = u.camisa;
  x.fillRect(0, 0, 1024, 512);
  for (const meio of [256, 768]) {
    x.fillStyle = u.detalhe;
    if (u.estilo === "listras")
      for (let k = -5; k <= 5; k += 2) x.fillRect(meio + k * 23 - 11, 0, 23, 512);
    if (u.estilo === "faixa") {
      x.save();
      x.translate(meio, 230);
      x.rotate(meio < 512 ? -0.75 : 0.75);
      x.fillRect(-400, -27, 800, 54);
      x.restore();
    }
    if (u.estilo === "mangas") {
      x.fillRect(meio - 256, 0, 134, 512);
      x.fillRect(meio + 122, 0, 134, 512);
    }
    // Barra e punhos.
    x.fillStyle = u.estilo === "mangas" ? u.camisa : u.detalhe;
    x.fillRect(meio - 130, 484, 260, 10);
  }
  x.textAlign = "center";
  x.textBaseline = "middle";
  const borda = clarear(
    u.numero,
    new THREE.Color(u.numero).getHSL({ h: 0, s: 0, l: 0 }).l > 0.5 ? -0.8 : 0.85,
  );
  const escreve = (t: string, px: number, py: number, fonte: string, l: number) => {
    x.font = fonte;
    x.lineWidth = l;
    x.lineJoin = "round";
    x.strokeStyle = borda;
    if (u.estilo === "listras" || u.estilo === "faixa") x.strokeText(t, px, py);
    x.fillStyle = u.numero;
    x.fillText(t, px, py);
  };
  escreve(
    String(numero),
    768,
    238,
    "800 158px 'Big Shoulders Display Variable', Impact, sans-serif",
    10,
  );
  escreve(
    nome.toUpperCase(),
    768,
    142,
    "800 38px 'Big Shoulders Display Variable', Impact, sans-serif",
    5,
  );
  escreve(
    String(numero),
    214,
    208,
    "800 44px 'Big Shoulders Display Variable', Impact, sans-serif",
    5,
  );
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Dobras de pano, iguais para todos: um relevo de ondas suaves. */
let relevo: THREE.CanvasTexture | null = null;
function relevoDoPano(): THREE.CanvasTexture {
  if (relevo) return relevo;
  const n = 256;
  const c = document.createElement("canvas");
  c.width = c.height = n;
  const x = c.getContext("2d")!;
  const img = x.createImageData(n, n);
  const alt = (i: number, j: number) => {
    const u = (i / n) * Math.PI * 2;
    const v = (j / n) * Math.PI * 2;
    return (
      0.5 +
      0.2 * Math.sin(3 * u + 1.7 * Math.sin(2 * v)) +
      0.14 * Math.sin(5 * v + 2 * Math.sin(3 * u + 1)) +
      0.1 * Math.sin(9 * u + 4 * v + 1.3 * Math.sin(5 * v))
    );
  };
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const v = Math.round(alt(i, j) * 255);
      img.data.set([v, v, v, 255], (j * n + i) * 4);
    }
  x.putImageData(img, 0, 0);
  relevo = new THREE.CanvasTexture(c);
  relevo.wrapS = relevo.wrapT = THREE.RepeatWrapping;
  relevo.repeat.set(3, 2.2);
  return relevo;
}

export interface Aparencia {
  pele: string;
  cabelo: string;
  corte: "curto" | "topete" | "cacheado" | "black" | "longo" | "careca";
  chuteira: string;
}

const materiais = new Map<string, THREE.MeshStandardMaterial>();
function material(cor: string, aspero: number, extra?: THREE.MeshStandardMaterialParameters) {
  const chave = `${cor}|${aspero}|${extra ? 1 : 0}`;
  let m = materiais.get(chave);
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color: cor,
      roughness: aspero,
      vertexColors: true,
      ...extra,
    });
    materiais.set(chave, m);
  }
  return m;
}

export class Jogador3D {
  readonly grupo = new THREE.Group();
  private readonly ossos: THREE.Bone[] = [];

  constructor(
    modelo: Modelo,
    uniforme: Uniforme,
    aparencia: Aparencia,
    {
      numero,
      nome,
      goleiro,
      altura,
    }: { numero: number; nome: string; goleiro: boolean; altura: number },
  ) {
    for (const o of modelo.ossos) {
      const b = new THREE.Bone();
      b.position.set(...o.desloc);
      this.ossos.push(b);
      if (o.pai >= 0) this.ossos[o.pai]!.add(b);
    }
    this.grupo.add(this.ossos[0]!);
    const esqueleto = new THREE.Skeleton(
      this.ossos,
      modelo.inversas.map((m) => m.clone()),
    );
    const pano = { bumpMap: relevoDoPano(), bumpScale: 0.7 };
    const pecas: [string, THREE.Material][] = [
      ["pele", material(aparencia.pele, 0.62)],
      [
        goleiro ? "luvas" : "maos",
        goleiro ? material("#e9edf0", 0.7) : material(aparencia.pele, 0.62),
      ],
      [
        "camisa",
        new THREE.MeshStandardMaterial({
          map: tecidoDaCamisa(uniforme, numero, nome),
          roughness: 0.78,
          vertexColors: true,
          ...pano,
        }),
      ],
      ["calcao", material(uniforme.calcao, 0.8, pano)],
      ["meias", material(uniforme.meias, 0.9)],
      ["chuteiras", material(aparencia.chuteira, 0.35)],
    ];
    if (aparencia.corte !== "careca")
      pecas.push([`cabelo_${aparencia.corte}`, material(aparencia.cabelo, 0.85)]);
    for (const [nomeDaPeca, mat] of pecas) {
      const malha = new THREE.SkinnedMesh(modelo.pecas.get(nomeDaPeca)!, mat);
      malha.bind(esqueleto, new THREE.Matrix4());
      malha.castShadow = true;
      malha.receiveShadow = true;
      malha.frustumCulled = false;
      this.grupo.add(malha);
    }
    this.grupo.scale.setScalar(altura / 1.83);
  }

  /** Põe o jogador na pose, no chão em (x, y), virado pelo rumo. */
  posar(pose: Pose, x: number, y: number, rumo: number) {
    this.grupo.position.set(x, y, 0);
    this.grupo.rotation.z = rumo;
    this.ossos[0]!.position.z = 0.96 + pose[2]!;
    for (let j = 0; j < JUNTAS; j++) {
      const q = 3 + j * 4;
      this.ossos[j]!.quaternion.set(pose[q]!, pose[q + 1]!, pose[q + 2]!, pose[q + 3]!);
    }
  }
}
