/**
 * Sprites das miniaturas da partida em 2.5D: um jogador genérico, sem rosto, desenhado no Gemini
 * pelo dono e convertido em ferramentas/sprites/gemini.py. Cada folha tem a base
 * (sombreada, com o uniforme branco) e a máscara (vermelho = camisa, verde = calção, azul =
 * meias). Para cada time, a folha é pintada uma vez com as cores do uniforme.
 *
 * Direções: 0 = de frente para a câmera, 2 = olhando para a direita da tela, 4 = de costas,
 * 6 = para a esquerda. A folha só tem de 0 a 4; as outras são o espelho (e, no espelho, o
 * mergulho para a esquerda vira o mergulho para a direita). Ações com a mão ou o pé direito
 * (aperto de mão, chute, passe, reposição do goleiro) podem ter a versão "Esq", desenhada virada
 * para a esquerda (linhas 7, 6 e 5), para o espelho não trocar a mão ou o pé.
 */
import type { ModoDaCamera } from "./camera25d";

export interface AnimDaFolha {
  inicio: number;
  quadros: number;
  duracao: number;
  /** Deslocamento do quadril em cada quadro, em metros: x = para a esquerda do jogador, y = para trás. */
  deslocamento: [number, number][];
}

interface FolhaDoIndice {
  /** Nome dos arquivos (sem "-base.webp"), de cada câmera. */
  arquivo?: string;
  colunas: number;
  ancora: number;
  anims: Record<string, AnimDaFolha>;
}

interface Indice {
  celula: number;
  escala: number;
  direcoes: number;
  folhas: Record<string, FolhaDoIndice>;
}

export type TipoDeFolha = "linha" | "goleiro";

export interface Uniforme {
  camisa: string;
  calcao: string;
  meia: string;
}

/** Uma folha pronta para desenhar: a imagem já pintada e o índice. */
export interface FolhaPintada {
  imagem: HTMLCanvasElement;
  /** A mesma folha reduzida pela metade e por um quarto (para reduzir sem serrilhar). */
  niveis: HTMLCanvasElement[];
  celula: number;
  /** Pixels por metro na folha. */
  pxPorMetro: number;
  colunas: number;
  ancora: number;
  anims: Record<string, AnimDaFolha>;
}

const BASE = `${import.meta.env.BASE_URL}sprites/`;
let indice: Promise<Indice> | null = null;
const imagens = new Map<string, Promise<HTMLImageElement>>();
const pintadas = new Map<string, FolhaPintada | "carregando">();

function carregarImagem(nome: string): Promise<HTMLImageElement> {
  let p = imagens.get(nome);
  if (!p) {
    p = new Promise((ok, erro) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = erro;
      img.src = BASE + nome;
    });
    imagens.set(nome, p);
  }
  return p;
}

const rgb = (hex: string): [number, number, number] => {
  const h = hex.replace("#", "");
  const n = h.length === 3 ? [...h].map((c) => c + c).join("") : h;
  return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) || 0) as [number, number, number];
};

/** Pinta a base com as cores do uniforme, pela máscara (multiplica a luz da base pela cor). */
function pintar(base: HTMLImageElement, mascara: HTMLImageElement, u: Uniforme): HTMLCanvasElement {
  const w = base.width;
  const h = base.height;
  const tela = document.createElement("canvas");
  tela.width = w;
  tela.height = h;
  const ctx = tela.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(mascara, 0, 0);
  const m = ctx.getImageData(0, 0, w, h).data;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(base, 0, 0);
  const img = ctx.getImageData(0, 0, w, h);
  const b = img.data;
  const [cr, cg, cb] = rgb(u.camisa);
  const [kr, kg, kb] = rgb(u.calcao);
  const [mr, mg, mb] = rgb(u.meia);
  for (let i = 0; i < b.length; i += 4) {
    if (b[i + 3] === 0) continue;
    const r = m[i]! / 255;
    const g = m[i + 1]! / 255;
    const a = m[i + 2]! / 255;
    const resto = Math.max(0, 1 - r - g - a);
    if (resto >= 0.999) continue;
    // A base do uniforme é branca (0,86): dividir por ela devolve a luz, e a cor multiplica.
    const luz = 1 / 0.86 / 255;
    b[i] = b[i]! * (resto + luz * (r * cr + g * kr + a * mr));
    b[i + 1] = b[i + 1]! * (resto + luz * (r * cg + g * kg + a * mg));
    b[i + 2] = b[i + 2]! * (resto + luz * (r * cb + g * kb + a * mb));
  }
  ctx.putImageData(img, 0, 0);
  return tela;
}

/** Metade do tamanho, com a redução de qualidade do navegador. */
function reduzir(img: HTMLCanvasElement): HTMLCanvasElement {
  const t = document.createElement("canvas");
  t.width = Math.ceil(img.width / 2);
  t.height = Math.ceil(img.height / 2);
  const ctx = t.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, t.width, t.height);
  return t;
}

/**
 * A folha pintada com o uniforme, se já estiver pronta (senão começa a carregar e devolve null;
 * a tela desenha as miniaturas simples até lá).
 */
export function folhaPintada(
  camera: ModoDaCamera,
  tipo: TipoDeFolha,
  u: Uniforme,
): FolhaPintada | null {
  const chave = `${camera}-${tipo}-${u.camisa}-${u.calcao}-${u.meia}`;
  const pronta = pintadas.get(chave);
  if (pronta === "carregando") return null;
  if (pronta) return pronta;
  pintadas.set(chave, "carregando");
  indice ??= fetch(`${BASE}gemini.json`).then((r) => r.json() as Promise<Indice>);
  void indice
    .then((ind) => {
      const f = ind.folhas[`${camera}-${tipo}`]!;
      const nome = f.arquivo ?? `gemini-${camera}`;
      return Promise.all([
        ind,
        f,
        carregarImagem(`${nome}-base.webp`),
        carregarImagem(`${nome}-mascara.webp`),
      ]);
    })
    .then(([ind, f, base, mascara]) => {
      const imagem = pintar(base, mascara, u);
      pintadas.set(chave, {
        imagem,
        niveis: [imagem, reduzir(imagem), reduzir(reduzir(imagem))],
        celula: ind.celula,
        pxPorMetro: ind.celula / ind.escala,
        colunas: f.colunas,
        ancora: f.ancora,
        anims: f.anims,
      });
    })
    .catch(() => pintadas.delete(chave));
  return null;
}

/** A ação mais parecida, quando a folha não tem uma (as folhas do Gemini têm só as principais). */
const RESERVA: Record<string, string> = {
  // Folhas novas (34 a 39), enquanto não chegam.
  ombro: "dividida",
  tropeco: "queda",
  cabeceioDisputa: "cabeceio",
  recuar: "andar",
  passoDir: "andar",
  passoEsq: "andar",
  gParado: "parado",
  dominio: "parado",
  queda: "carrinho",
  caido: "carrinho",
  levantar: "parado",
  lateral: "passe",
  gAgarra: "gParado",
  gAgarraAlto: "cabeceio",
  gSaida: "gMergulhoEsq",
  gChutao: "chute",
  gArremesso: "passe",
  gPerde: "gMergulhoEsq",
  gRasteira: "gMergulhoEsq",
  gEspalma: "gAgarraAlto",
  gLateral: "gParado",
  drible: "correr",
  dividida: "carrinho",
  comemorar: "correr",
  lamentar: "parado",
  andar: "correr",
  aplaudir: "parado",
  apertoDeMao: "parado",
  fila: "parado",
};

/** A direção da folha (0 a 7) para um jogador olhando no ângulo `angulo` da tela (0 = direita, em radianos, anti-horário). */
export function direcaoNaTela(angulo: number): number {
  const passo = Math.round(angulo / (Math.PI / 4));
  return (((2 + passo) % 8) + 8) % 8;
}

/** Ações com a mão ou o pé direito que têm a versão desenhada virada para a esquerda ("Esq"). */
export const COM_LADO = new Set(["apertoDeMao", "chute", "passe", "gChutao", "gArremesso"]);

/** O retângulo do quadro na folha e se desenha espelhado. */
export function quadroDaFolha(
  f: FolhaPintada,
  anim: string,
  direcao: number,
  quadro: number,
): { sx: number; sy: number; espelhar: boolean; anim: AnimDaFolha } | null {
  // Virado para a esquerda, com a versão desenhada desse lado: sem espelho (linha 0 = direção 7).
  const doLado = direcao > 4 && COM_LADO.has(anim) ? f.anims[`${anim}Esq`] : undefined;
  if (doLado) {
    const q = Math.max(0, Math.min(doLado.quadros - 1, quadro));
    const k = doLado.inicio + (7 - direcao) * doLado.quadros + q;
    return {
      sx: (k % f.colunas) * f.celula,
      sy: Math.floor(k / f.colunas) * f.celula,
      espelhar: false,
      anim: doLado,
    };
  }
  let espelhar = direcao > 4;
  const d = espelhar ? 8 - direcao : direcao;
  // No espelho, o lado do mergulho troca.
  let nome = espelhar
    ? anim === "gMergulhoEsq"
      ? "gMergulhoDir"
      : anim === "gMergulhoDir"
        ? "gMergulhoEsq"
        : anim
    : anim;
  if (!f.anims[nome] && /^gMergulho/.test(nome)) {
    // Só um lado na folha: o outro é o espelho (exato de frente e de costas; de lado, aproximado).
    nome = nome === "gMergulhoDir" ? "gMergulhoEsq" : "gMergulhoDir";
    if (d === 0 || d === 4) espelhar = !espelhar;
  }
  let a = f.anims[nome];
  // Ação que a folha não tem: a mais parecida.
  for (let i = 0; !a && i < 3; i++) {
    nome = RESERVA[nome] ?? "parado";
    a = f.anims[nome];
  }
  if (!a) return null;
  const q = Math.max(0, Math.min(a.quadros - 1, quadro));
  const k = a.inicio + d * a.quadros + q;
  return {
    sx: (k % f.colunas) * f.celula,
    sy: Math.floor(k / f.colunas) * f.celula,
    espelhar,
    anim: a,
  };
}
