/**
 * Melhor do mundo com calendário próprio (17e), como na vida real: a temporada do prêmio vai de
 * agosto a julho (agosto de 2025 a julho de 2026 é o de 2026), com o calendário do prêmio de
 * verdade:
 *
 * - 10 de agosto: os 100 indicados (pela nota da temporada). 24 de agosto: os 50.
 * - 7 de setembro: os 30, e abre a votação.
 * - Técnicos e capitães das seleções votam no seu top 3 (5, 3 e 1 ponto), sem votar em
 *   compatriota; o técnico humano e o capitão do time dele também votam. O voto pesa pouco: o
 *   resultado sai de quem foi melhor de verdade (no máximo 1,5 ponto a mais para o mais votado).
 * - 5 de outubro: fecha a votação e saem os 3 finalistas. 19 de outubro: vaza uma lista dos 10
 *   (certa, meio certa ou errada). 26 de outubro: a cerimônia, com o técnico e a revelação do ano.
 *
 * Com a edição de verdade na fotografia do momento (a temporada que acabou antes da carreira),
 * o resultado é o real; as listas, a votação e a cerimônia acontecem do mesmo jeito.
 *
 * Os jogadores do técnico que aparecem nas listas ganham moral em cada etapa. Todo sorteio passa
 * pelo `Rng` da carreira: o mesmo salvamento sempre dá os mesmos votos e a mesma lista vazada.
 */
import type { Jogador } from "@newbras/data";
import { marcar } from "@newbras/textos";
import { gerarNome } from "../gerador/nomes";
import { Rng } from "../rng";
import type { Carreira, Mundo, Noticia } from "./carreira";
import {
  anoDoPremio,
  edicaoReal,
  historicoComAnteriores,
  notasDoAno,
  titulosDoAno,
  type EdicaoDoMundo,
  type MelhorDoMundo,
  type Premiado,
  type Premios,
  type VotoDoMundo,
} from "./premios";
import { mexerNaReputacao } from "./tecnico";
import { tecnicoRealDaSelecao } from "./tecnicosReais";

/** As listas que vão encolhendo, com o dia (mês-dia) e a moral que dão aos jogadores do técnico. */
export const LISTAS_DO_MUNDO: readonly { tamanho: number; dia: string; moral: number }[] = [
  { tamanho: 100, dia: "08-10", moral: 2 },
  { tamanho: 50, dia: "08-24", moral: 2 },
  { tamanho: 30, dia: "09-07", moral: 3 },
];
export const FECHA_A_VOTACAO = "10-05";
export const VAZA_A_LISTA = "10-19";
export const DIA_DA_CERIMONIA = "10-26";

/** As datas de cada etapa de uma edição (para as telas). */
export function datasDoMelhorDoMundo(ano: number): {
  listas: string[];
  fecha: string;
  vaza: string;
  cerimonia: string;
} {
  return {
    listas: LISTAS_DO_MUNDO.map((l) => `${ano}-${l.dia}`),
    fecha: `${ano}-${FECHA_A_VOTACAO}`,
    vaza: `${ano}-${VAZA_A_LISTA}`,
    cerimonia: `${ano}-${DIA_DA_CERIMONIA}`,
  };
}
/** Finalistas anunciados no fechamento da votação. */
const FINALISTAS = 3;
/** Seleções que votam (técnico e capitão de cada). */
const SELECOES_QUE_VOTAM = 24;
/** Quanto a votação soma, no máximo, à nota do ano (para o mais votado). */
const PESO_DOS_VOTOS = 1.5;
const PONTOS_DO_VOTO = [5, 3, 1] as const;

/**
 * Veículos fictícios que publicam a lista vazada (nomes nossos, nunca marcas reais de jornais).
 */
const VEICULOS = [
  "Folha do Apito",
  "Rede Escanteio",
  "Correio da Pequena Área",
  "Diário do Meio-Campo",
  "Jornal da Marca do Pênalti",
  "Revista Bola Rolando",
];

const nomeDoClube = (mundo: Mundo, id: string) => mundo.clube(id)?.nomeCurto ?? id;

/** Sobe a moral dos jogadores do técnico que estão na lista. */
function comMoral(c: Carreira, ids: readonly string[], quanto: number): Carreira {
  const meus = ids.filter((id) => c.jogadores[id]);
  if (!meus.length) return c;
  const jogadores = { ...c.jogadores };
  for (const id of meus) {
    const est = jogadores[id];
    if (est) jogadores[id] = { ...est, moral: Math.min(100, (est.moral ?? 60) + quanto) };
  }
  return { ...c, jogadores };
}

/** A lista de um tamanho: os melhores, pela nota de hoje, entre os da lista anterior. */
function encolher(
  todos: readonly Premiado[],
  anterior: readonly Premiado[] | undefined,
  n: number,
) {
  const pode = anterior ? new Set(anterior.map((x) => x.jogador)) : null;
  return todos.filter((x) => !pode || pode.has(x.jogador)).slice(0, n);
}

/** Edição do ano com as listas até a etapa `ate` (as que faltarem são montadas sem notícia). */
function edicaoAte(
  c: Carreira,
  mundo: Mundo,
  ano: number,
  ate: number,
  data: string,
): EdicaoDoMundo {
  const antiga = c.premios?.edicao;
  const edicao: EdicaoDoMundo = antiga?.ano === ano ? antiga : { ano, listas: [] };
  if (edicao.listas.length > ate) return edicao;
  const notas = notasDoAno(c, mundo, ano);
  const listas = [...edicao.listas];
  for (let k = listas.length; k <= ate; k++) {
    const etapa = LISTAS_DO_MUNDO[k];
    if (!etapa) break;
    listas.push({
      tamanho: etapa.tamanho,
      data,
      jogadores: encolher(notas, listas[k - 1]?.jogadores, etapa.tamanho),
    });
  }
  return { ...edicao, listas };
}

function comEdicao(c: Carreira, edicao: EdicaoDoMundo): Carreira {
  const premios: Premios = c.premios ?? { ligas: [], mundo: [] };
  return { ...c, premios: { ...premios, edicao } };
}

/** Vota no melhor do mundo (o top 3 do técnico, entre os 30). Votar de novo troca o voto. */
export function votarNoMelhorDoMundo(c: Carreira, ids: readonly string[]): Carreira {
  const edicao = c.premios?.edicao;
  const trinta = edicao?.listas[2];
  if (!edicao || !trinta || edicao.apuracao) return c;
  const pode = new Set(trinta.jogadores.map((x) => x.jogador));
  const voto = [...new Set(ids)].filter((id) => pode.has(id));
  if (voto.length !== 3) return c;
  return comEdicao(c, { ...edicao, voto });
}

/** O técnico assistiu à cerimônia (ou pulou). */
export function assistirCerimonia(c: Carreira): Carreira {
  const edicao = c.premios?.edicao;
  if (!edicao?.cerimonia || edicao.cerimonia.vista) return c;
  return comEdicao(c, { ...edicao, cerimonia: { ...edicao.cerimonia, vista: true } });
}

/** A votação está aberta e o técnico ainda não votou. */
export function votoPendente(c: Carreira): boolean {
  const e = c.premios?.edicao;
  return !!e && e.listas.length >= 3 && !e.apuracao && !e.voto;
}

/** A cerimônia aconteceu e o técnico ainda não assistiu. */
export function cerimoniaPendente(c: Carreira): boolean {
  return !!c.premios?.edicao?.cerimonia && !c.premios.edicao.cerimonia.vista;
}

/** Os mais fortes de cada nacionalidade (os capitães que votam). */
function capitaes(mundo: Mundo, paises: ReadonlySet<string>): Map<string, Jogador> {
  const r = new Map<string, Jogador>();
  for (const clube of mundo.clubes ?? [])
    for (const j of mundo.elenco(clube.id)) {
      if (!paises.has(j.nacionalidade)) continue;
      const antes = r.get(j.nacionalidade);
      if (!antes || j.forca > antes.forca || (j.forca === antes.forca && j.id < antes.id))
        r.set(j.nacionalidade, j);
    }
  return r;
}

/** Fecha a votação: os votos de todos, o resultado, o técnico e a revelação do ano. */
function apurar(c: Carreira, mundo: Mundo, edicao: EdicaoDoMundo, data: string): MelhorDoMundo {
  const rng = new Rng(`${c.semente}:melhor-do-mundo:${edicao.ano}`);
  const trinta = edicao.listas[2]?.jogadores ?? [];
  const notas = new Map(notasDoAno(c, mundo, edicao.ano).map((x) => [x.jogador, x.nota]));
  const nota = (x: Premiado) => notas.get(x.jogador) ?? x.nota;
  const nacionalidade = (id: string) => mundo.jogador(id)?.nacionalidade;
  // Votam as seleções dos 100 indicados (as que mais têm indicados primeiro).
  const contagem = new Map<string, number>();
  for (const x of edicao.listas[0]?.jogadores ?? []) {
    const n = nacionalidade(x.jogador);
    if (n) contagem.set(n, (contagem.get(n) ?? 0) + 1);
  }
  const paises = [...contagem.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, SELECOES_QUE_VOTAM)
    .map(([p]) => p);
  const dosCapitaes = capitaes(mundo, new Set(paises));
  const escolher = (proibidos: (id: string) => boolean): string[] =>
    trinta
      .filter((x) => !proibidos(x.jogador))
      .map((x) => ({ id: x.jogador, v: nota(x) + (rng.next() + rng.next() - 1) * 2.4 }))
      .sort((a, b) => b.v - a.v)
      .slice(0, 3)
      .map((x) => x.id);
  const votos: VotoDoMundo[] = [];
  for (const pais of paises) {
    const grupo = mundo.pais(pais)?.grupoNomes ?? "en";
    const tecnico =
      tecnicoRealDaSelecao(mundo, pais)?.nome ??
      gerarNome(new Rng(`${c.semente}:tecnico-selecao:${pais}`), grupo).nomeCompleto;
    const compatriota = (id: string) => nacionalidade(id) === pais;
    votos.push({ nome: tecnico, papel: "tecnico", pais, votos: escolher(compatriota) });
    const capitao = dosCapitaes.get(pais);
    if (capitao)
      votos.push({
        nome: capitao.nome,
        papel: "capitao",
        pais,
        votos: escolher((id) => compatriota(id) || id === capitao.id),
      });
  }
  // O técnico humano (se votou) e o capitão do time dele.
  if (edicao.voto?.length === 3)
    votos.push({ nome: c.tecnico, papel: "tecnico", humano: true, votos: [...edicao.voto] });
  const capitaoDoTime = c.capitao ? mundo.jogador(c.capitao) : undefined;
  if (capitaoDoTime && capitaoDoTime.clube === c.clube)
    votos.push({
      nome: capitaoDoTime.nome,
      papel: "capitao",
      votos: escolher((id) => id === capitaoDoTime.id),
    });
  const pontos: Record<string, number> = {};
  for (const v of votos)
    v.votos.forEach((id, k) => {
      pontos[id] = (pontos[id] ?? 0) + (PONTOS_DO_VOTO[k] ?? 0);
    });
  const maximo = Math.max(1, ...Object.values(pontos));
  const ranking = trinta
    .map((x) => ({
      ...x,
      nota: Math.round((nota(x) + (PESO_DOS_VOTOS * (pontos[x.jogador] ?? 0)) / maximo) * 10) / 10,
    }))
    .sort((a, b) => b.nota - a.nota || a.jogador.localeCompare(b.jogador));
  // Técnico do ano: entre os técnicos da temporada das ligas, pela força da liga, o título e as
  // conquistas continentais e mundiais do clube. Revelação do ano: entre as revelações das ligas.
  const doAno = (c.premios?.ligas ?? []).filter((p) => anoDoPremio(p.data) === edicao.ano);
  const titulos = titulosDoAno(historicoComAnteriores(c, mundo), mundo, edicao.ano);
  let tecnico: MelhorDoMundo["tecnico"];
  let melhorTecnico = -Infinity;
  let revelacao: Premiado | undefined;
  let melhorRevelacao = -Infinity;
  for (const p of doAno) {
    if (p.tecnico) {
      const v =
        (p.forcaDaLiga - 60) * 0.5 +
        (p.tabela[0] === p.tecnico.clube ? 3 : 0) +
        (titulos.clubes.get(p.tecnico.clube) ?? 0) * 2;
      if (v > melhorTecnico) {
        melhorTecnico = v;
        tecnico = p.tecnico;
      }
    }
    if (p.revelacao) {
      const v = p.revelacao.nota + (p.forcaDaLiga - 70) * 0.6;
      if (v > melhorRevelacao) {
        melhorRevelacao = v;
        revelacao = p.revelacao;
      }
    }
  }
  // Na edição real, o técnico e a revelação são os de verdade.
  const real = edicaoReal(mundo, edicao.ano);
  if (real?.tecnico)
    tecnico = { clube: real.tecnico.clube ?? "", nome: real.tecnico.nome, humano: false };
  const revelacaoReal = real?.revelacao ? mundo.jogador(real.revelacao) : undefined;
  if (revelacaoReal)
    revelacao = {
      jogador: revelacaoReal.id,
      nome: revelacaoReal.nome,
      clube: revelacaoReal.clube ?? "",
      posicao: revelacaoReal.posicao,
      nota: 0,
    };
  return {
    ano: edicao.ano,
    data,
    ranking,
    pontos,
    votos,
    ...(tecnico ? { tecnico } : {}),
    ...(revelacao ? { revelacao } : {}),
  };
}

/** A lista que vaza antes da cerimônia: certa, com as posições trocadas, com nomes trocados ou errada. */
function listaVazada(
  c: Carreira,
  apuracao: MelhorDoMundo,
): { veiculo: string; jogadores: string[] } {
  const rng = new Rng(`${c.semente}:lista-vazada:${apuracao.ano}`);
  const veiculo = VEICULOS[rng.int(0, VEICULOS.length - 1)] ?? VEICULOS[0]!;
  const ids = apuracao.ranking.map((x) => x.jogador);
  const dez = ids.slice(0, 10);
  const resto = ids.slice(10);
  const embaralhar = (lista: string[]) => {
    const r = [...lista];
    for (let i = r.length - 1; i > 0; i--) {
      const k = rng.int(0, i);
      [r[i], r[k]] = [r[k]!, r[i]!];
    }
    return r;
  };
  const sorte = rng.next();
  let jogadores: string[];
  if (sorte < 0.25) jogadores = dez;
  else if (sorte < 0.6) {
    // Os 10 certos, com algumas posições trocadas (o primeiro pode ou não estar certo).
    jogadores = [...dez];
    for (let n = 0; n < 3; n++) {
      const a = rng.int(0, 9);
      const b = rng.int(0, 9);
      [jogadores[a], jogadores[b]] = [jogadores[b]!, jogadores[a]!];
    }
  } else if (sorte < 0.85) {
    // Dois ou três nomes de fora dos 10 no lugar de alguns de baixo.
    jogadores = [...dez];
    const trocas = rng.int(2, 3);
    const de = embaralhar(resto);
    for (let n = 0; n < trocas && de[n]; n++) jogadores[9 - n * 2] = de[n]!;
  } else jogadores = embaralhar(ids).slice(0, 10);
  return { veiculo, jogadores };
}

/**
 * O dia do melhor do mundo: solta as listas, fecha a votação, vaza a lista e faz a cerimônia.
 * `evento` diz que saiu algo com tela própria (lista, finalistas, boato, cerimônia): o avanço para.
 */
export function diaDoMelhorDoMundo(
  c: Carreira,
  mundo: Mundo,
  data: string,
): { carreira: Carreira; noticias: Noticia[]; evento: boolean } {
  const nada = { carreira: c, noticias: [], evento: false };
  const dia = data.slice(5);
  const etapa = LISTAS_DO_MUNDO.findIndex((l) => l.dia === dia);
  const fecha = dia === FECHA_A_VOTACAO;
  const vaza = dia === VAZA_A_LISTA;
  const cerimonia = dia === DIA_DA_CERIMONIA;
  if (etapa < 0 && !fecha && !vaza && !cerimonia) return nada;
  // Todas as etapas caem de agosto a outubro do ano da edição. Sem premiados na temporada (a
  // carreira começou no meio dela e o banco não traz a edição real), as listas saem vazias e nada
  // acontece.
  const ano = Number(data.slice(0, 4));
  if (c.premios?.mundo.some((x) => x.ano === ano)) return nada;
  const noticias: Noticia[] = [];
  const nomes = (lista: readonly Premiado[]) => lista.map((x) => x.nome).join(", ");
  const meus = (lista: readonly Premiado[]) =>
    lista.filter((x) => mundo.jogador(x.jogador)?.clube === c.clube);

  if (etapa >= 0) {
    const edicao = edicaoAte(c, mundo, ano, etapa, data);
    const lista = edicao.listas[etapa]?.jogadores ?? [];
    if (!lista.length) return nada;
    const tamanho = LISTAS_DO_MUNDO[etapa]!.tamanho;
    noticias.push({
      data,
      tipo: "carreira",
      ...(etapa === 0
        ? marcar("Melhor do mundo de {ano}: saiu a lista dos {n} indicados.", {
            ano,
            n: lista.length,
          })
        : marcar(
            "Melhor do mundo de {ano}: a lista caiu para {n}. {primeiros} seguem na disputa.",
            {
              ano,
              n: lista.length,
              primeiros: nomes(lista.slice(0, 3)),
            },
          )),
    });
    const doTime = meus(lista);
    if (doTime.length)
      noticias.push({
        data,
        tipo: "elenco",
        ...marcar("Do seu elenco entre os {n} do melhor do mundo: {jogadores}.", {
          n: lista.length,
          jogadores: nomes(doTime),
        }),
      });
    if (tamanho === 30)
      noticias.push({
        data,
        tipo: "carreira",
        ...marcar(
          "Votação aberta: como técnico, você vota no seu top 3 do melhor do mundo até {data} (Prêmios).",
          { data: `05/10/${ano}` },
        ),
      });
    const comLista = comMoral(
      comEdicao(c, edicao),
      doTime.map((x) => x.jogador),
      LISTAS_DO_MUNDO[etapa]!.moral,
    );
    return { carreira: comLista, noticias, evento: true };
  }

  const edicao = edicaoAte(c, mundo, ano, 2, data);
  if (!edicao.listas[2]?.jogadores.length) return nada;

  if (fecha && !edicao.apuracao) {
    const apuracao = apurar(c, mundo, edicao, data);
    const finalistas = apuracao.ranking.slice(0, FINALISTAS);
    // Os finalistas aparecem em ordem alfabética: a ordem só sai na cerimônia.
    const emOrdem = [...finalistas].sort((a, b) => a.nome.localeCompare(b.nome));
    const nova: EdicaoDoMundo = {
      ...edicao,
      apuracao,
      listas: [...edicao.listas, { tamanho: FINALISTAS, data, jogadores: emOrdem }],
    };
    noticias.push({
      data,
      tipo: "carreira",
      ...marcar("Fechou a votação do melhor do mundo de {ano}. Os finalistas: {jogadores}.", {
        ano,
        jogadores: nomes(emOrdem),
      }),
    });
    const doTime = meus(finalistas);
    if (doTime.length)
      noticias.push({
        data,
        tipo: "elenco",
        ...marcar("{jogadores} entre os finalistas do melhor do mundo!", {
          jogadores: nomes(doTime),
        }),
      });
    return {
      carreira: comMoral(
        comEdicao(c, nova),
        doTime.map((x) => x.jogador),
        4,
      ),
      noticias,
      evento: true,
    };
  }

  if (vaza && edicao.apuracao && !edicao.vazada) {
    const { veiculo, jogadores } = listaVazada(c, edicao.apuracao);
    const nome = (id: string) => mundo.jogador(id)?.nome ?? id;
    noticias.push({
      data,
      tipo: "carreira",
      ...marcar(
        "Vazou? O {veiculo} diz ter a ordem do melhor do mundo de {ano}: 1º {primeiro}, 2º {segundo}, 3º {terceiro}. A lista toda está em Prêmios.",
        {
          veiculo,
          ano,
          primeiro: nome(jogadores[0] ?? ""),
          segundo: nome(jogadores[1] ?? ""),
          terceiro: nome(jogadores[2] ?? ""),
        },
      ),
    });
    return {
      carreira: comEdicao(c, { ...edicao, vazada: { data, veiculo, jogadores } }),
      noticias,
      evento: true,
    };
  }

  if (cerimonia && edicao.apuracao && !edicao.cerimonia) {
    const resultado: MelhorDoMundo = { ...edicao.apuracao, data };
    const melhor = resultado.ranking[0];
    if (!melhor) return nada;
    const premios: Premios = c.premios ?? { ligas: [], mundo: [] };
    let r: Carreira = {
      ...c,
      premios: {
        ...premios,
        mundo: [resultado, ...premios.mundo].slice(0, 30),
        edicao: { ...edicao, cerimonia: { data, vista: false } },
      },
    };
    noticias.push({
      data,
      tipo: "carreira",
      ...marcar("Melhor do mundo de {ano}: {jogador} ({clube}).", {
        ano,
        jogador: melhor.nome,
        clube: nomeDoClube(mundo, melhor.clube),
      }),
    });
    const dez = resultado.ranking.slice(0, 10);
    const doTime = meus(dez);
    if (doTime.length)
      noticias.push({
        data,
        tipo: "elenco",
        ...marcar("Entre os 10 melhores do mundo de {ano}: {jogadores}.", {
          ano,
          jogadores: nomes(doTime),
        }),
      });
    r = comMoral(
      r,
      doTime.map((x) => x.jogador),
      8,
    );
    if (resultado.tecnico)
      noticias.push({
        data,
        tipo: "carreira",
        ...(resultado.tecnico.humano
          ? marcar("Você é o técnico do ano de {ano}!", { ano })
          : marcar("Técnico do ano de {ano}: {tecnico} ({clube}).", {
              ano,
              tecnico: resultado.tecnico.nome,
              clube: nomeDoClube(mundo, resultado.tecnico.clube),
            })),
      });
    if (resultado.tecnico?.humano) r = mexerNaReputacao(r, mundo, 5, data);
    if (resultado.revelacao)
      noticias.push({
        data,
        tipo: "carreira",
        ...marcar("Revelação do ano de {ano}: {jogador} ({clube}).", {
          ano,
          jogador: resultado.revelacao.nome,
          clube: nomeDoClube(mundo, resultado.revelacao.clube),
        }),
      });
    return { carreira: r, noticias, evento: true };
  }
  return nada;
}
