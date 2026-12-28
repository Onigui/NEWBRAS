/**
 * Os papéis sem a bola: a cada instante o time combina quem dá o passe curto, quem fica atrás para
 * a bola voltar, quem abre o campo, quem aparece entre as linhas, quem corre nas costas da zaga e
 * quem entra na área. Sem isso cada um escolhia sozinho e todos escolhiam a mesma coisa.
 *
 * O papel vai para quem está mais perto dele e para quem gosta dele (a função e a personalidade).
 * Quadro do time: atacando para x positivo, meio do campo na origem.
 */
import type { Jogador3 } from "./jogo3d";
import { dist, limita, type V2 } from "./vetor";

export type Papel = "perto" | "atras" | "corredor" | "largo" | "entre" | "area";

export interface Lance {
  papel: Papel;
  /** O ponto ideal do papel; ele procura em volta dele onde a bola chega. */
  p: V2;
}

interface Colega {
  j: Jogador3;
  x: number;
  y: number;
}

interface Vaga {
  papel: Papel;
  p: V2;
  /** Quem serve para o papel (Infinity: não serve). Menor é melhor; em metros. */
  gosto: (c: Colega, base: V2) => number;
}

const longe = Infinity;

export function distribuirPapeis(
  colegas: readonly Colega[],
  base: ReadonlyMap<number, V2>,
  b: V2,
  /** Até onde dá para ir sem ficar impedido. */
  linha: number,
  antes: ReadonlyMap<number, Lance>,
): Map<number, Lance> {
  const lado = Math.sign(b.y) || 1;
  const aberta = Math.abs(b.y) > 17;
  const teto = linha - 0.6;
  const de = (c: Colega) => c.j.vaga.posicao;
  const vagas: Vaga[] = [];
  const pedir = (papel: Papel, x: number, y: number, gosto: Vaga["gosto"]) =>
    vagas.push({ papel, p: { x: Math.min(x, teto), y: limita(y, -31, 31) }, gosto });

  // A caminho da área deles: gente chegando nela, cada um numa zona. Eles saem antes, para estar lá
  // quando a bola chegar, e não depois.
  const area = (c: Colega) =>
    de(c) === "Z"
      ? longe
      : (de(c) === "A" ? -8 : c.j.comp.chegada ? -5 : de(c) === "L" ? 9 : 2) -
        4 * (c.j.comp.alvoArea - 1);
  if (b.x > 8 && Math.abs(b.y) > 11) {
    pedir("area", 45, lado * 3.5, area);
    pedir("area", 44, -lado * 6, area);
    // Quem vem de trás, para o passe rasteiro na marca do pênalti e para a sobra.
    if (b.x > 18) pedir("area", 38, -lado * 1, area);
    if (b.x > 24) pedir("area", 33, lado * 5, (c) => area(c) + (de(c) === "A" ? 9 : 0));
  } else if (b.x > 8) {
    // Com a bola no meio, um de cada lado dela, na linha da zaga, para o passe no vão.
    pedir("area", 44, b.y * 0.4 + 8, area);
    pedir("area", 44, b.y * 0.4 - 8, area);
  }
  // Atrás da bola, para ela voltar com segurança e girar.
  if (b.x > -36)
    pedir("atras", b.x - 10, b.y * 0.7, (c, q) =>
      de(c) === "A" ? longe : (q.x > b.x ? 6 : 0) + (de(c) === "M" ? -2 : 0),
    );
  // Na frente, por dentro: é o passe que faz o time andar.
  pedir("perto", b.x + 9, b.y - lado * (aberta ? 9 : 5), (c) =>
    de(c) === "Z" ? longe : de(c) === "L" ? 5 : c.j.comp.linha ? 4 : -3 * c.j.comp.recua * 0.2,
  );
  // Ao lado: por dentro, com a bola aberta; do lado mais vazio, com ela no meio.
  pedir("perto", b.x + 1, b.y - lado * (aberta ? 12 : -11), (c) =>
    de(c) === "Z" ? (b.x < -8 ? 3 : longe) : c.j.comp.linha ? 8 : 0,
  );
  // O terceiro apoio, do outro lado e um pouco atrás: com três, quem aperta não tapa todos.
  pedir("perto", b.x - 5, b.y + lado * (aberta ? -8 : -12), (c, q) =>
    de(c) === "A" ? longe : de(c) === "Z" && q.x < b.x - 24 ? longe : c.j.comp.linha ? 8 : 1,
  );
  // O corredor do lado da bola: a ultrapassagem ou o ponta aberto na frente dela.
  if (aberta)
    pedir("corredor", b.x + 12, lado * 29, (c) =>
      de(c) === "Z" || Math.sign(c.y) !== lado ? longe : de(c) === "L" ? 0 : 1,
    );
  // A largura: alguém bem aberto de cada lado em que a bola não está.
  for (const l of aberta ? [-lado] : [1, -1])
    pedir("largo", limita(b.x + 7, -26, 40), l * 27, (c, q) =>
      de(c) === "Z" || Math.sign(q.y) !== l || Math.abs(q.y) < 9
        ? longe
        : -0.4 * Math.abs(q.y) - c.j.comp.largura * 0.5,
    );
  // Entre a zaga e o meio deles, de lado para o jogo.
  if (linha - b.x > 20)
    pedir("entre", linha - 9, limita(-b.y * 0.2, -8, 8), (c) =>
      de(c) === "Z" || de(c) === "L" ? longe : c.j.comp.linha ? 5 : -2 - c.j.comp.avanco * 0.5,
    );

  const papeis = new Map<number, Lance>();
  // Nem todo mundo vai: três ficam sempre atrás da linha da bola para segurar a sobra.
  const sobra = [...colegas]
    .sort((x, y) => base.get(x.j.i)!.x - base.get(y.j.i)!.x)
    .slice(0, 3)
    .map((c) => c.j.i);
  for (const { papel, p, gosto } of vagas) {
    let quem: Colega | null = null;
    let menor = 26;
    for (const c of colegas) {
      if (papeis.has(c.j.i)) continue;
      const q = base.get(c.j.i)!;
      if (sobra.includes(c.j.i) && papel !== "atras" && p.x > b.x + 2 && b.x > -15) continue;
      const x =
        dist(c, p) * 0.7 +
        dist(q, p) * 0.3 +
        gosto(c, q) -
        // O inquieto pede a bola e ataca o espaço; o disciplinado segura e dá a volta.
        6 * (papel === "atras" ? c.j.p.disciplina - 0.5 : c.j.p.inquieto - 0.5) -
        // Quem já está no papel continua: trocar toda hora é ninguém chegar.
        (antes.get(c.j.i)?.papel === papel ? 5 : 0) -
        4 * c.j.destaque * (papel === "perto" || papel === "entre" ? 1 : 0);
      if (x < menor) {
        menor = x;
        quem = c;
      }
    }
    if (quem) papeis.set(quem.j.i, { papel, p });
  }
  return papeis;
}
