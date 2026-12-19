/**
 * O estádio da partida em 2.5D: placas de publicidade em volta do campo, arquibancadas em degraus
 * com a torcida (gente de verdade em miniatura, nas cores dos dois times), cobertura e refletores.
 *
 * A torcida é uma faixa desenhada uma vez por partida e esticada em cada degrau (em pedaços, para
 * acompanhar a perspectiva). Leve: umas poucas centenas de desenhos por quadro.
 */
import type { NaTela } from "./camera25d";

type Proj = (x: number, y: number, z?: number) => NaTela | null;

const COMPRIMENTO = 105;
const LARGURA = 68;
/** Degraus: começam a 8 m da linha, com 0,8 m de piso e 0,42 m de altura cada. */
const DEGRAUS = 28;
const INICIO = 8;
const PISO = 0.8;
const ALTURA = 0.42;
const BASE = 1.6;
const PEDACOS = 7;

/** Gerador simples com semente (a torcida é sempre a mesma). */
function sorteador(semente: number) {
  let s = semente >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const PELES = ["#f1c7a5", "#d9a37c", "#b9805a", "#8d5a3b", "#6b4229"];

/**
 * A faixa da torcida: gente lado a lado (camisa, cabeça, às vezes os braços para cima ou uma
 * bandeira), com a maioria na cor de cada time e o resto em roupa comum.
 */
function faixaDaTorcida(casa: string, fora: string, semente: number): HTMLCanvasElement {
  const w = 1400;
  const h = 34;
  const tela = document.createElement("canvas");
  tela.width = w;
  tela.height = h;
  const ctx = tela.getContext("2d")!;
  const rnd = sorteador(semente);
  const comuns = ["#e9e4d8", "#2b3440", "#56616e", "#8a96a3", "#1d232b", "#b8a68a"];
  let x = 2;
  while (x < w - 10) {
    const largura = 9 + rnd() * 3;
    if (rnd() < 0.06) {
      x += largura; // lugar vazio
      continue;
    }
    const r = rnd();
    const camisa = r < 0.5 ? casa : r < 0.68 ? fora : comuns[Math.floor(rnd() * comuns.length)]!;
    const alto = rnd() * 5;
    const ombro = h - 15 - alto;
    ctx.fillStyle = camisa;
    ctx.beginPath();
    ctx.roundRect(x, ombro, largura - 2, h - ombro, 3);
    ctx.fill();
    if (rnd() < 0.12) {
      // Braços para cima.
      ctx.fillRect(x, ombro - 7, 2, 8);
      ctx.fillRect(x + largura - 4, ombro - 7, 2, 8);
    }
    ctx.fillStyle = PELES[Math.floor(rnd() * PELES.length)]!;
    ctx.beginPath();
    ctx.arc(x + (largura - 2) / 2, ombro - 3.5, 3.4, 0, Math.PI * 2);
    ctx.fill();
    if (rnd() < 0.5) {
      ctx.fillStyle = "#1d1712";
      ctx.beginPath();
      ctx.arc(x + (largura - 2) / 2, ombro - 4.6, 3.3, Math.PI, Math.PI * 2);
      ctx.fill();
    }
    if (rnd() < 0.015) {
      // Bandeira.
      ctx.fillStyle = r < 0.6 ? casa : fora;
      ctx.fillRect(x + 4, 0, 18, 11);
      ctx.fillStyle = "#d8d2c4";
      ctx.fillRect(x + 3, 0, 1.5, ombro);
    }
    x += largura;
  }
  return tela;
}

const faixas = new Map<string, HTMLCanvasElement>();
function faixa(casa: string, fora: string, k: number): HTMLCanvasElement {
  const chave = `${casa}-${fora}-${k}`;
  let f = faixas.get(chave);
  if (!f) {
    f = faixaDaTorcida(casa, fora, 1213 + k * 7919);
    faixas.set(chave, f);
  }
  return f;
}

/** Um lado do estádio: a linha do campo de onde ele começa e para onde cresce. */
interface Lado {
  /** Ponto do degrau: `ao` = posição ao longo do lado (0 a 1), `fora` = metros para fora do campo. */
  ponto: (ao: number, fora: number, z: number) => [number, number, number];
  comprimento: number;
}

const LADOS: Lado[] = [
  // Fundo (do outro lado do campo, em frente à câmera de TV).
  {
    ponto: (a, f, z) => [-14 + a * (COMPRIMENTO + 28), LARGURA + f, z],
    comprimento: COMPRIMENTO + 28,
  },
  // Atrás do gol da esquerda.
  { ponto: (a, f, z) => [-f, -10 + a * (LARGURA + 20), z], comprimento: LARGURA + 20 },
  // Atrás do gol da direita.
  { ponto: (a, f, z) => [COMPRIMENTO + f, -10 + a * (LARGURA + 20), z], comprimento: LARGURA + 20 },
  // Perto da câmera (só aparece do alto).
  { ponto: (a, f, z) => [-14 + a * (COMPRIMENTO + 28), -f, z], comprimento: COMPRIMENTO + 28 },
];

/**
 * Os cantos, em diagonal, ligando as arquibancadas (antes ficava uma cunha preta entre elas): cada
 * degrau vai do fim de uma arquibancada ao começo da outra, na mesma distância do campo.
 */
const ENTRE = (
  de: (f: number) => [number, number],
  ate: (f: number) => [number, number],
): Lado => ({
  ponto: (a, f, z) => {
    const [x0, y0] = de(f);
    const [x1, y1] = ate(f);
    return [x0 + a * (x1 - x0), y0 + a * (y1 - y0), z];
  },
  comprimento: 16,
});
const CANTOS: Lado[] = [
  ENTRE(
    (f) => [-14, LARGURA + f],
    (f) => [-f, LARGURA + 10],
  ),
  ENTRE(
    (f) => [COMPRIMENTO + f, LARGURA + 10],
    (f) => [COMPRIMENTO + 14, LARGURA + f],
  ),
  ENTRE(
    (f) => [-f, -10],
    (f) => [-14, -f],
  ),
  ENTRE(
    (f) => [COMPRIMENTO + 14, -f],
    (f) => [COMPRIMENTO + f, -10],
  ),
];

function quad(
  ctx: CanvasRenderingContext2D,
  proj: Proj,
  pts: readonly [number, number, number][],
): boolean {
  const t = pts.map(([x, y, z]) => proj(x, y, z));
  if (t.some((p) => !p)) return false;
  ctx.beginPath();
  t.forEach((p, i) => (i ? ctx.lineTo(p!.x, p!.y) : ctx.moveTo(p!.x, p!.y)));
  ctx.closePath();
  return true;
}

/**
 * Estica um pedaço da faixa da torcida (de u0 a u1, em fração) no degrau: o canto de baixo à
 * esquerda em `a`, o de baixo à direita em `b` e o de cima à esquerda em `c` (transformação afim).
 * Os pontos estão em pixels de CSS; o canvas tem `dpr` pixels por pixel de CSS (tela com escala,
 * zoom do navegador), então a transformação inclui o `dpr`. Sem ele, a torcida saía do lugar e
 * escorregava para longe das arquibancadas conforme a câmera andava.
 */
export function esticar(
  ctx: CanvasRenderingContext2D,
  img: HTMLCanvasElement,
  u0: number,
  u1: number,
  a: NaTela,
  b: NaTela,
  c: NaTela,
  dpr: number,
) {
  const sw = (u1 - u0) * img.width;
  const sh = img.height;
  ctx.setTransform(
    (dpr * (b.x - a.x)) / sw,
    (dpr * (b.y - a.y)) / sw,
    (dpr * (c.x - a.x)) / sh,
    (dpr * (c.y - a.y)) / sh,
    dpr * c.x,
    dpr * c.y,
  );
  ctx.drawImage(img, u0 * img.width, 0, sw, sh, 0, 0, sw, sh);
}

/** Placas de publicidade (fictícias) em volta do campo, nas cores dos times e do jogo. */
function desenharPlacas(ctx: CanvasRenderingContext2D, proj: Proj, casa: string, fora: string) {
  const cores = ["#10161d", casa, "#10161d", "#f4c430", "#10161d", fora];
  const placa = (pts: [number, number, number][], k: number) => {
    ctx.fillStyle = cores[k % cores.length]!;
    if (quad(ctx, proj, pts)) {
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  };
  const h = 0.95;
  const largura = 7;
  // Ao longo das laterais (do fundo e da frente) e atrás dos gols.
  for (const y of [LARGURA + 4, -4]) {
    for (let k = 0, x = -2; x < COMPRIMENTO + 2; k++, x += largura)
      placa(
        [
          [x, y, 0],
          [x + largura - 0.3, y, 0],
          [x + largura - 0.3, y, h],
          [x, y, h],
        ],
        k,
      );
  }
  for (const x of [-4.5, COMPRIMENTO + 4.5]) {
    for (let k = 0, y = 4; y < LARGURA - 4; k++, y += largura)
      placa(
        [
          [x, y, 0],
          [x, y + largura - 0.3, 0],
          [x, y + largura - 0.3, h],
          [x, y, h],
        ],
        k + 2,
      );
  }
}

/** Um refletor no alto: a torre e a luz com brilho. */
function desenharRefletor(ctx: CanvasRenderingContext2D, proj: Proj, x: number, y: number) {
  const base = proj(x, y, 0);
  const topo = proj(x, y, 42);
  if (!base || !topo) return;
  ctx.strokeStyle = "#2a3440";
  ctx.lineWidth = Math.max(1, 1200 / topo.prof / 10);
  ctx.beginPath();
  ctx.moveTo(base.x, base.y);
  ctx.lineTo(topo.x, topo.y);
  ctx.stroke();
  const r = Math.max(6, 3000 / topo.prof);
  const brilho = ctx.createRadialGradient(topo.x, topo.y, 0, topo.x, topo.y, r * 3);
  brilho.addColorStop(0, "rgba(255, 252, 235, 0.95)");
  brilho.addColorStop(0.15, "rgba(255, 248, 220, 0.6)");
  brilho.addColorStop(1, "rgba(255, 245, 210, 0)");
  ctx.fillStyle = brilho;
  ctx.fillRect(topo.x - r * 3, topo.y - r * 3, r * 6, r * 6);
  ctx.fillStyle = "#fffdf2";
  ctx.fillRect(topo.x - r * 0.8, topo.y - r * 0.35, r * 1.6, r * 0.7);
}

/** O estádio inteiro, por trás do campo (placas, arquibancadas, cobertura e refletores). */
export function desenharEstadio(
  ctx: CanvasRenderingContext2D,
  proj: Proj,
  casa: string,
  fora: string,
  dpr: number,
) {
  const topoZ = BASE + DEGRAUS * ALTURA;
  const fundoFora = INICIO + DEGRAUS * PISO;
  // Refletores atrás das arquibancadas, nos cantos.
  for (const [x, y] of [
    [-24, LARGURA + 30],
    [COMPRIMENTO + 24, LARGURA + 30],
    [-24, -30],
    [COMPRIMENTO + 24, -30],
  ] as const)
    desenharRefletor(ctx, proj, x, y);
  // Os cantos primeiro (ficam atrás das pontas das arquibancadas).
  [...CANTOS, ...LADOS].forEach((lado, k) => {
    const li = k - CANTOS.length;
    // Parede de trás e cobertura.
    ctx.fillStyle = "#0d1319";
    if (
      quad(ctx, proj, [
        lado.ponto(0, fundoFora, 0),
        lado.ponto(1, fundoFora, 0),
        lado.ponto(1, fundoFora, topoZ + 9),
        lado.ponto(0, fundoFora, topoZ + 9),
      ])
    )
      ctx.fill();
    ctx.fillStyle = "#1a222b";
    if (
      quad(ctx, proj, [
        lado.ponto(0, fundoFora, topoZ + 9),
        lado.ponto(1, fundoFora, topoZ + 9),
        lado.ponto(1, INICIO + 4, topoZ + 7.5),
        lado.ponto(0, INICIO + 4, topoZ + 7.5),
      ])
    )
      ctx.fill();
    // Degraus de trás para a frente (os da frente cobrem os de trás).
    // Atrás do gol da direita fica mais gente do visitante.
    const img0 = li === 2 ? [fora, casa] : [casa, fora];
    for (let k = DEGRAUS - 1; k >= 0; k--) {
      const afast = INICIO + k * PISO;
      const z = BASE + k * ALTURA;
      // Espelho do degrau (vertical) e o piso.
      ctx.fillStyle = k % 2 ? "#26303b" : "#222b35";
      if (
        quad(ctx, proj, [
          lado.ponto(0, afast, z - ALTURA),
          lado.ponto(1, afast, z - ALTURA),
          lado.ponto(1, afast, z),
          lado.ponto(0, afast, z),
        ])
      )
        ctx.fill();
      ctx.fillStyle = k % 2 ? "#303b47" : "#2b3541";
      if (
        quad(ctx, proj, [
          lado.ponto(0, afast, z),
          lado.ponto(1, afast, z),
          lado.ponto(1, afast + PISO, z),
          lado.ponto(0, afast + PISO, z),
        ])
      )
        ctx.fill();
      // A torcida em pé no piso do degrau.
      const img = faixa(img0[0]!, img0[1]!, k % 5);
      const metros = lado.comprimento;
      const voltas = metros / 60; // a faixa cobre uns 60 m de gente (uns 110 torcedores)
      for (let p = 0; p < PEDACOS; p++) {
        const a0 = p / PEDACOS;
        const a1 = (p + 1) / PEDACOS;
        const pa = proj(...lado.ponto(a0, afast + PISO * 0.45, z));
        const pb = proj(...lado.ponto(a1, afast + PISO * 0.45, z));
        const pc = proj(...lado.ponto(a0, afast + PISO * 0.45, z + 1.15));
        if (!pa || !pb || !pc) continue;
        const u = (a0 * voltas) % 1;
        const du = (a1 - a0) * voltas;
        // O pedaço pode passar do fim da faixa: desenha em duas partes.
        if (u + du <= 1) esticar(ctx, img, u, u + du, pa, pb, pc, dpr);
        else {
          const meio = (1 - u) / du;
          const pm = proj(...lado.ponto(a0 + (a1 - a0) * meio, afast + PISO * 0.45, z));
          const pmc = proj(...lado.ponto(a0 + (a1 - a0) * meio, afast + PISO * 0.45, z + 1.15));
          if (pm && pmc) {
            esticar(ctx, img, u, 1, pa, pm, pc, dpr);
            esticar(ctx, img, 0, u + du - 1, pm, pb, pmc, dpr);
          }
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
    // Mureta na frente da arquibancada.
    ctx.fillStyle = "#3a4552";
    if (
      quad(ctx, proj, [
        lado.ponto(0, INICIO - 0.3, 0),
        lado.ponto(1, INICIO - 0.3, 0),
        lado.ponto(1, INICIO - 0.3, BASE),
        lado.ponto(0, INICIO - 0.3, BASE),
      ])
    )
      ctx.fill();
  });
  desenharPlacas(ctx, proj, casa, fora);
}
