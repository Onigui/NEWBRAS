/**
 * Qual especialidade pesou em cada lance: é o que a tela mostra em cima da cabeça de quem a usou. Aqui nada
 * muda no jogo; o efeito de cada uma está na conta do lance (`nivel` e `comEsp`) ou na nota dele.
 */
import type { Especialidade } from "@newbras/data";
import { nivel } from "./atributos3d";
import type { Jogador3, Jogo3D, TipoDoToque } from "./jogo3d";
import { dist } from "./vetor";

export interface Habilidade {
  qual: Especialidade;
  /** 1 bronze, 2 prata, 3 ouro, já sem o que o rival tirou. */
  nivel: number;
  em: number;
}

/** A mesma, no mesmo jogador, só aparece de novo depois disto (s). */
const DE_NOVO = 4;
/** As do pique são de quase toda corrida: uma vez a cada tanto basta (s). */
const DE_NOVO_NO_PIQUE = 18;
/** Uma maior não é coberta por uma menor neste tempo (s). */
const SEGURA = 0.9;

/** Anota que ele usou esta especialidade agora, se a tem e se o rival não a anula. */
export function usou(
  g: Jogo3D,
  j: Jogador3,
  quais: Especialidade | readonly Especialidade[],
  rival?: Jogador3 | null,
) {
  let melhor: Habilidade | null = null;
  for (const qual of typeof quais === "string" ? [quais] : quais) {
    const n = Math.min(3, nivel(j, qual, rival));
    if (n > (melhor?.nivel ?? 0)) melhor = { qual, nivel: n, em: g.t };
  }
  const antes = j.habilidade;
  if (!melhor) return;
  if (antes && g.t - antes.em < (antes.qual === melhor.qual ? DE_NOVO : SEGURA))
    if (antes.qual === melhor.qual || antes.nivel >= melhor.nivel) return;
  j.habilidade = melhor;
}

/** O toque que acabou de sair. `antes`: quem tinha tocado e como. */
export function noToque(
  g: Jogo3D,
  j: Jogador3,
  tipo: TipoDoToque,
  antes: { quem: Jogador3 | undefined; tipo: TipoDoToque; destino: number },
) {
  const { quem } = antes;
  const rival = quem && quem.time !== j.time ? quem : null;
  const dePasse = antes.tipo === "passe" || antes.tipo === "cruzamento";
  const chute = antes.tipo === "chute" || antes.tipo === "cabeceio";
  if (tipo === "desarme")
    usou(
      g,
      j,
      j.corpo.clipe.tipo === "carrinho"
        ? "carrinhoPreciso"
        : ["desarmador", "marcacaoImplacavel", "trombador"],
      rival,
    );
  else if (tipo === "bloqueio" && chute) usou(g, j, "bloqueio", rival);
  else if (tipo === "defesa" || tipo === "mao") {
    const p = g.arbitro.penalti;
    if (p && g.t - p.em < 1.5 && p.time !== j.time) usou(g, j, "pegadorDePenalti");
    else if (!chute) usou(g, j, "goleiroDeSaida");
    else usou(g, j, tipo === "mao" ? ["maosSeguras", "paredao"] : "paredao");
  } else if (rival && dePasse && antes.destino !== j.i)
    usou(
      g,
      j,
      /header/.test(j.corpo.clipe.nome) ? ["donoDaArea", "interceptacao"] : "interceptacao",
      rival,
    );
  else if (tipo === "afastou" && /header/.test(j.corpo.clipe.nome)) usou(g, j, "donoDaArea");
}

/** As que são do corpo: aparecem quando ele abre o pique, ou ainda corre solto no fim do jogo. */
export function noCorpo(g: Jogo3D) {
  if (g.arbitro.fase !== "jogo") return;
  for (const j of g.jogadores) {
    if (j.fora || !j.ativo || j.goleiro || !j.corpo.livre) continue;
    const c = j.corpo;
    const v = c.velocidade;
    // Arrancou: de quase parado ao pique num instante, perto da jogada.
    if (v < 2.5) j.paradoEm = g.t;
    // Só conta no lance: com a bola, ou no pé a pé com quem a tem.
    const dono = g.jogadores[g.ultimo];
    const comEla = g.ultimo === j.i && dist(c, g.bola.p) < 3.5;
    const persegue = !!dono && dono.time !== j.time && dist(dono.corpo, c) < 3.5;
    if (!comEla && !persegue) continue;
    if (g.t - j.piqueEm < DE_NOVO_NO_PIQUE) continue;
    const antes = j.habilidade;
    if (v > 6.3 && g.t - j.paradoEm < 1.1) usou(g, j, "explosao", persegue ? dono : null);
    else if (v > c.fisico.maxima * 0.94 && g.t - j.paradoEm > 1.6)
      usou(g, j, g.arbitro.minuto >= 75 ? ["incansavel", "velocista"] : "velocista");
    if (j.habilidade !== antes) j.piqueEm = g.t;
  }
}
