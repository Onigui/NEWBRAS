/**
 * Como cada jogador é na partida em 3D: o que a ficha dele manda e, no que ela não diz, uma sugestão que
 * sai do próprio jogador (sempre igual para o mesmo id).
 */
import { alturaDoJogador, TATUAGENS, type Aparencia as DaFicha, type Corte } from "@newbras/data";
import type { JogadorPartida } from "@newbras/engine";
import type { Aparencia, Uniforme } from "./jogador3d";

/** Um número de 0 a 1 que depende só do id e do assunto. */
function sorte(id: string, assunto: number): number {
  let h = 2166136261 ^ (assunto * 16777619);
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  h ^= h >>> 15;
  h = Math.imul(h, 0x2c1b3c6d);
  h ^= h >>> 12;
  return (h >>> 0) / 4294967296;
}
function escolhe<T>(lista: readonly (readonly [T, number])[], r: number): T {
  const total = lista.reduce((s, [, p]) => s + p, 0);
  let k = r * total;
  for (const [v, p] of lista) {
    k -= p;
    if (k <= 0) return v;
  }
  return lista[0]![0];
}

/** Os tons de pele do jogo, do mais claro ao mais escuro. */
export const PELES = [
  "#ebc3a4",
  "#dfb08c",
  "#cf9a72",
  "#b98258",
  "#9c6843",
  "#7f5237",
  "#64412f",
  "#4e342a",
];
/** Os cortes que o jogo sugere, e o peso de cada um. */
const SUGERIDOS: readonly (readonly [Corte, number])[] = [
  ["curto", 20],
  ["maquina", 18],
  ["degrade", 17],
  ["topete", 10],
  ["cacheado", 8],
  ["careca", 6],
  ["para-tras", 5],
  ["black", 4],
  ["trancas", 4],
  ["ondulado", 4],
  ["comprido", 3],
  ["coque", 3],
  ["dreads", 3],
  ["moicano", 2],
  ["rabo", 1],
];
/** Trança e dread aparecem em quem tem o cabelo crespo; o resto serve a todos. */
const CRESPOS = new Set<Corte>(["trancas", "dreads", "black"]);
const CHUTEIRAS: readonly (readonly [string, number])[] = [
  ["#2b2b30", 34],
  ["#f2f2f2", 22],
  ["#f3d23b", 12],
  ["#ec5a96", 10],
  ["#58c7e8", 10],
  ["#e8622c", 8],
  ["#7ad151", 4],
];

/** A altura em metros: a mesma que a ficha do jogador mostra. */
export function alturaDe(j: JogadorPartida | undefined, id: string): number {
  return j ? alturaDoJogador(j).cm / 100 : 1.7 + sorte(id, 1) * 0.18;
}

/** Poucos têm tatuagem, e quase sempre num braço só. */
function tatuagemSugerida(r: number): Partial<Aparencia> {
  const desenhos = TATUAGENS.filter((d) => d !== "sem");
  const qual = desenhos[Math.floor(r * 97) % desenhos.length]!;
  if (r < 0.35) return { tatuagemAntebracoE: qual };
  if (r < 0.7) return { tatuagemAntebracoD: qual };
  if (r < 0.88) return { tatuagemBracoD: qual, tatuagemAntebracoD: "fechada" };
  return { tatuagemAntebracoE: qual, tatuagemAntebracoD: qual };
}

/** O que o jogo sugere para ele, sem olhar a ficha de aparência. */
export function aparenciaSugerida(
  j: Pick<JogadorPartida, "atributos"> | undefined,
  id: string,
): Aparencia {
  const tom = Math.floor(sorte(id, 2) * PELES.length);
  const clara = tom < 3;
  const corte = escolhe(
    clara ? SUGERIDOS.filter(([c]) => !CRESPOS.has(c)) : SUGERIDOS,
    sorte(id, 3),
  );
  const cabelo = clara
    ? escolhe(
        [
          ["#2a201b", 40],
          ["#4a3222", 30],
          ["#7a5230", 14],
          ["#c79d55", 12],
          ["#a4502a", 4],
        ],
        sorte(id, 4),
      )
    : escolhe(
        [
          ["#1c1614", 78],
          ["#2f221b", 16],
          ["#e2cc7e", 6],
        ],
        sorte(id, 4),
      );
  const pelos = sorte(id, 5);
  const forte = ((j?.atributos.forcaFisica ?? 60) - 60) / 100;
  const largura = 1 + forte * 0.22 + (sorte(id, 6) - 0.5) * 0.09;
  return {
    pele: PELES[tom]!,
    cabelo,
    corte,
    chuteira: escolhe(CHUTEIRAS, sorte(id, 7)),
    peso: Math.min(1.16, Math.max(0.89, largura)),
    ombros: Math.round(100 + Math.max(0, forte) * 12),
    ...(pelos < 0.17
      ? { barba: "cheia" as const }
      : pelos < 0.4
        ? { barba: "curta" as const }
        : {}),
    ...((corte === "comprido" || corte === "ondulado") && sorte(id, 8) < 0.5
      ? { faixa: "#f1efe8" }
      : {}),
    ...(sorte(id, 9) < 0.2 ? tatuagemSugerida(sorte(id, 10)) : {}),
    ...(sorte(id, 11) < 0.08
      ? { munhequeira: sorte(id, 13) < 0.5 ? ("esquerdo" as const) : ("direito" as const) }
      : {}),
    ...(sorte(id, 12) < 0.07 ? { manga: "termica" as const } : {}),
  };
}

/** A ficha por cima da sugestão. */
export function vestir(sugerida: Aparencia, ficha: DaFicha | undefined): Aparencia {
  if (!ficha) return sugerida;
  const { porte, comemoracao, ...resto } = ficha;
  void comemoracao;
  const r: Aparencia = { ...sugerida };
  for (const [k, v] of Object.entries(resto)) if (v !== undefined) Object.assign(r, { [k]: v });
  if (porte !== undefined) r.peso = porte / 100;
  return r;
}

export const aparenciaDe = (j: JogadorPartida | undefined, id: string): Aparencia =>
  vestir(aparenciaSugerida(j, id), j?.aparencia);

const CORES_DO_TRIO = ["#17191d", "#f2d21b", "#d6336c", "#35b7c9"];
const canais = (cor: string) => [1, 3, 5].map((k) => parseInt(cor.slice(k, k + 2), 16));
const longe = (a: string, b: string) => Math.hypot(...canais(a).map((v, k) => v - canais(b)[k]!));

/** A roupa do trio de arbitragem: a camisa mais longe das dos dois times e dos goleiros. */
export function uniformeDoTrio(times: readonly Uniforme[]): Uniforme {
  // Na camisa com desenho, o detalhe também confunde.
  const usadas = times.flatMap((u) => (u.estilo === "lisa" ? [u.camisa] : [u.camisa, u.detalhe]));
  const folga = (cor: string) => Math.min(...usadas.map((u) => longe(cor, u)));
  const camisa = CORES_DO_TRIO.reduce((a, b) => (folga(b) > folga(a) ? b : a));
  return {
    camisa,
    detalhe: "#17191d",
    calcao: "#17191d",
    meias: "#17191d",
    numero: camisa,
    estilo: "lisa",
  };
}
