/**
 * Competições de base (17j, segunda leva): a liga nacional sub-20 e a sub-17 do país do clube do
 * técnico (no Brasil, o Liga Brasileira Sub-20 e o Sub-17) e, no Brasil, a Copinha em janeiro.
 *
 * - Liga: os 16 clubes mais fortes do país (o do técnico sempre entra), turno único e depois
 *   semifinal e final em jogo único, na casa do mais bem colocado.
 * - Copinha: 32 clubes, mata-mata em jogo único em campo neutro, empate vai direto aos pênaltis,
 *   de 5 a 25 de janeiro (a final no aniversário de São Paulo).
 * - Fora do Brasil, a copa nacional sub-20 (17l): 16 clubes em mata-mata.
 *
 * Os jogos saem da simulação rápida. O time do técnico usa os garotos da base (os do sub-17 também
 * jogam no sub-20) e se completa com garotos sem ficha, mais fracos que os bons da base; o da CPU
 * tem a força do nível do clube. Gol de garoto da base conta na artilharia e ajuda um pouco a
 * evolução dele.
 */
import type { Jogador, Posicao } from "@newbras/data";
import { chave, marcar } from "@newbras/textos";
import type { Carreira, Mundo, Noticia } from "../carreira/carreira";
import { compromissosOficiais } from "../carreira/carreira";
import { nomeTemporada, temporadaDe } from "../carreira/calendario";
import { diasEntre, somarDias } from "../carreira/datas";
import { autoresDosGols, forcaDoElenco, simularRapido } from "../competicoes/rapida";
import { todosContraTodos } from "../competicoes/rodadas";
import { ordenarTabela, type LinhaTabela } from "../competicoes/tabela";
import { idadeEm } from "../evolucao";
import { Rng } from "../rng";
import {
  categoriaDaBase,
  jogadorDaBaseNaData,
  nivelDaBase,
  type EstadoDaBase,
  type JogadorDaBase,
} from "./base";

export type TipoDeCompeticaoDaBase = "liga-sub20" | "liga-sub17" | "copinha" | "copa-sub20";
export type FaseDaBase = "liga" | "32" | "oitavas" | "quartas" | "semifinal" | "final";

export interface JogoDaBase {
  data: string;
  casa: string;
  fora: string;
  fase: FaseDaBase;
  neutro?: boolean;
  placar?: [number, number];
  penaltis?: [number, number];
  /** Nomes dos garotos da base do técnico que marcaram. */
  gols?: string[];
}

export interface CompeticaoDaBase {
  id: string;
  tipo: TipoDeCompeticaoDaBase;
  /** Nome da temporada ("2027" ou "2027/28"; a Copinha, o ano). */
  temporada: string;
  clubes: string[];
  jogos: JogoDaBase[];
  /** Gols dos garotos da base do técnico, por id. */
  artilheiros: Record<string, number>;
  campeao?: string;
  /** Fases e datas do mata-mata, quando não são as da Copinha (a copa nacional de base, 17l). */
  rodadas?: { fase: FaseDaBase; data: string }[];
}

/** Clubes na liga de base. */
const CLUBES_NA_LIGA = 16;
const CLUBES_NA_COPINHA = 32;
/** Rodadas da liga a cada 7 dias, a partir de 3 semanas depois do início da temporada. */
const INICIO_DA_LIGA = 21;
/** A sub-17 joga 3 dias depois da sub-20. */
const ATRASO_DO_SUB17 = 3;
const DATAS_DA_COPINHA = ["01-05", "01-09", "01-13", "01-18", "01-25"] as const;
const FASES_DA_COPINHA: FaseDaBase[] = ["32", "oitavas", "quartas", "semifinal", "final"];
/** Força média do time de base: o nível do clube menos isso (no sub-17, mais 6). */
const DIFERENCA_DA_BASE = 22;
const DIFERENCA_DO_SUB17 = 6;
/** Pontos de evolução por gol de garoto da base. */
const EXTRA_POR_GOL = 0.1;
/** Guarda as competições das duas últimas temporadas. */
const COMPETICOES_GUARDADAS = 6;

export const categoriaDoTipo = (tipo: TipoDeCompeticaoDaBase): "sub-17" | "sub-20" =>
  tipo === "liga-sub17" ? "sub-17" : "sub-20";

/** Força de um time de base da CPU: pelo nível do clube, com a variação da safra (± 3). */
export function forcaDaCpu(
  c: Carreira,
  mundo: Mundo,
  clube: string,
  tipo: TipoDeCompeticaoDaBase,
  temporada: string,
): number {
  const nivel = mundo.clube(clube)?.nivel ?? 50;
  const safra = new Rng(`${c.semente}:safra:${clube}:${categoriaDoTipo(tipo)}:${temporada}`);
  return (
    nivel - DIFERENCA_DA_BASE - (tipo === "liga-sub17" ? DIFERENCA_DO_SUB17 : 0) + safra.int(-3, 3)
  );
}

export type NoJogo = Pick<Jogador, "id" | "nome" | "posicao" | "forca" | "atributos">;

/**
 * Conta o jogo do técnico: artilharia, o empurrão de quem marcou, a notícia do mata-mata e os
 * nomes de quem fez os gols. Serve ao jogo simulado no dia e ao assistido no motor (16c).
 */
export function contarJogoDoTecnico(
  c: Carreira,
  mundo: Mundo,
  nome: ReturnType<typeof nomeDaCompeticaoDaBase>,
  jogo: JogoDaBase,
  eu: 0 | 1,
  autores: readonly Pick<NoJogo, "id" | "nome">[],
  artilheiros: Record<string, number>,
  jogadores: readonly JogadorDaBase[],
  noticias: Noticia[],
  data: string,
): { jogo: JogoDaBase; jogadores: JogadorDaBase[] } {
  const ele = 1 - eu;
  const placar = jogo.placar ?? [0, 0];
  for (const a of autores) artilheiros[a.id] = (artilheiros[a.id] ?? 0) + 1;
  let novos = [...jogadores];
  if (autores.length)
    novos = novos.map((b) => {
      const n = autores.filter((a) => a.id === b.j.id).length;
      return n ? { ...b, extra: (b.extra ?? 0) + n * EXTRA_POR_GOL } : b;
    });
  if (jogo.fase !== "liga") {
    const adversario = mundo.clube(eu === 0 ? jogo.fora : jogo.casa)?.nomeCurto ?? "";
    const ganhou = vencedor(jogo) === c.clube;
    const texto = `${placar[eu]} x ${placar[ele]}${
      jogo.penaltis ? ` (${jogo.penaltis[eu]} x ${jogo.penaltis[ele]} nos pênaltis)` : ""
    }`;
    noticias.push({
      data,
      tipo: "elenco",
      ...(ganhou
        ? marcar("{competicao}: a base vence o {adversario} por {placar} e avança.", {
            competicao: nome,
            adversario,
            placar: texto,
          })
        : marcar("{competicao}: a base cai diante do {adversario}, {placar}.", {
            competicao: nome,
            adversario,
            placar: texto,
          })),
    });
  }
  return {
    jogo: { ...jogo, ...(autores.length ? { gols: autores.map((a) => a.nome) } : {}) },
    jogadores: novos,
  };
}

/**
 * O time de base do técnico no jogo: os garotos da categoria (no sub-20, todos) e, para fechar 1
 * goleiro e 13 de linha, garotos sem ficha da força média de um clube do nível (mais 2 por nível
 * da estrutura acima do 3).
 */
export function timeDaBase(
  c: Carreira,
  mundo: Mundo,
  base: EstadoDaBase,
  tipo: TipoDeCompeticaoDaBase,
  data: string,
): NoJogo[] {
  const sub17 = tipo === "liga-sub17";
  const reais: NoJogo[] = base.jogadores
    .filter((b) => !sub17 || categoriaDaBase(idadeEm(b.j.nascimento, data)) === "sub-17")
    .map((b) => jogadorDaBaseNaData(b, data));
  const estrutura = nivelDaBase({ ...c, base }, mundo);
  const fundo =
    (mundo.clube(c.clube)?.nivel ?? 60) -
    DIFERENCA_DA_BASE -
    (sub17 ? DIFERENCA_DO_SUB17 : 0) +
    2 * (estrutura - 3) -
    3;
  const time = [...reais];
  const semFicha = (posicao: Posicao, k: number): NoJogo => ({
    id: `sem-ficha-${k}`,
    nome: "",
    posicao,
    forca: fundo,
    atributos: {} as Jogador["atributos"],
  });
  let k = 0;
  if (!time.some((j) => j.posicao === "G")) time.push(semFicha("G", k++));
  const ordem: Posicao[] = ["Z", "M", "A", "L", "Z", "M", "L", "A"];
  while (time.filter((j) => j.posicao !== "G").length < 13)
    time.push(semFicha(ordem[k % ordem.length]!, k++));
  return time;
}

/** Os mais fortes do país (o clube do técnico sempre entra). */
function participantes(c: Carreira, mundo: Mundo, n: number): string[] {
  const pais = mundo.clube(c.clube)?.pais ?? "";
  const outros = mundo
    .clubesDoPais(pais)
    .filter((x) => x.id !== c.clube)
    .sort((a, b) => b.nivel - a.nivel || a.id.localeCompare(b.id))
    .slice(0, n - 1)
    .map((x) => x.id);
  return [c.clube, ...outros];
}

/** Desvia o jogo do time do técnico de um dia de jogo do profissional. */
function diaLivre(ocupados: ReadonlySet<string>, data: string): string {
  let d = data;
  while (ocupados.has(d)) d = somarDias(d, 1);
  return d;
}

function novaLiga(
  c: Carreira,
  mundo: Mundo,
  tipo: "liga-sub20" | "liga-sub17",
  temporada: string,
  inicio: string,
  fim: string,
  hoje: string,
): CompeticaoDaBase | undefined {
  const clubes = participantes(c, mundo, CLUBES_NA_LIGA);
  if (clubes.length < 4) return undefined;
  const ocupados = new Set(compromissosOficiais(c).map((x) => x.data));
  const rng = new Rng(`${c.semente}:${tipo}:${temporada}`);
  // Com a temporada já andando (carreira ou salvamento antigo), começa daqui a pouco e aperta o
  // intervalo para caber antes do fim (de 3 a 7 dias entre as rodadas).
  const atraso = tipo === "liga-sub17" ? ATRASO_DO_SUB17 : 0;
  const previsto = somarDias(inicio, INICIO_DA_LIGA + atraso);
  const logo = somarDias(hoje, 3 + atraso);
  const comeco = previsto > logo ? previsto : logo;
  const rodadas = clubes.length - (clubes.length % 2 === 0 ? 1 : 0) + 2;
  const intervalo = Math.max(
    3,
    Math.min(7, Math.floor(diasEntre(comeco, somarDias(fim, -14)) / rodadas)),
  );
  const jogos: JogoDaBase[] = todosContraTodos(clubes.length, 1, rng).flatMap((rodada, r) =>
    rodada.map(([a, b]) => {
      const casa = clubes[a]!;
      const fora = clubes[b]!;
      const data = somarDias(comeco, intervalo * r);
      return {
        data: casa === c.clube || fora === c.clube ? diaLivre(ocupados, data) : data,
        casa,
        fora,
        fase: "liga" as const,
      };
    }),
  );
  return { id: `${tipo}-${temporada}`, tipo, temporada, clubes, jogos, artilheiros: {} };
}

function novaCopinha(c: Carreira, mundo: Mundo, ano: string): CompeticaoDaBase | undefined {
  const clubes = participantes(c, mundo, CLUBES_NA_COPINHA);
  if (clubes.length < CLUBES_NA_COPINHA) return undefined;
  const rng = new Rng(`${c.semente}:copinha:${ano}`);
  const sorteio = rng.shuffle([...clubes]);
  const jogos: JogoDaBase[] = [];
  for (let i = 0; i < sorteio.length; i += 2)
    jogos.push({
      data: `${ano}-${DATAS_DA_COPINHA[0]}`,
      casa: sorteio[i]!,
      fora: sorteio[i + 1]!,
      fase: "32",
      neutro: true,
    });
  return { id: `copinha-${ano}`, tipo: "copinha", temporada: ano, clubes, jogos, artilheiros: {} };
}

/** Clubes na copa nacional de base dos outros países (17l). */
const CLUBES_NA_COPA = 16;
const FASES_DA_COPA: FaseDaBase[] = ["oitavas", "quartas", "semifinal", "final"];

/**
 * Copa nacional sub-20 dos outros países (17l; a FA Youth Cup, a Copa del Rey juvenil, a Coppa
 * Italia Primavera, a Coupe Gambardella e as outras, com nome genérico): os 16 mais fortes do país,
 * mata-mata em jogo único na casa do sorteado, empate nos pênaltis, uma rodada a cada 3 semanas a
 * partir de 2 meses depois do início da temporada (se a temporada já anda, começa logo).
 */
function novaCopaDeBase(
  c: Carreira,
  mundo: Mundo,
  temporada: string,
  inicio: string,
  hoje: string,
): CompeticaoDaBase | undefined {
  const clubes = participantes(c, mundo, CLUBES_NA_COPA);
  if (clubes.length < CLUBES_NA_COPA) return undefined;
  const ocupados = new Set(compromissosOficiais(c).map((x) => x.data));
  const previsto = somarDias(inicio, 60);
  const logo = somarDias(hoje, 5);
  const comeco = previsto > logo ? previsto : logo;
  const rodadas = FASES_DA_COPA.map((fase, i) => ({ fase, data: somarDias(comeco, 21 * i) }));
  const rng = new Rng(`${c.semente}:copa-sub20:${temporada}`);
  const sorteio = rng.shuffle([...clubes]);
  const jogos: JogoDaBase[] = [];
  for (let i = 0; i < sorteio.length; i += 2) {
    const casa = sorteio[i]!;
    const fora = sorteio[i + 1]!;
    const data = rodadas[0]!.data;
    jogos.push({
      data: casa === c.clube || fora === c.clube ? diaLivre(ocupados, data) : data,
      casa,
      fora,
      fase: "oitavas",
    });
  }
  return {
    id: `copa-sub20-${temporada}`,
    tipo: "copa-sub20",
    temporada,
    clubes,
    jogos,
    artilheiros: {},
    rodadas,
  };
}

/** Classificação da fase de liga. */
export function tabelaDaBase(comp: CompeticaoDaBase): LinhaTabela[] {
  return ordenarTabela(
    comp.clubes,
    comp.jogos.filter((j) => j.fase === "liga"),
    ["pontos", "vitorias", "saldo", "gols-pro", "sorteio"],
    { vitoria: 3, empate: 1 },
    comp.id,
  );
}

const vencedor = (j: JogoDaBase): string | undefined => {
  if (!j.placar) return undefined;
  const [a, b] = j.penaltis ?? j.placar;
  return a > b ? j.casa : a < b ? j.fora : undefined;
};

/** Monta a próxima fase quando a atual termina. */
function proximaFase(comp: CompeticaoDaBase): CompeticaoDaBase {
  const pendentes = comp.jogos.some((j) => !j.placar);
  if (pendentes || comp.campeao) return comp;
  const ultima = comp.jogos.at(-1)!;
  if (ultima.fase === "final") return { ...comp, campeao: vencedor(ultima) ?? ultima.casa };
  if (comp.tipo !== "copinha" && comp.tipo !== "copa-sub20") {
    if (ultima.fase === "liga") {
      const t = tabelaDaBase(comp).map((l) => l.clube);
      const data = somarDias(ultima.data, 7);
      return {
        ...comp,
        jogos: [
          ...comp.jogos,
          { data, casa: t[0]!, fora: t[3]!, fase: "semifinal" },
          { data, casa: t[1]!, fora: t[2]!, fase: "semifinal" },
        ],
      };
    }
    // Final na casa de quem fez a melhor campanha.
    const semis = comp.jogos.filter((j) => j.fase === "semifinal");
    const ordem = tabelaDaBase(comp).map((l) => l.clube);
    const [a, b] = semis
      .map((j) => vencedor(j)!)
      .sort((x, y) => ordem.indexOf(x) - ordem.indexOf(y));
    return {
      ...comp,
      jogos: [
        ...comp.jogos,
        { data: somarDias(ultima.data, 7), casa: a!, fora: b!, fase: "final" },
      ],
    };
  }
  // Mata-mata (a Copinha, em campo neutro, ou a copa nacional de base, na casa do sorteado).
  const rodadas =
    comp.rodadas ??
    FASES_DA_COPINHA.map((fase, k) => ({
      fase,
      data: `${comp.temporada}-${DATAS_DA_COPINHA[k]}`,
    }));
  const i = rodadas.findIndex((x) => x.fase === ultima.fase);
  const vivos = comp.jogos.filter((j) => j.fase === ultima.fase).map((j) => vencedor(j)!);
  const proxima = rodadas[i + 1]!;
  const neutro = comp.tipo === "copinha";
  const jogos: JogoDaBase[] = [];
  for (let k = 0; k < vivos.length; k += 2)
    jogos.push({
      data: proxima.data < ultima.data ? somarDias(ultima.data, 7) : proxima.data,
      casa: vivos[k]!,
      fora: vivos[k + 1]!,
      fase: proxima.fase,
      ...(neutro ? { neutro: true } : {}),
    });
  return { ...comp, jogos: [...comp.jogos, ...jogos] };
}

/** Nome (chave de tradução): no Brasil, o Liga Brasileira Sub-20 e o Sub-17. */
export function nomeDaCompeticaoDaBase(mundo: Mundo, c: Carreira, tipo: TipoDeCompeticaoDaBase) {
  if (tipo === "copinha") return chave("Copinha");
  if (tipo === "copa-sub20") return chave("Copa nacional sub-20");
  const brasil = mundo.clube(c.clube)?.pais === "BRA";
  if (tipo === "liga-sub20")
    return brasil ? chave("Liga Brasileira Sub-20") : chave("Liga nacional sub-20");
  return brasil ? chave("Liga Brasileira Sub-17") : chave("Liga nacional sub-17");
}

/**
 * O dia das competições de base: cria a liga da temporada (e a Copinha em 20 de dezembro, no
 * Brasil, a partir dele), joga os jogos do dia, monta as fases seguintes e dá as notícias do time do técnico.
 */
export function diaDasCompeticoesDaBase(
  c: Carreira,
  mundo: Mundo,
  base: EstadoDaBase,
  data: string,
): { base: EstadoDaBase; noticias: Noticia[] } {
  const clube = mundo.clube(c.clube);
  const pais = mundo.pais(clube?.pais ?? "");
  if (!clube || !pais) return { base, noticias: [] };
  let competicoes = [...(base.competicoes ?? [])];
  const noticias: Noticia[] = [];
  const temporada = nomeTemporada(pais, data);
  const { inicio, fim } = temporadaDe(pais, data);
  if (data >= inicio)
    for (const tipo of ["liga-sub20", "liga-sub17"] as const) {
      if (competicoes.some((x) => x.tipo === tipo && x.temporada === temporada)) continue;
      const nova = novaLiga(c, mundo, tipo, temporada, inicio, fim, data);
      if (nova) competicoes.push(nova);
    }
  // Fora do Brasil, a copa nacional de base, uma por temporada (17l).
  if (
    pais.codigo !== "BRA" &&
    data >= inicio &&
    !competicoes.some((x) => x.tipo === "copa-sub20" && x.temporada === temporada)
  ) {
    const nova = novaCopaDeBase(c, mundo, temporada, inicio, data);
    if (nova) competicoes.push(nova);
  }
  // A Copinha sai a partir de 20 de dezembro (até a véspera do primeiro jogo).
  const mmdd = data.slice(5);
  if (pais.codigo === "BRA" && (mmdd >= "12-20" || mmdd < DATAS_DA_COPINHA[0])) {
    const ano = String(Number(data.slice(0, 4)) + (mmdd >= "12-20" ? 1 : 0));
    if (!competicoes.some((x) => x.tipo === "copinha" && x.temporada === ano)) {
      const nova = novaCopinha(c, mundo, ano);
      if (nova) competicoes.push(nova);
    }
  }
  let jogadores = base.jogadores;
  competicoes = competicoes.map((comp) => {
    // Também passa a competição com tudo jogado e sem a fase seguinte (o jogo da base assistido no
    // motor fecha a rodada antes do dia).
    const fechada = !comp.campeao && !comp.jogos.some((j) => !j.placar);
    if (!fechada && !comp.jogos.some((j) => j.data <= data && !j.placar)) return comp;
    const nome = nomeDaCompeticaoDaBase(mundo, c, comp.tipo);
    const artilheiros = { ...comp.artilheiros };
    const jogos = comp.jogos.map((j, i) => {
      if (j.data > data || j.placar) return j;
      const meu = j.casa === c.clube ? 0 : j.fora === c.clube ? 1 : -1;
      const time = meu >= 0 ? timeDaBase(c, mundo, { ...base, jogadores }, comp.tipo, data) : [];
      const forca = (id: string) =>
        id === c.clube ? forcaDoElenco(time) : forcaDaCpu(c, mundo, id, comp.tipo, comp.temporada);
      const rng = new Rng(`${c.semente}:jogo-base:${comp.id}:${i}`);
      const mata = j.fase !== "liga";
      const r = simularRapido(rng, forca(j.casa), forca(j.fora), {
        ...(j.neutro ? { neutro: true } : {}),
        desempate: mata ? "penaltis" : "nenhum",
      });
      const jogo: JogoDaBase = {
        ...j,
        placar: r.placar,
        ...(r.penaltis ? { penaltis: r.penaltis } : {}),
      };
      if (meu < 0) return jogo;
      const eu = meu === 0 ? 0 : 1;
      const autores = autoresDosGols(rng, time, r.placar[eu])
        .map((g) => time.find((x) => x.id === g.jogador))
        .filter((x): x is NoJogo => !!x && !x.id.startsWith("sem-ficha-"));
      const contado = contarJogoDoTecnico(
        c,
        mundo,
        nome,
        jogo,
        eu,
        autores,
        artilheiros,
        jogadores,
        noticias,
        data,
      );
      jogadores = contado.jogadores;
      return contado.jogo;
    });
    const feita = proximaFase({ ...comp, jogos, artilheiros });
    // Fim da fase de liga: a posição do time do técnico.
    if (
      (comp.tipo === "liga-sub20" || comp.tipo === "liga-sub17") &&
      feita.jogos.length > comp.jogos.length &&
      !comp.campeao
    ) {
      const terminouLiga = !comp.jogos.some((j) => j.fase !== "liga");
      if (terminouLiga) {
        const pos = tabelaDaBase(feita).findIndex((l) => l.clube === c.clube) + 1;
        noticias.push({
          data,
          tipo: "elenco",
          ...(pos <= 4
            ? marcar("{competicao}: a base termina a fase de liga em {pos}º e vai à semifinal.", {
                competicao: nome,
                pos,
              })
            : marcar("{competicao}: a base termina a fase de liga em {pos}º e está fora.", {
                competicao: nome,
                pos,
              })),
        });
      }
    }
    if (feita.campeao && !comp.campeao) {
      noticias.push({
        data,
        tipo: "elenco",
        ...(feita.campeao === c.clube
          ? marcar("A base é campeã: o {clube} conquista o título da {competicao}!", {
              clube: clube.nomeCurto,
              competicao: nome,
            })
          : marcar("{campeao} é o campeão da {competicao}.", {
              campeao: mundo.clube(feita.campeao)?.nomeCurto ?? feita.campeao,
              competicao: nome,
            })),
      });
    }
    return feita;
  });
  return {
    base: {
      ...base,
      jogadores,
      competicoes: competicoes.slice(-COMPETICOES_GUARDADAS),
    },
    noticias,
  };
}
