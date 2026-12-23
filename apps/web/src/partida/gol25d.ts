/**
 * O gol da partida em 2.5D: traves roliças e a rede inteira (fundo, teto e os dois lados), em malha,
 * com a barriga que o peso dela faz e o tranco da bola quando entra. Contas puras de um lado (a
 * forma da rede, testada em Node) e o desenho do outro.
 */
import type { NaTela } from "./camera25d";

type Proj = (x: number, y: number, z?: number) => NaTela | null;
type Ponto = [number, number, number];

const COMPRIMENTO = 105;
const MEIO_Y = 34;
/** Metade da largura e altura do gol, por dentro das traves (m). */
const A = 3.66;
const ALTO = 2.44;
/** Quanto a rede entra para trás em cima e embaixo (m). */
const FUNDO_EM_CIMA = 0.95;
const FUNDO_EMBAIXO = 2.1;
/** Lado de cada quadrado da malha (m): o de verdade é 0,12; na tela, menor que isto vira borrão. */
const MALHA = 0.3;

/** A bola dentro do gol: quanto passou da linha, onde está na largura e a altura. */
export interface BolaNaRede {
  dentro: number;
  y: number;
  z: number;
}

/** A bola em relação a um gol, ou `null` se não está dentro dele. */
export function bolaNaRede(lado: 0 | 1, x: number, y: number, z: number): BolaNaRede | null {
  const dentro = lado ? x - COMPRIMENTO : -x;
  if (!(dentro > 0.2) || dentro > 4 || Math.abs(y - MEIO_Y) > A + 0.3 || z > ALTO + 0.3)
    return null;
  return { dentro, y, z };
}

/**
 * Até onde a rede do fundo vai para trás (m) na largura `y` e na altura `z`: inclinada, mais aberta
 * embaixo, com uma barriga leve; onde a bola bate, ela estica e leva a malha em volta.
 */
export function fundoDaRede(y: number, z: number, bola: BolaNaRede | null): number {
  const h = Math.max(0, Math.min(1, z / ALTO));
  const reta = FUNDO_EMBAIXO + (FUNDO_EM_CIMA - FUNDO_EMBAIXO) * h;
  const barriga = 0.16 * Math.sin(Math.PI * h) * (1 - (Math.abs(y - MEIO_Y) / A) ** 4);
  const parada = reta - barriga;
  if (!bola) return parada;
  const d2 = (y - bola.y) ** 2 + (z - bola.z) ** 2;
  // A bola empurra a rede até ficar uns 15 cm à frente dela, no máximo 1,2 m além do lugar.
  const empurra = Math.min(1.2, bola.dentro + 0.15 - parada);
  return empurra > 0 ? parada + empurra * Math.exp(-d2 / 0.55) : parada;
}

/** Um pano da rede: `u` e `v` de 0 a 1. */
type Pano = (u: number, v: number) => Ponto;

function panos(lado: 0 | 1, bola: BolaNaRede | null) {
  const x = (fundo: number) => (lado ? COMPRIMENTO + fundo : -fundo);
  const fundo: Pano = (u, v) => {
    const y = MEIO_Y - A + 2 * A * u;
    const z = ALTO * v;
    return [x(fundoDaRede(y, z, bola)), y, z];
  };
  // O teto pende um pouco no meio.
  const teto: Pano = (u, v) => {
    const y = MEIO_Y - A + 2 * A * u;
    return [
      x(fundoDaRede(y, ALTO, bola) * v),
      y,
      ALTO - 0.1 * Math.sin(Math.PI * v) * Math.sin(Math.PI * u),
    ];
  };
  const lateral =
    (y: number): Pano =>
    (u, v) => {
      const z = ALTO * v;
      return [x(fundoDaRede(y, z, null) * u), y, z];
    };
  return { fundo, teto, perto: lateral(MEIO_Y - A), longe: lateral(MEIO_Y + A) };
}

/** Desenha um pano: um véu bem leve e a malha por cima, com o fio na espessura da distância. */
function desenharPano(
  ctx: CanvasRenderingContext2D,
  proj: Proj,
  pano: Pano,
  metros: [number, number],
  pxPorMetro: number,
  forca: number,
) {
  const nu = Math.max(2, Math.round(metros[0] / MALHA));
  const nv = Math.max(2, Math.round(metros[1] / MALHA));
  const pontos: NaTela[][] = [];
  for (let i = 0; i <= nu; i++) {
    const coluna: NaTela[] = [];
    for (let j = 0; j <= nv; j++) {
      const p = proj(...pano(i / nu, j / nv));
      if (!p) return;
      coluna.push(p);
    }
    pontos.push(coluna);
  }
  ctx.beginPath();
  const borda = [
    ...pontos.map((c) => c[0]!),
    ...pontos[nu]!.slice(1),
    ...pontos.map((c) => c[nv]!).reverse(),
    ...pontos[0]!.slice(1, -1).reverse(),
  ];
  borda.forEach((p, k) => (k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.fillStyle = `rgba(236, 242, 246, ${0.07 * forca})`;
  ctx.fill();
  ctx.beginPath();
  for (const coluna of pontos)
    coluna.forEach((p, k) => (k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  for (let j = 0; j <= nv; j++)
    pontos.forEach((c, k) => (k ? ctx.lineTo(c[j]!.x, c[j]!.y) : ctx.moveTo(c[j]!.x, c[j]!.y)));
  const meio = pontos[nu >> 1]![nv >> 1]!;
  ctx.lineWidth = Math.max(0.55, Math.min(1.5, (0.022 * pxPorMetro) / meio.prof));
  ctx.strokeStyle = `rgba(242, 246, 250, ${0.62 * forca})`;
  ctx.stroke();
}

/** Uma trave roliça: a sombra na borda, o branco e o brilho de um lado. */
function desenharTrave(
  ctx: CanvasRenderingContext2D,
  proj: Proj,
  pontos: readonly Ponto[],
  pxPorMetro: number,
  largura: number,
) {
  const p = pontos.map((q) => proj(...q));
  if (p.some((q) => !q)) return;
  const l = Math.max(1.6, (largura * pxPorMetro) / p[p.length >> 1]!.prof);
  const passada = (cor: string, w: number, dx: number) => {
    ctx.strokeStyle = cor;
    ctx.lineWidth = w;
    ctx.beginPath();
    p.forEach((q, k) => (k ? ctx.lineTo(q!.x + dx, q!.y + dx) : ctx.moveTo(q!.x + dx, q!.y + dx)));
    ctx.stroke();
  };
  passada("#8d979d", l, 0);
  passada("#eef2f1", l * 0.74, -l * 0.08);
  passada("#ffffff", l * 0.3, -l * 0.18);
}

/**
 * Metade do gol. "atras": o fundo, o teto, o lado de longe, a trave de longe e o travessão, que
 * ficam por trás de quem está na área; "frente": o lado e a trave mais perto da câmera, que ficam
 * por cima de quem (e da bola que) entrou no gol.
 */
export function desenharGol(
  ctx: CanvasRenderingContext2D,
  proj: Proj,
  lado: 0 | 1,
  parte: "atras" | "frente",
  bola: BolaNaRede | null,
  pxPorMetro: number,
  tamanho: number,
) {
  const x = lado ? COMPRIMENTO : 0;
  const s = lado ? 1 : -1;
  const t = 0.13 * Math.max(1, tamanho * 0.6);
  const { fundo, teto, perto, longe } = panos(lado, bola);
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (parte === "atras") {
    // A sombra da rede na grama.
    const chao = [
      [x, MEIO_Y - A, 0],
      [x + s * FUNDO_EMBAIXO, MEIO_Y - A, 0],
      [x + s * FUNDO_EMBAIXO, MEIO_Y + A, 0],
      [x, MEIO_Y + A, 0],
    ].map(([a, b, c]) => proj(a!, b!, c));
    if (chao.every(Boolean)) {
      ctx.beginPath();
      chao.forEach((p, k) => (k ? ctx.lineTo(p!.x, p!.y) : ctx.moveTo(p!.x, p!.y)));
      ctx.closePath();
      ctx.fillStyle = "rgba(4, 22, 8, 0.2)";
      ctx.fill();
    }
    desenharPano(ctx, proj, longe, [FUNDO_EMBAIXO, ALTO], pxPorMetro, 0.8);
    desenharPano(ctx, proj, fundo, [2 * A, ALTO], pxPorMetro, 0.9);
    desenharPano(ctx, proj, teto, [2 * A, FUNDO_EM_CIMA], pxPorMetro, 0.9);
    desenharTrave(
      ctx,
      proj,
      [
        [x, MEIO_Y + A, 0],
        [x, MEIO_Y + A, ALTO],
        [x, MEIO_Y - A, ALTO],
      ],
      pxPorMetro,
      t,
    );
  } else {
    desenharPano(ctx, proj, perto, [FUNDO_EMBAIXO, ALTO], pxPorMetro, 1);
    desenharTrave(
      ctx,
      proj,
      [
        [x, MEIO_Y - A, 0],
        [x, MEIO_Y - A, ALTO],
      ],
      pxPorMetro,
      t,
    );
  }
  ctx.restore();
}
