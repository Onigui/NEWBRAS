/** Teste da partida em 3D: ataque contra defesa, os dois lados pela CPU. Só para ver, sem controle. */
import "@fontsource-variable/big-shoulders-display";
import * as THREE from "three";
import {
  ATAQUE,
  DEFESA,
  misturarPose,
  Partida3D,
  POR_QUADRO,
  RAIO,
  type V3,
} from "@newbras/engine/futebol3d";
import { montarEstadio, vida } from "./estadio3d";
import { carregarModelo, Jogador3D, type Aparencia, type Uniforme } from "./jogador3d";

const p = new URLSearchParams(location.search);
const semente = p.get("semente") ?? "natal";

const VERMELHO: Uniforme = {
  camisa: "#c8262d",
  detalhe: "#f4f0e8",
  calcao: "#f4f0e8",
  meias: "#c8262d",
  numero: "#f4f0e8",
  estilo: "mangas",
};
const AZUL: Uniforme = {
  camisa: "#f4f1ea",
  detalhe: "#2359b4",
  calcao: "#2359b4",
  meias: "#f4f1ea",
  numero: "#2359b4",
  estilo: "listras",
};
const GOLEIRO: Uniforme = {
  camisa: "#2c9a55",
  detalhe: "#1c6a3a",
  calcao: "#1c6a3a",
  meias: "#2c9a55",
  numero: "#f4f0e8",
  estilo: "lisa",
};
const PRETA = "#2b2b30";
/** Como é cada um, na ordem dos elencos do teste. */
const CARAS: readonly Aparencia[] = [
  { pele: "#96623f", cabelo: "#26201c", corte: "cacheado", chuteira: PRETA },
  { pele: "#e6b594", cabelo: "#6a4526", corte: "curto", barba: "curta", chuteira: PRETA },
  { pele: "#5c3c2c", cabelo: "#221a18", corte: "black", chuteira: "#f3d23b", peso: 0.95 },
  { pele: "#d6a076", cabelo: "#34241c", corte: "comprido", faixa: true, chuteira: "#f2f2f2" },
  { pele: "#aa7450", cabelo: "#ecd886", corte: "moicano", chuteira: "#ec5a96", ombros: 1.03 },
  { pele: "#704832", cabelo: "#1e1816", corte: "maquina", chuteira: "#58c7e8", peso: 0.93 },
  { pele: "#e2b18e", cabelo: "#2e2420", corte: "topete", chuteira: PRETA },
  { pele: "#6a4432", cabelo: "#1e1816", corte: "careca", barba: "cheia", chuteira: PRETA, peso: 1.13, ombros: 1.05 }, // prettier-ignore
  { pele: "#ebc0a0", cabelo: "#a9a9ab", corte: "curto", barba: "curta", chuteira: PRETA, peso: 1.07 }, // prettier-ignore
  { pele: "#8c5a3c", cabelo: "#231c1a", corte: "maquina", chuteira: "#f2f2f2" },
  { pele: "#dba680", cabelo: "#8a5a2c", corte: "coque", chuteira: "#ec5a96", peso: 0.95 },
  { pele: "#c08a60", cabelo: "#2a201c", corte: "comprido", chuteira: PRETA },
  { pele: "#50342a", cabelo: "#1c1614", corte: "cacheado", barba: "curta", chuteira: "#f3d23b" },
];

const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.shadowMap.enabled = true;
r.shadowMap.type = THREE.PCFShadowMap;
document.body.style.cssText = "margin:0;background:#20242c;overflow:hidden";
document.body.append(r.domElement);

const cena = new THREE.Scene();
{
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 256;
  const x = c.getContext("2d")!;
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "#7fa4c8");
  g.addColorStop(0.6, "#f0d3a4");
  g.addColorStop(1, "#f3b87c");
  x.fillStyle = g;
  x.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  cena.background = t;
}
// Sol dourado de um lado e sombra azulada do outro.
cena.add(new THREE.HemisphereLight("#d3e0ff", "#a39e86", 2.0));
const sol = new THREE.DirectionalLight("#ffe3bb", 3.1);
sol.castShadow = true;
sol.shadow.mapSize.set(4096, 4096);
Object.assign(sol.shadow.camera, { left: -34, right: 34, top: 30, bottom: -30, near: 1, far: 140 });
sol.shadow.normalBias = 0.03;
sol.shadow.bias = -0.0004;
cena.add(sol, sol.target);
montarEstadio(cena, { mandante: ["#bf2d30", "#ece6da"] });

const camera = new THREE.PerspectiveCamera(24, 16 / 9, 1, 300);
camera.up.set(0, 0, 1);
const caber = () => {
  r.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
};
addEventListener("resize", caber);
caber();

await document.fonts.load("800 80px 'Big Shoulders Display Variable'").catch(() => null);
const modelo = await carregarModelo(import.meta.env.BASE_URL);
const partida = new Partida3D(semente, ATAQUE, DEFESA);
const bonecos = partida.jogadores.map((j) => {
  const goleiro = j.atleta.papel === "goleiro";
  const b = new Jogador3D(
    modelo,
    goleiro ? GOLEIRO : j.time === 0 ? VERMELHO : AZUL,
    CARAS[j.i % CARAS.length]!,
    { numero: j.atleta.numero, goleiro, altura: j.atleta.altura },
  );
  cena.add(b.grupo);
  return b;
});

// A bola de gomos, em facetas.
const bola = (() => {
  const g = new THREE.IcosahedronGeometry(RAIO * 1.2, 2);
  const n = g.getAttribute("position").count;
  const cor = new Float32Array(n * 3).fill(0.96);
  const centros = new THREE.IcosahedronGeometry(1, 0).getAttribute("position");
  const pos = g.getAttribute("position");
  const v = new THREE.Vector3();
  const w = new THREE.Vector3();
  for (let i = 0; i < n; i += 3) {
    v.set(0, 0, 0);
    for (let k = 0; k < 3; k++) v.add(w.fromBufferAttribute(pos, i + k));
    v.normalize();
    let perto = 0;
    for (let k = 0; k < centros.count; k++)
      perto = Math.max(perto, v.dot(w.fromBufferAttribute(centros, k).normalize()));
    if (perto > 0.965) cor.fill(0.03, i * 3, i * 3 + 9);
  }
  g.setAttribute("color", new THREE.BufferAttribute(cor, 3));
  g.computeVertexNormals();
  const m = new THREE.Mesh(
    g,
    new THREE.MeshLambertMaterial({ vertexColors: true, emissive: "#3a3a3a" }),
  );
  m.castShadow = true;
  cena.add(m);
  return m;
})();

// ---------- câmera

const mira = new THREE.Vector3(34, 0, 0);
let zoom = 1;
let lance = 0;
function enquadrar(dt: number) {
  const b = partida.bola.p;
  const novo = partida.lance !== lance;
  lance = partida.lance;
  let alvo = new THREE.Vector3(
    Math.min(41, Math.max(14, b.x * 0.86 + 5)),
    Math.max(-15, Math.min(15, b.y * 0.62)),
    0,
  );
  let quer = 1;
  if (partida.estado === "gol" && partida.t - partida.estadoEm > 0.9) {
    // No gol, a câmera chega em quem marcou.
    const a = partida.jogadores[partida.autorDoGol]!.corpo;
    alvo = new THREE.Vector3(a.x, a.y, 0.6);
    quer = 0.46;
  }
  const k = novo ? 1 : 1 - Math.exp(-dt * 2.4);
  mira.lerp(alvo, k);
  zoom += (quer - zoom) * (novo ? 1 : 1 - Math.exp(-dt * 1.9));
  const d = 49 * zoom;
  const alto = 0.4 - 0.13 * (1 - zoom);
  camera.position.set(
    mira.x - Math.sin(0.08) * d,
    mira.y - Math.cos(alto) * d,
    mira.z + Math.sin(alto) * d,
  );
  camera.lookAt(mira);
  iluminar(mira);
}
function iluminar(m: THREE.Vector3) {
  sol.target.position.set(m.x, m.y + 2, 0);
  sol.position.set(m.x - 46, m.y - 34, 36);
}

// ---------- replay do gol: o que já aconteceu, de perto e devagar

interface Foto {
  t: number;
  poses: Float32Array[];
  lugar: [x: number, y: number, rumo: number][];
  bola: V3;
}
const fita: Foto[] = [];
let replay: { t: number; fim: number; lado: number } | null = null;
let replaysFeitos = 0;
let ultimoReplay = -1;
const RAPIDEZ = 0.55;
const focoDoReplay = new THREE.Vector3();
const poseDoReplay = new Float32Array(POR_QUADRO);
function gravar() {
  fita.push({
    t: partida.t,
    poses: partida.jogadores.map((j) => j.corpo.pose.slice()),
    lugar: partida.jogadores.map((j) => [j.corpo.x, j.corpo.y, j.corpo.rumo]),
    bola: { ...partida.bola.p },
  });
  while (fita.length > 2 && fita[0]!.t < partida.t - 9) fita.shift();
}
function passarReplay(dt: number) {
  const r1 = replay!;
  r1.t += dt * RAPIDEZ;
  let i = fita.findIndex((f) => f.t >= r1.t);
  if (i < 1) i = r1.t > fita[0]!.t ? fita.length - 1 : 1;
  const [a, b] = [fita[i - 1]!, fita[i]!];
  const k = Math.min(1, Math.max(0, (r1.t - a.t) / (b.t - a.t || 1)));
  bonecos.forEach((boneco, n) => {
    const [p0, p1] = [a.lugar[n]!, b.lugar[n]!];
    // O giro do quadril é dentro do espaço do clipe: na troca de clipe, vale o mais próximo.
    const trocou = Math.abs(p0[2] - p1[2]) > 0.25;
    const perto = k < 0.5 ? a : b;
    poseDoReplay.set((trocou ? perto : b).poses[n]!);
    if (!trocou) misturarPose(a.poses[n]!, poseDoReplay, k);
    boneco.posar(
      poseDoReplay,
      p0[0] + (p1[0] - p0[0]) * k,
      p0[1] + (p1[1] - p0[1]) * k,
      trocou ? perto.lugar[n]![2] : p0[2] + (p1[2] - p0[2]) * k,
    );
  });
  const mix = (c: "x" | "y" | "z") => a.bola[c] + (b.bola[c] - a.bola[c]) * k;
  porBola({ x: mix("x"), y: mix("y"), z: mix("z") }, dt * RAPIDEZ);
  const alvo = new THREE.Vector3(Math.min(50.5, mix("x")), mix("y"), 0.9 + mix("z") * 0.25);
  focoDoReplay.lerp(alvo, 1 - Math.exp(-dt * 4));
  const f = focoDoReplay;
  if (r1.lado === 0) camera.position.set(f.x - 5.5, f.y - 13.5, 2.6);
  else camera.position.set(f.x - 15, f.y * 0.6 - 5, 3);
  camera.lookAt(f);
  iluminar(f);
  if (r1.t >= r1.fim) {
    replay = null;
    partida.novoLance();
  }
}

const eixo = new THREE.Vector3();
const giro = new THREE.Quaternion();
const antesDaBola = new THREE.Vector3();
function porBola(b: V3, dt: number) {
  bola.position.set(b.x, b.y, Math.max(b.z, RAIO * 1.2));
  const dx = b.x - antesDaBola.x;
  const dy = b.y - antesDaBola.y;
  const h = Math.hypot(dx, dy);
  if (dt > 0 && h > 0.001 && h < 3) {
    eixo.set(-dy / h, dx / h, 0);
    bola.quaternion.premultiply(giro.setFromAxisAngle(eixo, h / RAIO));
  }
  antesDaBola.set(b.x, b.y, b.z);
}
function quadro(dt: number, desenha = true) {
  vida.t.value += dt;
  if (replay) {
    passarReplay(dt);
    if (desenha) r.render(cena, camera);
    return;
  }
  partida.avancar(dt);
  gravar();
  const passou = partida.t - partida.estadoEm;
  if (partida.estado === "gol" && passou > 3.4 && ultimoReplay !== partida.lance) {
    ultimoReplay = partida.lance;
    replay = { t: partida.estadoEm - 2.6, fim: partida.estadoEm + 0.8, lado: replaysFeitos++ % 2 };
    const de = fita.find((f) => f.t >= replay!.t)!.bola;
    focoDoReplay.set(Math.min(50.5, de.x), de.y, 0.9);
  }
  partida.jogadores.forEach((j, i) => {
    const c = j.corpo;
    bonecos[i]!.posar(c.pose, c.x, c.y, c.rumo);
  });
  porBola(partida.bola.p, dt);
  const festa =
    partida.estado === "gol" ? 1 : ["defesa", "trave", "chute"].includes(ultimo()) ? 0.45 : 0.18;
  vida.festa.value += (festa - vida.festa.value) * (1 - Math.exp(-dt * 3));
  enquadrar(dt);
  if (desenha) r.render(cena, camera);
}
function ultimo(): string {
  const e = partida.eventos[partida.eventos.length - 1];
  return e && partida.t - e.t < 1.6 ? e.tipo : "";
}

// Para filmar quadro a quadro; sem isso, roda no tempo real.
Object.assign(window, {
  __partida: partida,
  __quadro: quadro,
  __so: (d: number) => quadro(d, false),
});
if (p.has("filme")) document.title = "pronto";
else {
  let antes = performance.now();
  const volta = (agora: number) => {
    quadro(Math.min(0.05, (agora - antes) / 1000));
    antes = agora;
    requestAnimationFrame(volta);
  };
  requestAnimationFrame(volta);
}
