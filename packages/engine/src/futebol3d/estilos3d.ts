/**
 * A bateria dos estilos prontos: cada um, em cada formação, joga partidas inteiras contra um time equilibrado
 * do mesmo nível. Mede o que um estilo mal armado estraga: a bola nas costas, os gols que toma, os passes que
 * erra. Estilo ousado corre mais risco, e é para correr; o que não pode é se desmontar.
 */
import type { Formacao } from "../partida/formacoes";
import { taticaDoEstilo, type EstiloPronto } from "../partida/tatica";
import { timeDeExibicao, timePerfeito } from "./elencos";
import { Jogo3D, type EventoDoJogo, type Lado } from "./jogo3d";
import { dist } from "./vetor";

export interface MedidaDoEstilo {
  golsPro: number;
  golsContra: number;
  chutesPro: number;
  chutesContra: number;
  /** Vezes em que eles ficaram com a bola do meio para cá com no máximo um dos nossos atrás dela. */
  nasCostas: number;
  /** Parte dos passes que chegou num companheiro (0 a 1). */
  passes: number;
}

/** O que cada estilo pode passar de bolas nas costas por jogo, entre times iguais. */
export const LIMITE_NAS_COSTAS: Readonly<Record<EstiloPronto, number>> = {
  equilibrado: 8,
  posse: 9,
  "contra-ataque": 5,
  "pressao-alta": 13,
  "pelas-pontas": 9,
  "ligacao-direta": 9,
  retranca: 4,
  "ataque-total": 12,
  segurar: 5,
};

export function medirEstilo(
  estilo: EstiloPronto,
  formacao: Formacao,
  nota: number,
  partidas: number,
  deles: { estilo: EstiloPronto; formacao: Formacao } = {
    estilo: "equilibrado",
    formacao: "4-3-3",
  },
): MedidaDoEstilo {
  const m = { golsPro: 0, golsContra: 0, chutesPro: 0, chutesContra: 0, nasCostas: 0, passes: 0 };
  let dados = 0;
  let certos = 0;
  const time = (nome: string, f: Formacao, e: EstiloPronto) =>
    nota >= 99
      ? timePerfeito(nome, f, taticaDoEstilo(e))
      : timeDeExibicao(nome, nota, f, taticaDoEstilo(e));
  for (let k = 0; k < partidas; k++) {
    // Uma em casa, outra fora.
    const nos = (k % 2) as Lado;
    const nosso = time("Rubro", formacao, estilo);
    const outro = time("Celeste", deles.formacao, deles.estilo);
    const g = new Jogo3D({
      semente: `estilo-${k}`,
      neutro: true,
      diaNormal: true,
      casa: nos ? outro : nosso,
      fora: nos ? nosso : outro,
    });
    let vistos = 0;
    let ultima = -99;
    let passe: EventoDoJogo | null = null;
    while (!g.arbitro.acabou) {
      g.umPasso();
      for (; vistos < g.eventos.length; vistos++) {
        const e = g.eventos[vistos]!;
        const meu = g.jogadores[e.jogador]?.time === nos;
        if (e.tipo === "chute" || e.tipo === "cabeceio") {
          if (meu) m.chutesPro++;
          else m.chutesContra++;
        } else if (e.tipo === "passe" && meu) {
          dados++;
          passe = e;
        }
      }
      if (passe && g.ultimo !== passe.jogador && g.ultimoToque !== "bloqueio") {
        if (g.jogadores[g.ultimo]?.time === nos) certos++;
        passe = null;
      }
      if (g.passo % 10 || g.arbitro.fase !== "jogo" || g.posse === nos || g.t - ultima < 8)
        continue;
      const dono = g.jogadores[g.ultimo];
      const x = g.q(nos, g.bola.p).x;
      if (!dono || dono.time === nos || dono.goleiro || x > 25 || x < -36) continue;
      if (dist(dono.corpo, g.bola.p) > 2.5) continue;
      const atras = g.doTime(nos).filter((j) => !j.goleiro && g.q(nos, j.corpo).x < x - 0.5).length;
      if (atras > 1) continue;
      ultima = g.t;
      m.nasCostas++;
    }
    m.golsPro += g.placar[nos]!;
    m.golsContra += g.placar[nos ? 0 : 1]!;
  }
  const por = (x: number) => x / partidas;
  return {
    golsPro: por(m.golsPro),
    golsContra: por(m.golsContra),
    chutesPro: por(m.chutesPro),
    chutesContra: por(m.chutesContra),
    nasCostas: por(m.nasCostas),
    passes: certos / Math.max(1, dados),
  };
}
