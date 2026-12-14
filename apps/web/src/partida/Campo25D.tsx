/**
 * A partida em 2.5D (demo da etapa): o campo em perspectiva, desenhado num canvas a cada quadro,
 * com a câmera de TV que segue a bola e aproxima nos lances de perigo, a bola com sombra mostrando
 * a altura, grama listrada, luz e torcida em volta. Mostra o que o motor calcula, sem inventar
 * corrida nem chute: os jogadores são miniaturas ou jogadores de botão.
 *
 * Leve de propósito: canvas 2D, sem biblioteca, roda no navegador de PC fraco e no celular.
 */
import { useEffect, useLayoutEffect, useRef } from "react";
import {
  cameraDoModo,
  escalaDaTela,
  estadoInicial,
  projetor,
  seguir,
  type EstadoDaCamera,
  type ModoDaCamera,
  type NaTela,
} from "./camera25d";
import type { CorTime } from "./MiniCampo";
import type { Instantaneo } from "./usePartidaAoVivo";

export type EstiloDosJogadores = "miniaturas" | "botao";

interface Props {
  anterior: Instantaneo;
  atual: Instantaneo;
  fracao: number;
  /** Altura da bola em metros. */
  altura: number;
  cores: { casa: CorTime; fora: CorTime };
  numeros?: readonly (number | undefined)[];
  estilo: EstiloDosJogadores;
  camera: ModoDaCamera;
  /** Lance de perigo na tela (a câmera aproxima). */
  perigo: boolean;
  /** Coletivo em campo reduzido: metros de verdade por metro do quadro (os jogadores ficam maiores). */
  escala?: number;
}

const COMPRIMENTO = 105;
const LARGURA = 68;
const MEIO_X = COMPRIMENTO / 2;
const MEIO_Y = LARGURA / 2;
const GRAMA = ["#2f8a3e", "#2a7c37"] as const;
const LINHA = "rgba(244, 248, 240, 0.92)";
const PELES = ["#f1c7a5", "#d9a37c", "#b9805a", "#8d5a3b", "#6b4229", "#e8b896"] as const;

type Proj = (x: number, y: number, z?: number) => NaTela | null;

/** Pixels por metro a 1 m de profundidade, na tela que está sendo desenhada agora. */
let pxPorMetro = 1000;

/** Torcida: pontinhos fixos nas arquibancadas, sorteados uma vez (sempre os mesmos). */
interface Torcedor {
  x: number;
  y: number;
  z: number;
  cor: number;
}

function montarTorcida(): Torcedor[] {
  let s = 20261213;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
  const lista: Torcedor[] = [];
  // Arquibancada: começa 5 m fora do campo e sobe 14 m em 22 m de profundidade.
  const degrau = (d: number) => ({ fora: 5 + d * 22, z: 0.8 + d * 14 });
  for (let i = 0; i < 4200; i++) {
    const lado = rnd();
    const d = rnd();
    const { fora, z } = degrau(d);
    const cor = rnd();
    if (lado < 0.42) lista.push({ x: -8 + rnd() * (COMPRIMENTO + 16), y: LARGURA + fora, z, cor });
    else if (lado < 0.6) lista.push({ x: -8 + rnd() * (COMPRIMENTO + 16), y: -fora, z, cor });
    else if (lado < 0.8) lista.push({ x: -fora, y: -6 + rnd() * (LARGURA + 12), z, cor });
    else lista.push({ x: COMPRIMENTO + fora, y: -6 + rnd() * (LARGURA + 12), z, cor });
  }
  return lista;
}

const TORCIDA = montarTorcida();

function poligono(
  ctx: CanvasRenderingContext2D,
  proj: Proj,
  pontos: readonly (readonly [number, number, number?])[],
): boolean {
  const naTela = pontos.map(([x, y, z]) => proj(x, y, z ?? 0));
  if (naTela.some((p) => !p)) return false;
  ctx.beginPath();
  naTela.forEach((p, i) => (i ? ctx.lineTo(p!.x, p!.y) : ctx.moveTo(p!.x, p!.y)));
  ctx.closePath();
  return true;
}

function linha(
  ctx: CanvasRenderingContext2D,
  proj: Proj,
  pontos: readonly (readonly [number, number, number?])[],
  largura: number,
  fechar = false,
) {
  const naTela = pontos.map(([x, y, z]) => proj(x, y, z ?? 0));
  if (naTela.some((p) => !p)) return;
  const meio = naTela[Math.floor(naTela.length / 2)]!;
  ctx.lineWidth = Math.max(1, (largura * pxPorMetro) / meio.prof);
  ctx.beginPath();
  naTela.forEach((p, i) => (i ? ctx.lineTo(p!.x, p!.y) : ctx.moveTo(p!.x, p!.y)));
  if (fechar) ctx.closePath();
  ctx.stroke();
}

const arco = (cx: number, cy: number, r: number, de: number, ate: number, n = 28) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = de + ((ate - de) * i) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const;
  });

/** Gramado, linhas e gols. */
function desenharCampo(ctx: CanvasRenderingContext2D, proj: Proj) {
  // Entorno (pista e gramado de fora).
  ctx.fillStyle = "#1f5e2b";
  if (
    poligono(ctx, proj, [
      [-5, -5],
      [COMPRIMENTO + 5, -5],
      [COMPRIMENTO + 5, LARGURA + 5],
      [-5, LARGURA + 5],
    ])
  )
    ctx.fill();
  // Faixas cortadas na grama.
  const faixas = 14;
  for (let i = 0; i < faixas; i++) {
    const x0 = (COMPRIMENTO * i) / faixas;
    const x1 = (COMPRIMENTO * (i + 1)) / faixas;
    ctx.fillStyle = GRAMA[i % 2]!;
    if (
      poligono(ctx, proj, [
        [x0, 0],
        [x1, 0],
        [x1, LARGURA],
        [x0, LARGURA],
      ])
    )
      ctx.fill();
  }
  ctx.strokeStyle = LINHA;
  ctx.lineCap = "round";
  const l = 0.14;
  linha(
    ctx,
    proj,
    [
      [0, 0],
      [COMPRIMENTO, 0],
      [COMPRIMENTO, LARGURA],
      [0, LARGURA],
    ],
    l,
    true,
  );
  linha(
    ctx,
    proj,
    [
      [MEIO_X, 0],
      [MEIO_X, LARGURA],
    ],
    l,
  );
  linha(ctx, proj, arco(MEIO_X, MEIO_Y, 9.15, 0, Math.PI * 2, 40), l, true);
  for (const lado of [0, 1] as const) {
    const x = lado ? COMPRIMENTO : 0;
    const s = lado ? -1 : 1;
    const area = [
      [x, MEIO_Y - 20.16],
      [x + s * 16.5, MEIO_Y - 20.16],
      [x + s * 16.5, MEIO_Y + 20.16],
      [x, MEIO_Y + 20.16],
    ] as const;
    linha(ctx, proj, area, l);
    linha(
      ctx,
      proj,
      [
        [x, MEIO_Y - 9.16],
        [x + s * 5.5, MEIO_Y - 9.16],
        [x + s * 5.5, MEIO_Y + 9.16],
        [x, MEIO_Y + 9.16],
      ],
      l,
    );
    // Meia-lua: o arco de 9,15 m em volta da marca do pênalti, só a parte fora da área.
    const px = x + s * 11;
    const abertura = Math.acos(5.5 / 9.15);
    linha(
      ctx,
      proj,
      lado
        ? arco(px, MEIO_Y, 9.15, Math.PI - abertura, Math.PI + abertura, 16)
        : arco(px, MEIO_Y, 9.15, -abertura, abertura, 16),
      l,
    );
  }
}

/** As traves e a rede de um gol (desenhadas na ordem da profundidade, junto com os jogadores). */
function desenharGol(ctx: CanvasRenderingContext2D, proj: Proj, lado: 0 | 1, tamanho: number) {
  const x = lado ? COMPRIMENTO : 0;
  const fundo = x + (lado ? 2 : -2);
  const a = 3.66;
  const h = 2.44;
  ctx.strokeStyle = "rgba(240, 244, 236, 0.35)";
  ctx.lineWidth = 1;
  // Rede: linhas do fundo e do teto.
  for (let i = 0; i <= 8; i++) {
    const y = MEIO_Y - a + (2 * a * i) / 8;
    linha(
      ctx,
      proj,
      [
        [x, y, h],
        [fundo, y, h * 0.75],
        [fundo, y, 0],
      ],
      0.02,
    );
  }
  for (let i = 0; i <= 4; i++) {
    const z = (h * 0.75 * i) / 4;
    linha(
      ctx,
      proj,
      [
        [fundo, MEIO_Y - a, z],
        [fundo, MEIO_Y + a, z],
      ],
      0.02,
    );
  }
  ctx.strokeStyle = "#f6f8f2";
  const t = 0.12 * Math.max(1, tamanho * 0.6);
  linha(
    ctx,
    proj,
    [
      [x, MEIO_Y - a, 0],
      [x, MEIO_Y - a, h],
      [x, MEIO_Y + a, h],
      [x, MEIO_Y + a, 0],
    ],
    t,
  );
}

function desenharTorcida(ctx: CanvasRenderingContext2D, proj: Proj, casa: string, fora: string) {
  // Base escura das arquibancadas.
  ctx.fillStyle = "#121a22";
  const faixas: (readonly [number, number, number?])[][] = [
    [
      [-10, LARGURA + 5, 0.5],
      [COMPRIMENTO + 10, LARGURA + 5, 0.5],
      [COMPRIMENTO + 10, LARGURA + 27, 15],
      [-10, LARGURA + 27, 15],
    ],
    [
      [-5, -10, 0.5],
      [-5, LARGURA + 10, 0.5],
      [-27, LARGURA + 10, 15],
      [-27, -10, 15],
    ],
    [
      [COMPRIMENTO + 5, -10, 0.5],
      [COMPRIMENTO + 5, LARGURA + 10, 0.5],
      [COMPRIMENTO + 27, LARGURA + 10, 15],
      [COMPRIMENTO + 27, -10, 15],
    ],
    [
      [-10, -5, 0.5],
      [COMPRIMENTO + 10, -5, 0.5],
      [COMPRIMENTO + 10, -27, 15],
      [-10, -27, 15],
    ],
  ];
  for (const f of faixas) if (poligono(ctx, proj, f)) ctx.fill();
  const cores = [casa, casa, casa, fora, "#d8d2c4", "#3a4652", "#8a96a3"];
  for (const p of TORCIDA) {
    const q = proj(p.x, p.y, p.z);
    if (!q) continue;
    const r = Math.max(1, (0.38 * pxPorMetro) / q.prof);
    ctx.fillStyle = cores[Math.floor(p.cor * cores.length)]!;
    ctx.fillRect(q.x - r / 2, q.y - r, r, r);
  }
}

function elipse(
  ctx: CanvasRenderingContext2D,
  proj: Proj,
  x: number,
  y: number,
  r: number,
  z = 0,
  n = 20,
): boolean {
  return poligono(
    ctx,
    proj,
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      return [x + r * Math.cos(a), y + r * Math.sin(a), z] as const;
    }),
  );
}

interface Figura {
  i: number;
  x: number;
  y: number;
  prof: number;
  lado: "casa" | "fora";
  goleiro: boolean;
  comBola: boolean;
}

/** Jogador de botão: o disco com a borda, a cor do time no tampo e o número no meio. */
function desenharBotao(
  ctx: CanvasRenderingContext2D,
  proj: Proj,
  f: Figura,
  cor: CorTime,
  numero: number,
  t: number,
) {
  const r = 1.05 * t;
  const altura = 0.42 * t;
  ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
  if (elipse(ctx, proj, f.x + 0.35 * t, f.y - 0.25 * t, r * 1.05)) ctx.fill();
  // Lateral do disco: a base escurecida.
  ctx.fillStyle = escurecer(cor.fundo, 0.45);
  if (elipse(ctx, proj, f.x, f.y, r, 0)) ctx.fill();
  ctx.fillStyle = escurecer(cor.fundo, 0.25);
  if (elipse(ctx, proj, f.x, f.y, r, altura * 0.5)) ctx.fill();
  // Tampo.
  ctx.fillStyle = f.goleiro ? "#e8e1cf" : cor.fundo;
  if (elipse(ctx, proj, f.x, f.y, r, altura)) ctx.fill();
  ctx.strokeStyle = f.comBola ? "#f4c430" : "rgba(255,255,255,0.55)";
  ctx.lineWidth = f.comBola ? 2.5 : 1;
  ctx.stroke();
  // Miolo com o número.
  ctx.fillStyle = f.goleiro ? cor.fundo : cor.texto === "#111111" ? "#ffffff" : "#f6f3ea";
  if (elipse(ctx, proj, f.x, f.y, r * 0.58, altura + 0.01)) ctx.fill();
  const c = proj(f.x, f.y, altura);
  const borda = proj(f.x + r * 0.5, f.y, altura);
  if (c && borda) {
    const tam = Math.abs(borda.x - c.x) * 1.15;
    if (tam > 5) {
      ctx.fillStyle = f.goleiro ? cor.texto : "#18202a";
      ctx.font = `800 ${tam}px "Oswald", "Bebas Neue", system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.save();
      ctx.translate(c.x, c.y);
      // O número deitado no tampo: achatado como o disco.
      const achatado = (proj(f.x, f.y + r * 0.5, altura)?.y ?? c.y) - c.y;
      ctx.scale(1, Math.min(1, Math.abs(achatado) / (tam * 0.5) || 0.6));
      ctx.fillText(String(numero), 0, 0);
      ctx.restore();
    }
  }
}

/** Miniatura: o bonequinho pintado (base, pernas, calção, camisa com o número e cabeça). */
function desenharMiniatura(
  ctx: CanvasRenderingContext2D,
  proj: Proj,
  f: Figura,
  cor: CorTime,
  numero: number,
  t: number,
) {
  const chao = proj(f.x, f.y, 0);
  if (!chao) return;
  const y = (h: number) => proj(f.x, f.y, h * t)?.y ?? chao.y;
  const lado = proj(f.x + 0.5 * t, f.y, 0);
  const ppm = lado ? Math.abs(lado.x - chao.x) * 2 : 4;
  const x = chao.x;
  // Sombra e base.
  ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
  if (elipse(ctx, proj, f.x + 0.45 * t, f.y - 0.35 * t, 0.62 * t)) ctx.fill();
  ctx.fillStyle = "#1b232c";
  if (elipse(ctx, proj, f.x, f.y, 0.55 * t, 0.1 * t)) ctx.fill();
  if (f.comBola) {
    ctx.strokeStyle = "#f4c430";
    ctx.lineWidth = 2.5;
    if (elipse(ctx, proj, f.x, f.y, 0.85 * t, 0.02)) ctx.stroke();
  }
  const camisa = f.goleiro ? "#e8e1cf" : cor.fundo;
  const calcao = f.goleiro ? "#2b3440" : (cor.calcao ?? escurecer(cor.fundo, 0.5));
  const meia = calcao;
  // Pernas.
  const perna = 0.14 * ppm;
  ctx.fillStyle = meia;
  ctx.fillRect(x - 0.17 * ppm, y(0.85), perna, y(0.12) - y(0.85));
  ctx.fillRect(x + 0.03 * ppm, y(0.85), perna, y(0.12) - y(0.85));
  // Calção.
  ctx.fillStyle = calcao;
  ctx.fillRect(x - 0.23 * ppm, y(1.06), 0.46 * ppm, y(0.82) - y(1.06));
  // Camisa com luz da esquerda.
  const topo = y(1.6);
  const base = y(1.02);
  const larg = 0.56 * ppm;
  const g = ctx.createLinearGradient(x - larg / 2, 0, x + larg / 2, 0);
  g.addColorStop(0, clarear(camisa, 0.25));
  g.addColorStop(0.55, camisa);
  g.addColorStop(1, escurecer(camisa, 0.3));
  ctx.fillStyle = g;
  arredondado(ctx, x - larg / 2, topo, larg, base - topo, 0.12 * ppm);
  ctx.fill();
  // Braços.
  ctx.fillStyle = escurecer(camisa, 0.12);
  ctx.fillRect(x - larg / 2 - 0.1 * ppm, y(1.55), 0.1 * ppm, y(1.12) - y(1.55));
  ctx.fillRect(x + larg / 2, y(1.55), 0.1 * ppm, y(1.12) - y(1.55));
  // Número na camisa.
  if (ppm > 14) {
    ctx.fillStyle = f.goleiro ? "#18202a" : cor.texto;
    ctx.font = `700 ${0.3 * ppm}px "Oswald", "Bebas Neue", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(numero), x, (topo + base) / 2);
  }
  // Cabeça.
  ctx.fillStyle = PELES[f.i % PELES.length]!;
  ctx.beginPath();
  ctx.arc(x, y(1.75), 0.13 * ppm, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2a1d14";
  ctx.beginPath();
  ctx.arc(x, y(1.79), 0.13 * ppm, Math.PI, Math.PI * 2);
  ctx.fill();
}

function arredondado(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function rgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n =
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h;
  return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) || 0) as [number, number, number];
}
const escurecer = (hex: string, q: number) => {
  const [r, g, b] = rgb(hex);
  return `rgb(${r * (1 - q)}, ${g * (1 - q)}, ${b * (1 - q)})`;
};
const clarear = (hex: string, q: number) => {
  const [r, g, b] = rgb(hex);
  return `rgb(${r + (255 - r) * q}, ${g + (255 - g) * q}, ${b + (255 - b) * q})`;
};

function desenharBola(
  ctx: CanvasRenderingContext2D,
  proj: Proj,
  x: number,
  y: number,
  h: number,
  t: number,
) {
  const r = 0.22 * Math.max(1.3, t);
  // Sombra no chão: menor e mais clara quanto mais alta a bola.
  const sombra = Math.max(0.35, 1 - h / 12);
  ctx.fillStyle = `rgba(0, 0, 0, ${0.4 * sombra})`;
  if (elipse(ctx, proj, x + h * 0.25, y - h * 0.18, r * (1.1 + h * 0.04), 0, 14)) ctx.fill();
  const c = proj(x, y, h + r);
  const borda = proj(x + r, y, h + r);
  if (!c || !borda) return;
  const raio = Math.max(3.2, Math.abs(borda.x - c.x));
  const g = ctx.createRadialGradient(
    c.x - raio * 0.35,
    c.y - raio * 0.35,
    raio * 0.1,
    c.x,
    c.y,
    raio,
  );
  g.addColorStop(0, "#ffffff");
  g.addColorStop(1, "#c9cfd6");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(c.x, c.y, raio, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1c232b";
  ctx.beginPath();
  ctx.arc(c.x + raio * 0.15, c.y + raio * 0.1, raio * 0.32, 0, Math.PI * 2);
  ctx.fill();
}

/** Uma tela inteira: fundo, torcida, campo, gols, jogadores e bola, e a luz por cima. */
function desenhar(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  props: Props,
  estado: EstadoDaCamera,
) {
  const {
    anterior,
    atual,
    fracao,
    altura,
    cores,
    numeros = [],
    estilo,
    camera,
    escala = 1,
  } = props;
  const cam = cameraDoModo(camera, estado);
  const proj = projetor(cam, w, h);
  pxPorMetro = cam.foco * escalaDaTela(w, h);
  const ceu = ctx.createLinearGradient(0, 0, 0, h);
  ceu.addColorStop(0, "#0b1118");
  ceu.addColorStop(1, "#16212c");
  ctx.fillStyle = ceu;
  ctx.fillRect(0, 0, w, h);
  desenharTorcida(ctx, proj, cores.casa.fundo, cores.fora.fundo);
  desenharCampo(ctx, proj);

  // Jogadores, gols e bola, do mais longe para o mais perto.
  const t = Math.min(2.4, 1 / escala);
  const porTime = atual.posicoes.length / 4;
  const figuras: Figura[] = [];
  const mistura = (i: number) => {
    const a = anterior.posicoes[i] ?? NaN;
    const b = atual.posicoes[i] ?? NaN;
    return Number.isNaN(a) ? b : a + (b - a) * fracao;
  };
  for (let i = 0; i < porTime * 2; i++) {
    const x = mistura(i * 2);
    const y = mistura(i * 2 + 1);
    if (Number.isNaN(x) || Number.isNaN(y)) continue;
    const p = proj(x, y, 0);
    if (!p) continue;
    figuras.push({
      i,
      x,
      y,
      prof: p.prof,
      lado: i < porTime ? "casa" : "fora",
      goleiro: i === 0 || i === porTime,
      comBola: atual.dono === i,
    });
  }
  const [ax, ay] = anterior.bola;
  const [bx, by] = atual.bola;
  const bolaX = ax + (bx - ax) * fracao;
  const bolaY = ay + (by - ay) * fracao;
  const itens: { prof: number; desenha: () => void }[] = figuras.map((f) => ({
    prof: f.prof,
    desenha: () => {
      const cor = cores[f.lado];
      const n = numeros[f.i] ?? (f.i % porTime) + 1;
      if (estilo === "botao") desenharBotao(ctx, proj, f, cor, n, t);
      else desenharMiniatura(ctx, proj, f, cor, n, t);
    },
  }));
  for (const lado of [0, 1] as const) {
    const p = proj(lado ? COMPRIMENTO : 0, MEIO_Y, 1);
    if (p)
      itens.push({
        prof: p.prof + (camera === "gol" ? 0 : 0.5),
        desenha: () => desenharGol(ctx, proj, lado, t),
      });
  }
  const pb = Number.isNaN(bolaX) ? null : proj(bolaX, bolaY, 0);
  if (pb)
    itens.push({
      prof: pb.prof - 0.3,
      desenha: () => desenharBola(ctx, proj, bolaX, bolaY, altura, t),
    });
  itens.sort((a, b) => b.prof - a.prof);
  for (const it of itens) it.desenha();

  // Luz dos refletores: claro no meio, escurece nas bordas.
  const luz = ctx.createRadialGradient(
    w / 2,
    h * 0.45,
    h * 0.2,
    w / 2,
    h * 0.5,
    Math.max(w, h) * 0.75,
  );
  luz.addColorStop(0, "rgba(255, 250, 230, 0.06)");
  luz.addColorStop(1, "rgba(0, 0, 0, 0.45)");
  ctx.fillStyle = luz;
  ctx.fillRect(0, 0, w, h);
}

export function Campo25D(props: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const estado = useRef<EstadoDaCamera>(estadoInicial());
  const ultimo = useRef<number | null>(null);
  const tamanho = useRef({ w: 0, h: 0, dpr: 1 });

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const medir = () => {
      const r = el.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      tamanho.current = { w: r.width, h: r.height, dpr };
      el.width = Math.max(1, Math.round(r.width * dpr));
      el.height = Math.max(1, Math.round(r.height * dpr));
    };
    medir();
    const obs = new ResizeObserver(medir);
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Desenha a cada renderização (o ao vivo renderiza a cada quadro da animação).
  useLayoutEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const agora = performance.now();
    const dt = ultimo.current === null ? 1000 : Math.min(100, agora - ultimo.current);
    ultimo.current = agora;
    const { anterior, atual, fracao } = props;
    const bola: [number, number] = [
      anterior.bola[0] + (atual.bola[0] - anterior.bola[0]) * fracao,
      anterior.bola[1] + (atual.bola[1] - anterior.bola[1]) * fracao,
    ];
    estado.current = seguir(estado.current, bola, props.perigo, dt);
    const { w, h, dpr } = tamanho.current;
    if (!w || !h) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    desenhar(ctx, w, h, props, estado.current);
  });

  return <canvas ref={canvas} className="block h-full w-full rounded-md" />;
}
