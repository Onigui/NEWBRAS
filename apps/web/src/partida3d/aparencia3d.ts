/**
 * Como cada jogador é na partida em 3D. Enquanto o editor de aparência não chega, sai do próprio
 * jogador (sempre igual para o mesmo id): pele, cabelo, barba, corpo, altura e chuteira.
 */
import type { JogadorPartida } from "@newbras/engine";
import type { Aparencia, Corte, Uniforme } from "./jogador3d";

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

const PELES = [
  "#ebc3a4",
  "#dfb08c",
  "#cf9a72",
  "#b98258",
  "#9c6843",
  "#7f5237",
  "#64412f",
  "#4e342a",
];
const CORTES: readonly (readonly [Corte, number])[] = [
  ["curto", 26],
  ["maquina", 24],
  ["topete", 15],
  ["cacheado", 11],
  ["careca", 7],
  ["black", 5],
  ["moicano", 4],
  ["comprido", 4],
  ["coque", 4],
];
const CHUTEIRAS: readonly (readonly [string, number])[] = [
  ["#2b2b30", 34],
  ["#f2f2f2", 22],
  ["#f3d23b", 12],
  ["#ec5a96", 10],
  ["#58c7e8", 10],
  ["#e8622c", 8],
  ["#7ad151", 4],
];

export function alturaDe(j: JogadorPartida | undefined, id: string): number {
  // O zagueiro e o goleiro costumam ser mais altos; quem salta e ganha no corpo, também.
  const base = j?.posicao === "G" ? 1.89 : j?.posicao === "Z" ? 1.86 : 1.78;
  const fisico = ((j?.atributos.forcaFisica ?? 60) - 60) / 1400;
  return Math.min(2.02, Math.max(1.64, base + fisico + (sorte(id, 1) - 0.5) * 0.16));
}

export function aparenciaDe(j: JogadorPartida | undefined, id: string): Aparencia {
  const tom = Math.floor(sorte(id, 2) * PELES.length);
  const clara = tom < 3;
  const corte = escolhe(CORTES, sorte(id, 3));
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
    ombros: 1 + Math.max(0, forte) * 0.12,
    ...(pelos < 0.17
      ? { barba: "cheia" as const }
      : pelos < 0.4
        ? { barba: "curta" as const }
        : {}),
    ...(corte === "comprido" && sorte(id, 8) < 0.6 ? { faixa: true } : {}),
  };
}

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
