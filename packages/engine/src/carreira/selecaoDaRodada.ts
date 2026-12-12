/**
 * Seleção da rodada (17o, quinta parte): quando a rodada da liga do técnico termina, sai o time da
 * rodada num 4-3-3, pelas notas do jogo. No clube do técnico, a nota é a da partida de verdade; nos
 * outros, sai do resultado, dos gols, das assistências, da defesa e da força do titular. Quem entra
 * fica "em alta" por uma semana (a carta muda) e, no clube do técnico, ganha um pouco de moral.
 */
import type { Posicao } from "@newbras/data";
import { marcar } from "@newbras/textos";
import type { MundoCompeticoes } from "../competicoes/mundo";
import { Rng } from "../rng";
import type { Carreira, Mundo, Noticia } from "./carreira";
import { somarDias } from "./datas";

export interface NaSelecaoDaRodada {
  jogador: string;
  nome: string;
  clube: string;
  posicao: Posicao;
  nota: number;
}

export interface SelecaoDaRodada {
  competicao: string;
  rodada: number;
  /** Dia em que a rodada terminou. */
  data: string;
  /** Até quando quem entrou fica "em alta". */
  ate: string;
  /** Os 11, do goleiro aos atacantes. */
  jogadores: NaSelecaoDaRodada[];
  /** O melhor da rodada. */
  craque: string;
}

/** Notas da última partida oficial do clube do técnico (para a seleção da rodada). */
export interface NotasDoUltimoJogo {
  data: string;
  competicao: string;
  notas: Record<string, number>;
}

/** Dias "em alta" para quem entra na seleção. */
export const DIAS_EM_ALTA = 7;
/** Moral a mais para quem entra, no clube do técnico. */
const MORAL_DA_SELECAO = 4;
/** O 4-3-3 da seleção da rodada. */
const VAGAS: readonly [Posicao, number][] = [
  ["G", 1],
  ["L", 2],
  ["Z", 2],
  ["M", 3],
  ["A", 3],
];

/** Quem está em alta hoje (entrou na última seleção da rodada e a semana não acabou). */
export function estaEmAlta(c: Carreira, jogador: string): boolean {
  const s = c.selecaoDaRodada;
  return !!s && c.data <= s.ate && s.jogadores.some((x) => x.jogador === jogador);
}

/**
 * A seleção da rodada que acabou hoje na liga do técnico, se acabou. `antes` e `depois` são as
 * competições antes e depois dos jogos de hoje (a diferença da artilharia dá os gols do dia).
 */
export function selecaoDaRodadaDoDia(
  c: Carreira,
  mundo: Mundo,
  antes: MundoCompeticoes,
  depois: MundoCompeticoes,
  hoje: string,
): { carreira: Carreira; noticias: Noticia[] } {
  const nada = { carreira: c, noticias: [] };
  if (!c.clube) return nada;
  // A liga (ou o estadual, que também é em rodadas) do técnico que teve jogo dele hoje.
  const liga = Object.values(depois.competicoes)
    .filter((e) => {
      const tipo = mundo.competicao(e.id)?.tipo;
      return (
        (tipo === "liga" || tipo === "estadual") &&
        e.jogos.some(
          (j) =>
            (j.casa === c.clube || j.fora === c.clube) && e.datas[j.rodada] === hoje && j.placar,
        )
      );
    })
    .sort(
      (a, b) =>
        Number(mundo.competicao(b.id)?.tipo === "liga") -
        Number(mundo.competicao(a.id)?.tipo === "liga"),
    )[0];
  if (!liga) return nada;
  const deHoje = liga.jogos.filter((j) => liga.datas[j.rodada] === hoje && j.placar);
  if (!deHoje.length) return nada;
  const rodada = deHoje[0]!.rodada;
  const daRodada = liga.jogos.filter((j) => j.rodada === rodada);
  if (daRodada.some((j) => !j.placar)) return nada;
  if (c.selecaoDaRodada?.competicao === liga.id && c.selecaoDaRodada.rodada === rodada) return nada;

  // Gols e assistências da rodada: a diferença da artilharia de hoje.
  const anterior = antes.competicoes[liga.id]?.artilharia ?? {};
  const doDia = (id: string): [number, number] => {
    const [g, a] = liga.artilharia[id] ?? [0, 0];
    const [g0, a0] = anterior[id] ?? [0, 0];
    return [Math.max(0, g - g0), Math.max(0, a - a0)];
  };
  const notasDoTecnico =
    c.notasDoUltimoJogo && c.notasDoUltimoJogo.data === hoje ? c.notasDoUltimoJogo.notas : null;

  const candidatos: NaSelecaoDaRodada[] = [];
  for (const jogo of daRodada) {
    const [gc, gf] = jogo.placar!;
    for (const [clube, pro, contra] of [
      [jogo.casa, gc, gf],
      [jogo.fora, gf, gc],
    ] as const) {
      const elenco = mundo.elenco(clube);
      if (clube === c.clube && notasDoTecnico) {
        for (const j of elenco) {
          const nota = notasDoTecnico[j.id];
          if (nota !== undefined)
            candidatos.push({ jogador: j.id, nome: j.nome, clube, posicao: j.posicao, nota });
        }
        continue;
      }
      // Os titulares pela força (4-3-3) e quem marcou ou deu passe.
      const titulares = new Set<string>();
      for (const [pos, n] of VAGAS)
        elenco
          .filter((j) => j.posicao === pos)
          .sort((a, b) => b.forca - a.forca)
          .slice(0, n)
          .forEach((j) => titulares.add(j.id));
      const resultado = pro > contra ? 0.5 : pro < contra ? -0.5 : 0;
      for (const j of elenco) {
        const [g, a] = doDia(j.id);
        if (!titulares.has(j.id) && !g && !a) continue;
        const rng = new Rng(`${c.semente}:rodada:${liga.id}:${rodada}:${j.id}`);
        const defesa =
          j.posicao === "G" || j.posicao === "Z" || j.posicao === "L"
            ? contra === 0
              ? 0.7
              : contra >= 3
                ? -0.5
                : 0
            : 0;
        const nota =
          6 + (j.forca - 70) / 20 + resultado + 1.2 * g + 0.6 * a + defesa + rng.float(-0.4, 0.4);
        candidatos.push({
          jogador: j.id,
          nome: j.nome,
          clube,
          posicao: j.posicao,
          nota: Math.round(Math.max(3, Math.min(10, nota)) * 10) / 10,
        });
      }
    }
  }
  candidatos.sort((a, b) => b.nota - a.nota || a.jogador.localeCompare(b.jogador));
  const jogadores: NaSelecaoDaRodada[] = [];
  for (const [pos, n] of VAGAS)
    jogadores.push(...candidatos.filter((x) => x.posicao === pos).slice(0, n));
  if (jogadores.length < 11) return nada;
  const craque = [...jogadores].sort((a, b) => b.nota - a.nota)[0]!;
  const selecao: SelecaoDaRodada = {
    competicao: liga.id,
    rodada,
    data: hoje,
    ate: somarDias(hoje, DIAS_EM_ALTA),
    jogadores,
    craque: craque.jogador,
  };
  // No clube do técnico, quem entrou ganha um pouco de moral.
  const nossos = jogadores.filter((x) => x.clube === c.clube);
  const estados = { ...c.jogadores };
  for (const x of nossos) {
    const e = estados[x.jogador];
    if (e) estados[x.jogador] = { ...e, moral: Math.min(100, (e.moral ?? 60) + MORAL_DA_SELECAO) };
  }
  const nomeDaLiga = mundo.competicao(liga.id)?.nome ?? liga.id;
  const noticias: Noticia[] = [
    {
      data: hoje,
      tipo: "elenco",
      ...(nossos.length
        ? marcar(
            "Seleção da {rodada}ª rodada da {liga}: {n} do seu time ({nomes}). O craque da rodada é {craque}.",
            {
              rodada: rodada + 1,
              liga: nomeDaLiga,
              n: nossos.length,
              nomes: nossos.map((x) => x.nome).join(", "),
              craque: craque.nome,
            },
          )
        : marcar("Seleção da {rodada}ª rodada da {liga}: o craque da rodada é {craque}.", {
            rodada: rodada + 1,
            liga: nomeDaLiga,
            craque: craque.nome,
          })),
    },
  ];
  return { carreira: { ...c, selecaoDaRodada: selecao, jogadores: estados }, noticias };
}
