/**
 * Jogo da base no motor (16c): o próximo jogo do time de base do técnico, assistido na tela da
 * partida, com o resultado valendo na competição de base. Os garotos com ficha entram como são; as
 * vagas que faltam e o adversário (que não tem elenco de base no banco) são garotos gerados na
 * força da categoria. Sem assistir, o jogo continua simulado no dia, como antes.
 */
import { gerarAtributos, type Lado, type Posicao } from "@newbras/data";
import { estadoDe, jogadorParaPartida, type Carreira, type Mundo } from "../carreira/carreira";
import { somarDias } from "../carreira/datas";
import { gerarNome } from "../gerador/nomes";
import { escalacaoAutomatica } from "../partida/escalacao";
import type { JogadorPartida, OpcoesPartida, ResultadoPartida } from "../partida/tipos";
import { Rng } from "../rng";
import { baseDe, type JogadorDaBase } from "./base";
import {
  contarJogoDoTecnico,
  forcaDaCpu,
  nomeDaCompeticaoDaBase,
  timeDaBase,
  type CompeticaoDaBase,
  type JogoDaBase,
} from "./competicoesDaBase";

/** Lado de quem preenche cada vaga gerada, pela ordem das posições. */
const LADOS: Record<Posicao, readonly Lado[]> = {
  G: ["C"],
  L: ["D", "E"],
  Z: ["C"],
  M: ["C", "D", "E", "C"],
  A: ["C", "D", "E"],
};
/** Elenco gerado de 16: 2 goleiros, 2 laterais, 3 zagueiros, 5 meias e 4 atacantes. */
const ELENCO_GERADO: readonly Posicao[] = [
  "G",
  "L",
  "L",
  "Z",
  "Z",
  "Z",
  "M",
  "M",
  "M",
  "M",
  "A",
  "A",
  "M",
  "A",
  "G",
  "A",
];

function garoto(
  rng: Rng,
  id: string,
  posicao: Posicao,
  k: number,
  forca: number,
  grupoNomes: string,
): JogadorPartida {
  const ladosDaPosicao = LADOS[posicao];
  return {
    id,
    nome: gerarNome(rng, grupoNomes).nome,
    posicao,
    lado: ladosDaPosicao[k % ladosDaPosicao.length]!,
    forca,
    atributos: gerarAtributos({ semente: id, posicao, forca }),
  };
}

/** O próximo jogo do técnico na base ainda sem placar, se for hoje ou amanhã. */
export function proximoJogoDaBase(
  c: Carreira,
  mundo: Mundo,
): { comp: CompeticaoDaBase; indice: number; jogo: JogoDaBase } | undefined {
  const amanha = somarDias(c.data, 1);
  let melhor: { comp: CompeticaoDaBase; indice: number; jogo: JogoDaBase } | undefined;
  for (const comp of baseDe(c, mundo).competicoes ?? [])
    comp.jogos.forEach((jogo, indice) => {
      if (jogo.placar || jogo.data > amanha) return;
      if (jogo.casa !== c.clube && jogo.fora !== c.clube) return;
      if (!melhor || jogo.data < melhor.jogo.data) melhor = { comp, indice, jogo };
    });
  return melhor;
}

/** A partida do próximo jogo da base, para o motor (os dois times jogam sozinhos). */
export function partidaDaBase(
  c: Carreira,
  mundo: Mundo,
): { opcoes: OpcoesPartida; competicao: string; indice: number; sub17: boolean } | undefined {
  const proximo = proximoJogoDaBase(c, mundo);
  if (!proximo) return undefined;
  const { comp, indice, jogo } = proximo;
  const base = baseDe(c, mundo);
  const grupoNomes = mundo.pais(mundo.clube(c.clube)?.pais ?? "")?.grupoNomes ?? "pt";
  const rng = new Rng(`${c.semente}:jogo-base-motor:${comp.id}:${indice}`);
  const reais = new Map(base.jogadores.map((b: JogadorDaBase) => [b.j.id, b]));
  const nossos: JogadorPartida[] = timeDaBase(c, mundo, base, comp.tipo, jogo.data).map((x, k) => {
    const b = reais.get(x.id);
    return b
      ? jogadorParaPartida({ ...b.j, ...x } as typeof b.j, estadoDe(c, x.id), jogo.data)
      : garoto(rng, `${c.clube}-base-${k}`, x.posicao, k, x.forca, grupoNomes);
  });
  const adversario = jogo.casa === c.clube ? jogo.fora : jogo.casa;
  const forcaDele = forcaDaCpu(c, mundo, adversario, comp.tipo, comp.temporada);
  const grupoDele = mundo.pais(mundo.clube(adversario)?.pais ?? "")?.grupoNomes ?? grupoNomes;
  const deles = ELENCO_GERADO.map((posicao, k) =>
    garoto(rng, `${adversario}-base-${k}`, posicao, k, forcaDele + rng.int(-4, 3), grupoDele),
  );
  const time = (id: string, jogadores: JogadorPartida[]) => ({
    id: `${id}-base`,
    nome: mundo.clube(id)?.nomeCurto ?? id,
    jogadores,
    escalacao: escalacaoAutomatica(jogadores, "4-4-2"),
    cpu: true,
  });
  const meu = time(c.clube, nossos);
  const dele = time(adversario, deles);
  return {
    competicao: comp.id,
    indice,
    sub17: comp.tipo === "liga-sub17",
    opcoes: {
      semente: `${c.semente}:jogo-base-motor:${comp.id}:${indice}`,
      casa: jogo.casa === c.clube ? meu : dele,
      fora: jogo.casa === c.clube ? dele : meu,
      ...(jogo.neutro ? { neutro: true } : {}),
      ...(jogo.fase !== "liga" ? { desempate: "penaltis" as const } : {}),
    },
  };
}

/** Lança o resultado do jogo da base assistido no motor (placar, pênaltis e quem marcou). */
export function registrarJogoDaBase(
  c: Carreira,
  mundo: Mundo,
  competicao: string,
  indice: number,
  r: ResultadoPartida,
): Carreira {
  const base = baseDe(c, mundo);
  const comp = (base.competicoes ?? []).find((x) => x.id === competicao);
  const jogo = comp?.jogos[indice];
  if (!comp || !jogo || jogo.placar) return c;
  const eu = jogo.casa === c.clube ? 0 : 1;
  const lado = eu === 0 ? "casa" : "fora";
  const reais = new Map(base.jogadores.map((b) => [b.j.id, b.j]));
  const autores = r.eventos
    .filter((e) => e.tipo === "gol" && e.time === lado && e.jogador && reais.has(e.jogador))
    .map((e) => ({ id: e.jogador!, nome: reais.get(e.jogador!)!.nome }));
  const artilheiros = { ...comp.artilheiros };
  const noticias: Carreira["noticias"] = [];
  const contado = contarJogoDoTecnico(
    c,
    mundo,
    nomeDaCompeticaoDaBase(mundo, c, comp.tipo),
    {
      ...jogo,
      placar: [r.placar[0], r.placar[1]],
      ...(r.penaltis ? { penaltis: [r.penaltis[0], r.penaltis[1]] as [number, number] } : {}),
    },
    eu,
    autores,
    artilheiros,
    base.jogadores,
    noticias,
    c.data,
  );
  const jogos = comp.jogos.map((j, i) => (i === indice ? contado.jogo : j));
  return {
    ...c,
    noticias: [...noticias, ...c.noticias],
    base: {
      ...base,
      jogadores: contado.jogadores,
      competicoes: (base.competicoes ?? []).map((x) =>
        x.id === competicao ? { ...x, jogos, artilheiros } : x,
      ),
    },
  };
}
