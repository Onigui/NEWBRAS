/**
 * Prévia da tática (17c): onde o time fica com a bola e sem ela, com a bola no meio-campo, para o
 * mini-campo da tela de tática. É uma conta simples com os mesmos números que o motor usa
 * (avanço, linha, largura, fechar o meio, forma sem a bola), não uma simulação.
 */
import { MEIO_X, MEIO_Y, limitar } from "./campo";
import { FORMACOES, type Formacao, type Vaga } from "./formacoes";
import { perfilDaTatica, type Tatica } from "./tatica";

export interface PreviaDaTatica {
  /** Posição de cada vaga (x de 0 a 105 no quadro de ataque, y de 0 a 68). */
  pontos: { x: number; y: number; posicao: Vaga["posicao"] }[];
  /** Altura da linha de zagueiros e laterais. */
  linha: number;
  /** Onde o time começa a pressionar (sem a bola). */
  pressao: number;
}

/** Casa as vagas de uma formação com as de outra, pela distância (goleiro com goleiro). */
export function casarVagas(de: readonly Vaga[], para: readonly Vaga[]): Vaga[] {
  const casadas: Vaga[] = new Array(de.length);
  const pares: { a: number; b: number; d: number }[] = [];
  de.forEach((va, a) =>
    para.forEach((vb, b) =>
      pares.push({
        a,
        b,
        d:
          va.posicao === "G" || vb.posicao === "G"
            ? va.posicao === vb.posicao
              ? -1
              : 9999
            : Math.hypot(va.x - vb.x, (va.y - vb.y) * 1.3),
      }),
    ),
  );
  pares.sort((p, q) => p.d - q.d);
  const usadosA = new Set<number>();
  const usadosB = new Set<number>();
  for (const p of pares) {
    if (usadosA.has(p.a) || usadosB.has(p.b)) continue;
    casadas[p.a] = para[p.b] as Vaga;
    usadosA.add(p.a);
    usadosB.add(p.b);
  }
  return casadas;
}

export function previaDaTatica(
  vagas: readonly Vaga[],
  tatica: Tatica,
  fase: "com" | "sem",
): PreviaDaTatica {
  const perfil = perfilDaTatica(tatica);
  const atacando = fase === "com";
  const destino = tatica.formacaoSemBola
    ? FORMACOES[tatica.formacaoSemBola as Formacao]
    : undefined;
  const base =
    !atacando && destino && destino.length === vagas.length ? casarVagas(vagas, destino) : vagas;
  const pontos = base.map((vaga) => {
    if (vaga.posicao === "G") return { x: vaga.x, y: vaga.y, posicao: vaga.posicao };
    let x = vaga.x + (atacando ? perfil.avancoAtacando : perfil.avancoDefendendo);
    let y = vaga.y;
    if (vaga.posicao === "Z" || vaga.posicao === "L") x += perfil.linha;
    else if (vaga.posicao === "M") x += perfil.linha * 0.6;
    if (atacando && Math.abs(vaga.y - MEIO_Y) > 8) y += Math.sign(vaga.y - MEIO_Y) * perfil.largura;
    if (!atacando) y += (MEIO_Y - y) * (perfil.fecharMeio - 0.12);
    if (atacando && vaga.posicao === "L") {
      if (perfil.especial.has("laterais-por-dentro")) {
        y += (MEIO_Y - y) * 0.45;
        x -= 2;
      } else if (perfil.especial.has("ultrapassagem")) x += 6;
    }
    if (!atacando && perfil.especial.has("tres-na-frente") && vaga.posicao === "A")
      x = Math.max(x, 62);
    return { x: limitar(x, 3, 101), y: limitar(y, 2, 66), posicao: vaga.posicao };
  });
  const defensores = pontos.filter((p) => p.posicao === "Z" || p.posicao === "L");
  const linha = defensores.length
    ? defensores.reduce((s, p) => s + p.x, 0) / defensores.length
    : MEIO_X / 2;
  const bloco = tatica.instrucoes.bloco;
  return { pontos, linha, pressao: bloco === 1 ? 72 : bloco === -1 ? 38 : 55 };
}
