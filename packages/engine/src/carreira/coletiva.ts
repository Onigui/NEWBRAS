/**
 * Coletiva de imprensa (17f): no lugar de uma pergunta só, a sala de imprensa com três perguntas
 * em sequência, de repórteres de veículos fictícios. A primeira é a de sempre (o tom antes do jogo
 * grande; a reação ao resultado depois); as outras saem do momento do clube: desfalques, o craque
 * do adversário, a sequência de resultados, o destaque do jogo, a pressão da diretoria e o
 * próximo jogo.
 *
 * Nenhuma resposta é ilógica: só se culpa a arbitragem quando houve expulsão nossa ou pênalti
 * contra; só se fala de desfalque quando alguém importante está fora; o elogio vai para quem foi
 * bem e a cobrança, para quem foi mal ou foi expulso. As respostas mexem na moral do time (e do
 * jogador citado), na torcida e na diretoria; o tom de antes do jogo ainda pesa no resultado.
 */
import { marcar } from "@newbras/textos";
import { gerarNome } from "../gerador/nomes";
import { lesionado } from "../elenco/lesoes";
import type { ResultadoPartida } from "../partida/tipos";
import { Rng } from "../rng";
import type { Carreira, Compromisso, Mundo } from "./carreira";
import { agendaCompleta, suspensosNaCompeticao } from "./carreira";
import { VEICULOS } from "./imprensa";

export type TemaDaPergunta =
  | "jogo"
  | "resultado"
  | "desfalques"
  | "craque"
  | "sequencia"
  | "destaque"
  | "cargo"
  | "torcida"
  | "proximo";

export type RespostaDaColetiva =
  // O tom antes do jogo grande (vale também para o resultado).
  | "confiante"
  | "cauteloso"
  | "provocador"
  // A reação ao resultado.
  | "elogiar-time"
  | "pes-no-chao"
  | "assumir-culpa"
  | "cobrar-elenco"
  | "culpar-arbitragem"
  // Desfalques e o craque do adversário.
  | "temos-elenco"
  | "vai-fazer-falta"
  | "respeito-craque"
  | "temos-um-plano"
  // A sequência.
  | "grupo-merece"
  | "nada-ganho"
  | "confio-no-grupo"
  | "vamos-corrigir"
  | "cobrar-mais"
  // O destaque do jogo.
  | "elogiar-jogador"
  | "merito-do-grupo"
  | "defender-jogador"
  | "conversar-com-ele"
  | "ele-errou"
  // A diretoria e o próximo jogo.
  | "confio-no-trabalho"
  | "diretoria-decide"
  | "foco-no-proximo"
  | "jogo-a-jogo"
  // A torcida.
  | "dedicar-a-torcida"
  | "pedir-apoio"
  | "torcida-tem-razao";

export interface PerguntaDaColetiva {
  tema: TemaDaPergunta;
  /** Texto marcado (traduzido ao mostrar). */
  texto: string;
  params?: Readonly<Record<string, string | number>>;
  opcoes: readonly RespostaDaColetiva[];
  /** A resposta de quem pula a coletiva (a mais neutra). */
  neutra: RespostaDaColetiva;
  reporter: string;
  veiculo: string;
  /** Jogador de quem a pergunta fala (para a moral dele). */
  jogador?: string;
}

/** O efeito de cada resposta: moral do time, do jogador citado, torcida e diretoria. */
export interface EfeitoDaResposta {
  moral?: number;
  jogador?: number;
  torcida?: number;
  diretoria?: number;
}

export const EFEITO_DA_RESPOSTA: Readonly<Record<RespostaDaColetiva, EfeitoDaResposta>> = {
  confiante: { moral: 3 },
  cauteloso: { moral: 1 },
  provocador: { moral: 4 },
  "elogiar-time": { moral: 3 },
  "pes-no-chao": { moral: 1, torcida: 1, diretoria: 1 },
  "assumir-culpa": { moral: 3, torcida: 1, diretoria: -1 },
  "cobrar-elenco": { moral: -4, torcida: 2, diretoria: 1 },
  "culpar-arbitragem": { moral: 1, torcida: 2, diretoria: -2 },
  "temos-elenco": { moral: 1 },
  "vai-fazer-falta": { moral: -1, torcida: 1 },
  "respeito-craque": {},
  "temos-um-plano": { moral: 1 },
  "grupo-merece": { moral: 2 },
  "nada-ganho": { diretoria: 1 },
  "confio-no-grupo": { moral: 2, torcida: -1 },
  "vamos-corrigir": { diretoria: 1 },
  "cobrar-mais": { moral: -2, torcida: 2 },
  "elogiar-jogador": { jogador: 6 },
  "merito-do-grupo": { moral: 1, jogador: 1 },
  "defender-jogador": { jogador: 5, torcida: -1 },
  "conversar-com-ele": { moral: 1 },
  "ele-errou": { jogador: -8, torcida: 1, moral: -1 },
  "confio-no-trabalho": { moral: 1 },
  "diretoria-decide": { diretoria: 2, moral: -1 },
  "foco-no-proximo": { moral: 1 },
  "jogo-a-jogo": { diretoria: 1 },
  "dedicar-a-torcida": { torcida: 2 },
  "pedir-apoio": { moral: 1, torcida: 1 },
  "torcida-tem-razao": { torcida: 2, moral: -1 },
};

const nome = (mundo: Mundo, id: string) => mundo.jogador(id)?.nome ?? id;
const clube = (mundo: Mundo, id: string) => mundo.clube(id)?.nomeCurto ?? id;

/** Saldo dos últimos jogos oficiais (do mais recente para trás), sem contar o jogo `fora`. */
function ultimosSaldos(c: Carreira, ate: string, fora?: string): number[] {
  return agendaCompleta(c)
    .filter(
      (x) => x.tipo === "oficial" && !x.selecao && x.resultado && x.data <= ate && x.id !== fora,
    )
    .sort((a, b) => (a.data < b.data ? 1 : a.data > b.data ? -1 : 0))
    .map((x) => {
      const [casa, fora] = x.resultado!.placar;
      return x.mando === "casa" ? casa - fora : fora - casa;
    });
}

/** A sequência atual: vitórias seguidas (positivo) ou jogos sem vencer (negativo). */
function sequencia(saldos: readonly number[]): number {
  if (!saldos.length) return 0;
  let n = 0;
  if ((saldos[0] ?? 0) > 0) {
    for (const s of saldos)
      if (s > 0) n++;
      else break;
    return n;
  }
  for (const s of saldos)
    if (s <= 0) n--;
    else break;
  return n;
}

/** Repórteres e veículos de cada pergunta (sempre os mesmos para a mesma coletiva). */
function quemPergunta(c: Carreira, mundo: Mundo, id: string, k: number) {
  const rng = new Rng(`${c.semente}:coletiva:${id}:${k}`);
  const pais = mundo.clube(c.clube)?.pais ?? "BRA";
  const grupo = mundo.pais(pais)?.grupoNomes ?? "pt";
  return {
    reporter: gerarNome(rng, grupo).nomeCompleto,
    veiculo: VEICULOS[rng.int(0, VEICULOS.length - 1)] ?? VEICULOS[0]!,
    variante: rng.int(0, 1),
  };
}

type SemQuem = Omit<PerguntaDaColetiva, "reporter" | "veiculo">;

/** Os titulares mais importantes (os 11 mais fortes do elenco). */
function principais(c: Carreira, mundo: Mundo) {
  return [...mundo.elenco(c.clube)].sort((a, b) => b.forca - a.forca).slice(0, 11);
}

/** Pergunta sobre a sequência, se houver uma de 3 jogos ou mais (com o saldo do jogo de agora). */
function perguntaDaSequencia(
  c: Carreira,
  x: Compromisso,
  v: number,
  saldoDeAgora?: number,
): SemQuem | null {
  const anteriores = ultimosSaldos(c, x.data, x.id);
  const n = sequencia(saldoDeAgora === undefined ? anteriores : [saldoDeAgora, ...anteriores]);
  if (n >= 3)
    return {
      tema: "sequencia",
      ...(v
        ? marcar("O time vive uma ótima fase, com {n} vitórias seguidas. Qual é o segredo?", { n })
        : marcar("São {n} vitórias seguidas. O que explica essa fase?", { n })),
      opcoes: ["grupo-merece", "nada-ganho"],
      neutra: "nada-ganho",
    };
  if (n <= -3)
    return {
      tema: "sequencia",
      ...(v
        ? marcar("O time não vence há {n} jogos. Como sair dessa?", { n: -n })
        : marcar("São {n} jogos sem vencer. A situação preocupa?", { n: -n })),
      opcoes: ["confio-no-grupo", "vamos-corrigir", "cobrar-mais"],
      neutra: "vamos-corrigir",
    };
  return null;
}

/** Pergunta sobre o próximo jogo (serve em qualquer momento). */
function perguntaDoProximo(c: Carreira, mundo: Mundo, depoisDe: string): SemQuem {
  const prox = agendaCompleta(c)
    .filter((x) => x.data > depoisDe && !x.resultado && !x.selecao)
    .sort((a, b) => (a.data < b.data ? -1 : 1))[0];
  return {
    tema: "proximo",
    ...(prox
      ? marcar("O próximo jogo é contra o {adversario}. O que você espera?", {
          adversario: clube(mundo, prox.adversario),
        })
      : marcar("O que o torcedor pode esperar do time daqui para frente?", {})),
    opcoes: ["foco-no-proximo", "jogo-a-jogo"],
    neutra: "jogo-a-jogo",
  };
}

function comQuem(c: Carreira, mundo: Mundo, id: string, lista: SemQuem[]): PerguntaDaColetiva[] {
  return lista.slice(0, 3).map((p, k) => {
    const { reporter, veiculo } = quemPergunta(c, mundo, id, k);
    return { ...p, reporter, veiculo };
  });
}

/**
 * Coletiva antes do jogo grande: o tom (clássico, mata-mata ou adversário favorito) e duas
 * perguntas do momento (desfalques, o craque do adversário, a sequência ou o próximo jogo).
 */
export function coletivaAntes(
  c: Carreira,
  mundo: Mundo,
  x: Compromisso,
  id: string,
): PerguntaDaColetiva[] {
  const v = quemPergunta(c, mundo, id, 9).variante;
  const nosso = mundo.clube(c.clube);
  const adv = mundo.clube(x.adversario);
  const adversario = clube(mundo, x.adversario);
  const classico =
    !!nosso &&
    !!adv &&
    ((nosso.rivais ?? []).includes(adv.id) || (adv.rivais ?? []).includes(nosso.id));
  const favorito = !!nosso && !!adv && adv.nivel >= nosso.nivel + 8;
  const lista: SemQuem[] = [
    {
      tema: "jogo",
      ...(classico
        ? v
          ? marcar("Semana de clássico: o que esperar do jogo contra o {adversario}?", {
              adversario,
            })
          : marcar("É clássico contra o {adversario}. Como o time chega para esse jogo?", {
              adversario,
            })
        : favorito
          ? v
            ? marcar("Muitos apontam o {adversario} como favorito. O que você responde?", {
                adversario,
              })
            : marcar("O {adversario} é mais forte no papel. Como enfrentar esse time?", {
                adversario,
              })
          : v
            ? marcar("É decisão contra o {adversario}. Como o time se preparou?", { adversario })
            : marcar("Jogo grande contra o {adversario}. Dá para sair com a vitória?", {
                adversario,
              })),
      opcoes: ["confiante", "cauteloso", "provocador"],
      neutra: "cauteloso",
    },
  ];
  // Desfalques: algum dos 11 mais fortes lesionado ou suspenso.
  const suspensos = suspensosNaCompeticao(c, x.competicao);
  const fora = principais(c, mundo).filter(
    (j) => suspensos.has(j.id) || lesionado(c.jogadores[j.id], x.data),
  );
  if (fora[0])
    lista.push({
      tema: "desfalques",
      ...(fora.length > 1
        ? marcar("{jogador} e mais {n} estão fora. Como o time vai se virar sem eles?", {
            jogador: fora[0].nome,
            n: fora.length - 1,
          })
        : marcar("{jogador} está fora deste jogo. Como substituir um jogador tão importante?", {
            jogador: fora[0].nome,
          })),
      opcoes: ["temos-elenco", "vai-fazer-falta"],
      neutra: "temos-elenco",
    });
  const seq = perguntaDaSequencia(c, x, v);
  if (seq) lista.push(seq);
  // O craque do adversário.
  const craque = [...mundo.elenco(x.adversario)].sort((a, b) => b.forca - a.forca)[0];
  if (craque && lista.length < 3)
    lista.push({
      tema: "craque",
      ...marcar("{jogador} é a grande ameaça do {adversario}. Tem um plano para pará-lo?", {
        jogador: craque.nome,
        adversario,
      }),
      opcoes: ["temos-um-plano", "respeito-craque"],
      neutra: "respeito-craque",
    });
  if (lista.length < 3) lista.push(perguntaDoProximo(c, mundo, x.data));
  return comQuem(c, mundo, id, lista);
}

/**
 * Coletiva depois do jogo: a reação ao resultado, o destaque (quem foi bem na vitória; o expulso ou
 * quem foi mal na derrota) e a pressão da diretoria, a sequência ou o próximo jogo.
 */
export function coletivaDepois(
  c: Carreira,
  mundo: Mundo,
  x: Compromisso,
  r: ResultadoPartida,
  id: string,
): PerguntaDaColetiva[] {
  const v = quemPergunta(c, mundo, id, 9).variante;
  const lado = x.mando === "casa" ? "casa" : "fora";
  const pro = lado === "casa" ? r.placar[0] : r.placar[1];
  const contra = lado === "casa" ? r.placar[1] : r.placar[0];
  const venceu = pro > contra;
  const adversario = clube(mundo, x.adversario);
  const nossos = r.jogadores.filter((e) => e.time === lado && e.minutos >= 30);
  const expulsos = new Set(
    r.eventos.filter((e) => e.tipo === "cartao-vermelho" && e.time === lado).map((e) => e.jogador),
  );
  // Arbitragem só entra quando houve lance para reclamar: expulsão nossa ou pênalti contra.
  const reclamavel =
    expulsos.size > 0 ||
    r.eventos.some((e) => e.tipo === "penalti" && e.time !== lado && e.periodo !== 5);
  const lista: SemQuem[] = [
    venceu
      ? {
          tema: "resultado",
          ...(v
            ? marcar(
                "Que jogo! {pro} a {contra} em cima do {adversario}. Qual foi a chave da vitória?",
                {
                  pro,
                  contra,
                  adversario,
                },
              )
            : marcar("Vitória por {pro} a {contra} sobre o {adversario}. O que achou?", {
                pro,
                contra,
                adversario,
              })),
          opcoes: ["elogiar-time", "pes-no-chao"],
          neutra: "pes-no-chao",
        }
      : {
          tema: "resultado",
          ...(v
            ? marcar("O {adversario} venceu por {contra} a {pro}. Como explicar esse resultado?", {
                pro,
                contra,
                adversario,
              })
            : marcar("Derrota por {contra} a {pro} para o {adversario}. O que deu errado?", {
                pro,
                contra,
                adversario,
              })),
          opcoes: reclamavel
            ? ["assumir-culpa", "cobrar-elenco", "culpar-arbitragem"]
            : ["assumir-culpa", "cobrar-elenco"],
          neutra: "assumir-culpa",
        },
  ];
  // O destaque do jogo.
  const porNota = [...nossos].sort((a, b) => b.nota - a.nota || a.id.localeCompare(b.id));
  const melhor = porNota[0];
  const pior = porNota[porNota.length - 1];
  const expulso = [...expulsos].find((id): id is string => !!id);
  if (venceu && melhor && melhor.nota >= 7.5)
    lista.push({
      tema: "destaque",
      ...marcar("{jogador} foi o melhor em campo. Merece um elogio especial?", {
        jogador: nome(mundo, melhor.id),
      }),
      opcoes: ["elogiar-jogador", "merito-do-grupo"],
      neutra: "merito-do-grupo",
      jogador: melhor.id,
    });
  else if (!venceu && expulso)
    lista.push({
      tema: "destaque",
      ...marcar("{jogador} foi expulso e complicou o jogo. Como você vê a atitude dele?", {
        jogador: nome(mundo, expulso),
      }),
      opcoes: ["defender-jogador", "conversar-com-ele", "ele-errou"],
      neutra: "conversar-com-ele",
      jogador: expulso,
    });
  else if (!venceu && pior && pior.nota <= 5.5)
    lista.push({
      tema: "destaque",
      ...marcar("{jogador} teve uma tarde difícil. Ele segue com a sua confiança?", {
        jogador: nome(mundo, pior.id),
      }),
      opcoes: ["defender-jogador", "conversar-com-ele", "ele-errou"],
      neutra: "conversar-com-ele",
      jogador: pior.id,
    });
  // A pressão da diretoria (derrota com a confiança baixa).
  if (!venceu && (c.diretoria?.confianca ?? 60) < 40)
    lista.push({
      tema: "cargo",
      ...marcar("A diretoria anda insatisfeita. Você teme pelo cargo?", {}),
      opcoes: ["confio-no-trabalho", "diretoria-decide"],
      neutra: "confio-no-trabalho",
    });
  const seq = perguntaDaSequencia(c, x, v, pro - contra);
  if (seq && lista.length < 3) lista.push(seq);
  // A torcida: festa na vitória, bronca na derrota.
  if (lista.length < 3)
    lista.push(
      venceu
        ? {
            tema: "torcida",
            ...marcar("A torcida fez festa hoje. Tem um recado para ela?", {}),
            opcoes: ["dedicar-a-torcida", "foco-no-proximo"],
            neutra: "foco-no-proximo",
          }
        : {
            tema: "torcida",
            ...marcar("A torcida saiu na bronca. O que você diz a ela?", {}),
            opcoes: ["pedir-apoio", "torcida-tem-razao"],
            neutra: "pedir-apoio",
          },
    );
  if (lista.length < 3) lista.push(perguntaDoProximo(c, mundo, x.data));
  return comQuem(c, mundo, id, lista);
}

/** O efeito somado de uma coletiva respondida (para o resumo da cena). */
export function efeitoDaColetiva(
  perguntas: readonly PerguntaDaColetiva[],
  respostas: readonly RespostaDaColetiva[],
): Required<EfeitoDaResposta> & { jogadores: Record<string, number> } {
  const r = {
    moral: 0,
    jogador: 0,
    torcida: 0,
    diretoria: 0,
    jogadores: {} as Record<string, number>,
  };
  perguntas.forEach((p, k) => {
    const resp = respostas[k];
    if (!resp || !p.opcoes.includes(resp)) return;
    const e = EFEITO_DA_RESPOSTA[resp];
    r.moral += e.moral ?? 0;
    r.torcida += e.torcida ?? 0;
    r.diretoria += e.diretoria ?? 0;
    if (e.jogador && p.jogador) {
      r.jogadores[p.jogador] = (r.jogadores[p.jogador] ?? 0) + e.jogador;
      r.jogador += e.jogador;
    }
  });
  return r;
}
