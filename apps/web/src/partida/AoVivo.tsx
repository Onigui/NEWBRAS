/**
 * Tela de partida (Fase 7, reorganizada no Lote 2): na primeira linha o placar à esquerda e os
 * controles à direita; embaixo, uma área só com abas que ocupam todo o espaço: Ao vivo (o campo,
 * a que sempre abre), Time (formação e trocas), Instruções, Jogo (lance a lance, estatísticas e
 * notas) e Rodada (plantão, jogos do dia e tabela ao vivo). Sair do Ao vivo pausa o jogo, e voltar
 * continua (se ele estava rodando).
 */
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { camisasDoClube, corDeTexto, DADOS_ESPECIALIDADE, type Clube } from "@newbras/data";
import {
  escalaDoFormato,
  rotuloMinuto,
  textoDoEvento,
  type Evento,
  type LadoCampo,
  type OpcoesPartida,
  type ResultadoPartida,
  type TimePartida,
} from "@newbras/engine";
import { COR_DO_NIVEL } from "../components/EditorFormacao";
import {
  mudarPreferencias,
  usePreferencias,
  type CameraDa25D,
  type VisaoDaPartida,
} from "../opcoes/preferencias";
import type { PropsDoCampo3D } from "../partida3d/Campo3D";
import { Campo25D } from "./Campo25D";

import { aquecerFolhas } from "./sprites";
import type { TipoDeCena } from "./cenas25d";
import { Escudo } from "../components/Escudo";
import { Botao, estiloCampo } from "../editor/ui";
import { Comando } from "./Comando";
import { MiniCampo, type CorTime } from "./MiniCampo";
import { NotasAoVivo } from "./NotasAoVivo";
import { Estatisticas, LanceALance, Notas, PRINCIPAIS } from "./Resumo";
import { Mapas } from "./Mapas";

import { useSonsDaPartida } from "../sons/useSonsDaPartida";
import { DisputaDePenaltis } from "./DisputaDePenaltis";
import { Placas } from "./Placas";
import {
  NOME_EXIBICAO,
  NOME_VELOCIDADE,
  usePartidaAoVivo,
  type Exibicao,
  type Velocidade,
  type ControleAoVivo,
} from "./usePartidaAoVivo";
import { t } from "@newbras/textos";

const ROTULO_DESTAQUE: Partial<Record<Evento["tipo"], string>> = {
  gol: "GOL!",
  "gol-contra": t("GOL CONTRA"),
  penalti: t("PÊNALTI!"),
  "penalti-perdido": "PERDEU!",
  "chute-trave": t("NA TRAVE!"),
  defesa: "DEFENDEU!",
  "cartao-vermelho": "EXPULSO!",
  lesao: t("LESÃO"),
};

/** O 3D só baixa quando alguém escolhe essa visão. */
const Campo3D = lazy(() => import("../partida3d/Campo3D"));

/** Sub-abas da Rodada: gols saindo nos outros jogos, placares do dia e a tabela ao vivo. */
export type AbaDoPlantao = "plantao" | "jogos" | "tabela";
const NOME_ABA_DA_RODADA: Record<AbaDoPlantao, string> = {
  plantao: t("Plantão"),
  jogos: t("Jogos do dia"),
  tabela: t("Tabela ao vivo"),
};
type AbaPrincipal = "aovivo" | "time" | "instrucoes" | "jogo" | "rodada";
const NOME_ABA: Record<AbaPrincipal, string> = {
  aovivo: t("Ao vivo"),
  time: t("Time"),
  instrucoes: t("Instruções"),
  jogo: t("Jogo"),
  rodada: t("Rodada"),
};
type AbaDoJogo = "lances" | "estatisticas" | "notas" | "mapas";

interface Props {
  opcoes: OpcoesPartida;
  clubes: Record<LadoCampo, Clube | undefined>;
  /** Lado comandado pelo humano (pode trocar e dar instruções); null = só assistir. */
  humano: LadoCampo | null;
  onNovo: () => void;
  /** Texto do botão do fim de jogo (padrão: "Novo jogo"). */
  rotuloNovo?: string;
  /** Chamado uma vez, quando o jogo termina (a carreira lança o resultado). */
  onTerminou?: (resultado: ResultadoPartida) => void;
  /** Abas ao lado do jogo que acompanham o relógio (o plantão de gols da carreira). */
  plantao?: {
    abas: readonly AbaDoPlantao[];
    render: (
      agora: { minuto: number; placar: [number, number]; fim: boolean },
      aba: AbaDoPlantao,
    ) => ReactNode;
    /** Uma linha para a faixa embaixo do campo (o último gol dos outros jogos). */
    faixa?: (agora: { minuto: number; placar: [number, number]; fim: boolean }) => ReactNode;
  };
  /** Parada até virar falso (a entrada do jogo grande está na tela). */
  espera?: boolean;
  /** Aba Histórico do popup do jogador (na carreira). */
  historicoDe?: (id: string) => ReactNode;
}

/** Cores dos times no mini-campo; se as camisas titulares forem parecidas, o visitante usa a reserva. */
function coresDosTimes(
  casa: Clube | undefined,
  fora: Clube | undefined,
): Record<LadoCampo, CorTime> {
  const cor = (c: Clube | undefined, i: number) => {
    const camisa = c ? (camisasDoClube(c)[i] ?? camisasDoClube(c)[0]) : undefined;
    const fundo = camisa?.cor1 ?? (i ? "#f1f4ec" : "#f4c430");
    return {
      fundo,
      texto: corDeTexto(fundo),
      ...(camisa?.cor2 ? { calcao: camisa.cor2 } : {}),
      ...(camisa ? { padrao: camisa.padrao } : {}),
    };
  };
  const a = cor(casa, 0);
  let b = cor(fora, 0);
  if (distanciaDeCor(a.fundo, b.fundo) < 120) b = cor(fora, 1);
  if (distanciaDeCor(a.fundo, b.fundo) < 120) b = { fundo: "#f1f4ec", texto: "#111111" };
  return { casa: a, fora: b };
}

function distanciaDeCor(a: string, b: string): number {
  const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) || 0);
  const [r1, g1, b1] = rgb(a) as [number, number, number];
  const [r2, g2, b2] = rgb(b) as [number, number, number];
  return Math.hypot(r1 - r2, g1 - g2, b1 - b2);
}

export function AoVivo({
  opcoes,
  clubes,
  humano,
  onNovo,
  rotuloNovo,
  onTerminou,
  plantao,
  espera = false,
  historicoDe,
}: Props) {
  const prefs = usePreferencias();
  // Os jogadores da 2.5D começam a carregar já ao abrir a partida (mesmo na 2D), para a troca
  // de visão não esperar.
  useEffect(() => aquecerFolhas(prefs.camera25d), [prefs.camera25d]);
  // Cenas da 2.5D (entrada em campo, intervalo, fim de jogo): na visão 2.5D, sem "menos movimento"
  // e fora dos coletivos. A entrada segura a partida até acabar (ou ser pulada).
  const comCenas =
    prefs.visaoPartida === "25d" && prefs.cenas25d && !prefs.menosMovimento && !opcoes.formato;
  const [cena, setCena] = useState<TipoDeCena | null>(() => (comCenas ? "entrada" : null));
  const ao = usePartidaAoVivo(opcoes, espera || cena === "entrada");
  const { controle: estado, partida } = ao;
  const noIntervalo = !ao.rodando && !estado.resultado && acabouDeVirOIntervalo(estado.eventos);
  const [todos, setTodos] = useState(false);
  const [aba, setAba] = useState<AbaPrincipal>("aovivo");
  const [abaDoJogo, setAbaDoJogo] = useState<AbaDoJogo>("lances");
  const [abaDaRodada, setAbaDaRodada] = useState<AbaDoPlantao | undefined>(plantao?.abas[0]);
  const [notasDe, setNotasDe] = useState<LadoCampo>(humano ?? "casa");
  // Jogador clicado nas notas: os mapas abrem nele (16c).
  const [mapaDe, setMapaDe] = useState("");
  /** Continuar: no intervalo da 2.5D, os times voltam a campo antes da bola rolar. */
  const continuar = () => {
    if (cena === "entrada" || cena === "volta") {
      setCena(null);
      if (cena === "volta") ao.continuar();
      return;
    }
    if (comCenas && noIntervalo) {
      setCena("volta");
      return;
    }
    ao.continuar();
  };
  const acabouACena = () => {
    setCena(null);
    if (cena === "volta") ao.continuar();
    if (cena === "fim") {
      setAba("jogo");
      setAbaDoJogo("estatisticas");
    }
  };
  const fimDoJogo = !!estado.resultado;
  const abas: AbaPrincipal[] = [
    "aovivo",
    ...(humano && !fimDoJogo ? (["time", "instrucoes"] as const) : []),
    "jogo",
    ...(plantao?.abas.length ? (["rodada"] as const) : []),
  ];
  const ativa: AbaPrincipal = abas.includes(aba) ? aba : "aovivo";
  // Sair do Ao vivo pausa; voltar continua, se quem pausou foi a troca de aba.
  const pausadoPelaAba = useRef(false);
  const irPara = (nova: AbaPrincipal) => {
    if (nova === ativa) return;
    if (ativa === "aovivo" && ao.rodando) {
      ao.pausar();
      pausadoPelaAba.current = true;
    }
    if (nova === "aovivo" && pausadoPelaAba.current && !ao.rodando) continuar();
    if (nova === "aovivo") pausadoPelaAba.current = false;
    setAba(nova);
  };
  // Lesão ou expulsão no time do técnico abre a aba Time; o fim do jogo abre as estatísticas.
  const decisao =
    humano && estado.aviso && estado.destaque?.time === humano
      ? estado.destaque.tipo === "lesao" || estado.destaque.tipo === "cartao-vermelho"
      : false;
  const marco = fimDoJogo ? "fim" : decisao ? `decisao-${estado.eventos.length}` : null;
  const [marcoVisto, setMarcoVisto] = useState<string | null>(null);
  if (marco && marco !== marcoVisto) {
    // Ajuste de estado durante a renderização (sem efeito): acontece uma vez por marco.
    setMarcoVisto(marco);
    if (marco === "fim") {
      // Na 2.5D, a cena do fim de jogo vem antes das estatísticas.
      if (comCenas && ativa === "aovivo") setCena("fim");
      else {
        setAba("jogo");
        setAbaDoJogo("estatisticas");
      }
    } else setAba("time");
  }
  const times: Record<LadoCampo, TimePartida> = { casa: opcoes.casa, fora: opcoes.fora };
  const porId = useMemo(
    () => new Map([...opcoes.casa.jogadores, ...opcoes.fora.jogadores].map((j) => [j.id, j])),
    [opcoes],
  );
  // A 3D mostra o motor em tempo real no campo inteiro; no motor antigo e nos coletivos, a 2.5D.
  const [sem3D, setSem3D] = useState(false);
  const da3D = !sem3D && !opcoes.formato && ao.controle.tempoReal;
  const visao = prefs.visaoPartida === "3d" && !da3D ? "25d" : prefs.visaoPartida;
  const classico = visao === "classico";
  const contexto = {
    nomes: new Map([...porId].map(([id, j]) => [id, j.nome])),
    times: { casa: opcoes.casa.nome, fora: opcoes.fora.nome },
  };
  const cores = useMemo(() => coresDosTimes(clubes.casa, clubes.fora), [clubes]);
  const emCampo = [...partida.emCampo("casa"), ...partida.emCampo("fora")];
  const numeros = emCampo.map((id, i) =>
    id ? (porId.get(id)?.numero ?? (i % 11) + 1) : undefined,
  );

  // Espaço ou Enter pausam e continuam; F1, F2 e F3 mudam a velocidade (como no Brasfoot).
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const velocidade = ({ F1: "lenta", F2: "normal", F3: "rapida" } as const)[
        e.key as "F1" | "F2" | "F3"
      ];
      if (velocidade) {
        e.preventDefault();
        ao.setVelocidade(velocidade);
        return;
      }
      // Shift + 1, 2 ou 3 trocam para o plano A, B ou C.
      if (e.shiftKey && /^Digit[123]$/.test(e.code) && humano && !estado.resultado) {
        const letra = (["A", "B", "C"] as const)[Number(e.code.slice(5)) - 1];
        if (letra && partida.usarPlano(humano, letra)) {
          e.preventDefault();
          ao.atualizar();
        }
        return;
      }
      // 1 a 5 trocam de aba.
      const numero = Number(e.key);
      if (
        numero >= 1 &&
        numero <= abas.length &&
        !(e.target as HTMLElement).closest("input, select, textarea")
      ) {
        const destino = abas[numero - 1];
        if (destino) {
          e.preventDefault();
          irPara(destino);
        }
        return;
      }
      if (
        (e.code !== "Space" && e.key !== "Enter") ||
        (e.target as HTMLElement).closest("input, select, textarea, button, a")
      )
        return;
      e.preventDefault();
      if (ao.rodando) ao.pausar();
      else continuar();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  });

  const fim = estado.resultado;
  // A disputa de pênaltis cobrança a cobrança (17k), uma vez no fim do jogo.
  const [penaltisVistos, setPenaltisVistos] = useState(false);
  const avisado = useRef(false);
  useEffect(() => {
    if (fim && !avisado.current) {
      avisado.current = true;
      onTerminou?.(fim);
    }
  }, [fim, onTerminou]);
  // Números de agora: só calculados quando alguém vai olhar (aba aberta ou painel de trocas).
  const parcial = !fim && (ativa === "jogo" || ativa === "time") ? partida.parcial() : null;
  const numerosDoJogo = fim ?? parcial;
  useSonsDaPartida(estado.eventos, estado.placar, ao.rodando, partida.terminada, humano);
  const placas = (noCampo: boolean) => (
    <Placas
      noCampo={noCampo}
      eventos={estado.eventos}
      jogadores={porId}
      clubes={clubes}
      nomes={{ casa: opcoes.casa.nome, fora: opcoes.fora.nome }}
      velocidade={ao.velocidade}
    />
  );
  const exibicao = estado.exibicao();
  const acrescimo = partida.acrescimoDado;
  const relogio = fim
    ? t("Fim de jogo")
    : estado.aviso
      ? t("Intervalo")
      : rotuloMinuto({ ...partida.relogio, minuto: partida.relogio.minuto });

  const agora = {
    minuto: partida.relogio.minuto,
    placar: [estado.placar[0], estado.placar[1]] as [number, number],
    fim: !!fim,
  };
  const ultimoLance = [...estado.eventos].reverse().find((ev) => PRINCIPAIS.has(ev.tipo));
  const abaBotao = (ativo: boolean) =>
    `rounded-t-md border-2 border-b-0 px-5 py-2 text-lg font-bold ${
      ativo
        ? "border-placar-borda bg-placar text-canarinho"
        : "border-transparent bg-white/5 text-suave hover:text-cal"
    }`;
  const subAba = (ativo: boolean) =>
    `rounded-sm px-3 py-1 text-sm font-bold ${
      ativo ? "bg-canarinho text-placar" : "bg-white/10 hover:bg-white/20"
    }`;

  const disputa =
    !!fim && !penaltisVistos && estado.eventos.some((ev) => ev.tipo === "disputa-penaltis");

  return (
    <div className="flex flex-col gap-3">
      {disputa && (
        <DisputaDePenaltis
          eventos={estado.eventos}
          jogadores={porId}
          nomes={{ casa: opcoes.casa.nome, fora: opcoes.fora.nome }}
          clubes={clubes}
          onFechar={() => setPenaltisVistos(true)}
        />
      )}
      {classico && placas(false)}
      {/* Placar em cima, no centro (times, escudos e placar em destaque); embaixo o relógio numa
          linha de altura fixa (o "acelerando" e o acréscimo não empurram nada) e os controles. */}
      <section className="flex flex-col gap-2 rounded-md border-2 border-placar-borda bg-placar px-3 py-2">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <div className="flex min-w-0 items-center justify-end gap-3">
            <span className="truncate font-placar text-2xl font-bold">{opcoes.casa.nome}</span>
            {clubes.casa && <Escudo clube={clubes.casa} tamanho={44} />}
          </div>
          <span
            className="font-placar text-5xl font-black leading-none text-canarinho tabular-nums"
            aria-label={t("Placar")}
          >
            {estado.placar[0]} x {estado.placar[1]}
          </span>
          <div className="flex min-w-0 items-center gap-3">
            {clubes.fora && <Escudo clube={clubes.fora} tamanho={44} />}
            <span className="truncate font-placar text-2xl font-bold">{opcoes.fora.nome}</span>
          </div>
        </div>
        <div className="flex h-5 items-center justify-center gap-2 text-sm font-bold text-suave tabular-nums">
          <span aria-live="polite">
            {relogio}
            {fim?.penaltis
              ? t(" (pênaltis {penaltis} x {penaltis2})", {
                  penaltis: fim.penaltis[0],
                  penaltis2: fim.penaltis[1],
                })
              : ""}
          </span>
          {!fim && !estado.aviso && acrescimo !== null && (
            <span className="rounded bg-canarinho px-1.5 text-xs font-black text-placar">
              {t("+{acrescimo} de acréscimo", { acrescimo })}
            </span>
          )}
          {!fim && ao.rodando && estado.acelerando && (
            <span className="text-xs text-[#7cc4f5]" title={t("Tempo sem lance de perigo")}>
              {t("⏩ acelerando")}
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 border-t border-white/10 pt-2">
          {fim ? (
            <Botao variante="primario" onClick={onNovo}>
              {rotuloNovo ?? t("Novo jogo")}
            </Botao>
          ) : ao.rodando ? (
            <Botao variante="primario" onClick={ao.pausar}>
              {t("Pausar (espaço)")}
            </Botao>
          ) : (
            <Botao variante="primario" onClick={continuar}>
              {t("Continuar (espaço)")}
            </Botao>
          )}
          {!fim && <Botao onClick={ao.pular}>{t("Pular para o fim")}</Botao>}
          {!fim && (
            <select
              className={estiloCampo.replace("w-full", "w-auto")}
              aria-label={t("Velocidade")}
              value={ao.velocidade}
              onChange={(e) => ao.setVelocidade(e.target.value as Velocidade)}
            >
              {(Object.keys(NOME_VELOCIDADE) as Velocidade[]).map((v) => (
                <option key={v} value={v}>
                  {NOME_VELOCIDADE[v]}
                </option>
              ))}
            </select>
          )}
          {!fim && (
            <select
              className={estiloCampo.replace("w-full", "w-auto")}
              aria-label={t("Exibição")}
              value={ao.exibicao}
              onChange={(e) => ao.setExibicao(e.target.value as Exibicao)}
            >
              {(Object.keys(NOME_EXIBICAO) as Exibicao[]).map((v) => (
                <option key={v} value={v}>
                  {NOME_EXIBICAO[v]}
                </option>
              ))}
            </select>
          )}
          <select
            className={estiloCampo.replace("w-full", "w-auto")}
            aria-label={t("Visão da partida")}
            value={prefs.visaoPartida}
            onChange={(e) => mudarPreferencias({ visaoPartida: e.target.value as VisaoDaPartida })}
          >
            <option value="mini">{t("Mini-campo")}</option>
            <option value="25d">{t("2.5D")}</option>
            <option value="3d">{t("3D (novo)")}</option>
            <option value="classico">{t("Modo clássico")}</option>
          </select>
        </div>
      </section>

      {estado.aviso && (
        <p
          className="rounded-md border-2 border-canarinho bg-placar px-4 py-3 font-bold"
          role="status"
        >
          {estado.aviso}
          {estado.sugestao && (
            <span className="ml-3 inline-flex flex-wrap gap-2 align-middle">
              <Botao
                variante="primario"
                onClick={() => {
                  estado.responderPlano(true);
                  continuar();
                }}
              >
                {t("Usar o plano {plano}", { plano: estado.sugestao.plano })}
              </Botao>
              <Botao
                variante="secundario"
                onClick={() => {
                  estado.responderPlano(false);
                  continuar();
                }}
              >
                {t("Seguir no plano {plano}", { plano: partida.planoAtivo(estado.sugestao.lado) })}
              </Botao>
            </span>
          )}
        </p>
      )}

      <section className="flex flex-col">
        <div className="flex flex-wrap gap-1" role="tablist" aria-label={t("Partida")}>
          {abas.map((id, i) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={ativa === id}
              aria-keyshortcuts={String(i + 1)}
              title={t("Tecla {n}", { n: i + 1 })}
              className={abaBotao(ativa === id)}
              onClick={() => irPara(id)}
            >
              {NOME_ABA[id]}
              {id === "aovivo" && !ao.rodando && !fim && ativa !== "aovivo" && (
                <span className="ml-2 text-xs font-normal text-suave">{t("(pausado)")}</span>
              )}
            </button>
          ))}
        </div>
        {/* Uma área só: cada aba ocupa todo o espaço, e o campo fica centralizado. */}
        <div className="relative h-[min(calc(100vh-15rem),46rem)] min-h-[28rem] rounded-b-md rounded-tr-md border-2 border-placar-borda bg-placar">
          {ativa === "aovivo" && (
            <div className="absolute inset-0 flex flex-col">
              {classico ? (
                <div className="min-h-0 flex-1 p-3">
                  <LanceALance
                    eventos={estado.eventos}
                    contexto={contexto}
                    todos={todos}
                    onTodos={() => setTodos((x) => !x)}
                    recentesPrimeiro={!fim}
                    altura="max-h-[calc(100%-2.5rem)]"
                    semMoldura
                  />
                </div>
              ) : (
                <div className="relative min-h-0 flex-1 p-2">
                  {placas(true)}
                  {opcoes.formato && (
                    <p className="pointer-events-none absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded bg-placar/85 px-2 py-0.5 text-xs text-suave">
                      {opcoes.formato.impedimento
                        ? t("Campo de {c} × {l} m, {n} contra {n}, 2 tempos de {m} minutos", {
                            c: opcoes.formato.comprimento,
                            l: opcoes.formato.largura,
                            n: opcoes.casa.escalacao.vagas?.length ?? 11,
                            m: opcoes.formato.minutosPorTempo,
                          })
                        : t(
                            "Campo de {c} × {l} m, {n} contra {n}, 2 tempos de {m} minutos, sem impedimento",
                            {
                              c: opcoes.formato.comprimento,
                              l: opcoes.formato.largura,
                              n: opcoes.casa.escalacao.vagas?.length ?? 11,
                              m: opcoes.formato.minutosPorTempo,
                            },
                          )}
                    </p>
                  )}
                  {visao === "3d" ? (
                    <Vista3D
                      exibicao={exibicao}
                      cores={cores}
                      numeros={numeros}
                      camera={prefs.camera25d === "alto" ? "alto" : "tv"}
                      eventos={estado.eventos}
                      emCampo={emCampo}
                      jogadores={porId}
                      onSemSuporte={() => setSem3D(true)}
                      acelerando={!fim && ao.rodando && estado.acelerando}
                    />
                  ) : visao === "25d" ? (
                    <Vista25D
                      exibicao={exibicao}
                      cores={cores}
                      numeros={numeros}
                      camera={prefs.camera25d === "alto" ? "alto" : "tv"}
                      eventos={estado.eventos}
                      emCampo={emCampo}
                      cena={
                        espera ? null : (cena ?? (comCenas && noIntervalo ? "intervalo" : null))
                      }
                      vencedor={vencedorDe(estado.placar, estado.resultado?.penaltis)}
                      onFimDaCena={acabouACena}
                      {...(opcoes.formato ? { escala: escalaDoFormato(opcoes.formato) } : {})}
                    />
                  ) : (
                    <MiniCampo
                      anterior={exibicao.anterior}
                      atual={exibicao.atual}
                      fracao={exibicao.fracao}
                      cores={cores}
                      numeros={numeros}
                      destaque={exibicao.destaque}
                      rastro={estado.rastro()}
                      especial={
                        exibicao.especial?.evento.especialidade
                          ? {
                              x: exibicao.especial.ponto[0],
                              y: exibicao.especial.ponto[1],
                              titulo: t(
                                DADOS_ESPECIALIDADE[exibicao.especial.evento.especialidade.nome]
                                  .nome,
                              ),
                              jogador:
                                contexto.nomes.get(
                                  exibicao.especial.evento.especialidade.jogador,
                                ) ?? "",
                              cor: COR_DO_NIVEL[
                                Math.min(3, exibicao.especial.evento.especialidade.nivel) as
                                  1 | 2 | 3
                              ],
                              progresso: exibicao.especial.progresso,
                              parado: prefs.menosMovimento,
                            }
                          : null
                      }
                      preencher
                      {...(opcoes.formato ? { escala: escalaDoFormato(opcoes.formato) } : {})}
                      {...(exibicao.destaque && ROTULO_DESTAQUE[exibicao.destaque.tipo]
                        ? { rotuloDestaque: ROTULO_DESTAQUE[exibicao.destaque.tipo] }
                        : {})}
                    />
                  )}
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-placar-borda px-3 py-1.5 text-sm">
                <span className="min-w-0 truncate">
                  {ultimoLance ? (
                    <>
                      <span className="text-suave tabular-nums">{rotuloMinuto(ultimoLance)}</span>{" "}
                      {textoDoEvento(ultimoLance, { ...contexto, eventos: estado.eventos })}
                    </>
                  ) : (
                    <span className="text-suave">
                      {t("{nome} ataca para a {periodo}.", {
                        nome: opcoes.casa.nome,
                        periodo:
                          partida.relogio.periodo === 1 || partida.relogio.periodo === 3
                            ? "direita"
                            : "esquerda",
                      })}
                    </span>
                  )}
                </span>
                {plantao?.faixa && (
                  <span className="min-w-0 truncate text-suave">{plantao.faixa(agora)}</span>
                )}
              </div>
            </div>
          )}

          {(ativa === "time" || ativa === "instrucoes") && humano && !fim && (
            <div className="absolute inset-0 overflow-y-auto p-3">
              <Comando
                parte={ativa}
                lado={humano}
                time={times[humano]}
                partida={partida}
                porId={porId}
                onMudou={ao.atualizar}
                historicoDe={historicoDe}
              />
            </div>
          )}

          {ativa === "jogo" && (
            <div className="absolute inset-0 flex flex-col gap-2 p-3">
              <div className="flex flex-wrap gap-1" role="tablist" aria-label={t("Jogo")}>
                {(
                  [
                    ["lances", t("Lance a lance")],
                    ["estatisticas", t("Estatísticas")],
                    ["notas", t("Notas")],
                    ...(fim?.mapas ? ([["mapas", t("Mapas")]] as const) : []),
                  ] as const
                ).map(([id, rotulo]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={abaDoJogo === id}
                    className={subAba(abaDoJogo === id)}
                    onClick={() => setAbaDoJogo(id)}
                  >
                    {rotulo}
                  </button>
                ))}
                {abaDoJogo === "notas" && (
                  <span className="ml-auto flex gap-1">
                    {(["casa", "fora"] as const).map((l) => (
                      <button
                        key={l}
                        type="button"
                        aria-pressed={notasDe === l}
                        onClick={() => setNotasDe(l)}
                        className={subAba(notasDe === l)}
                      >
                        {times[l].nome}
                      </button>
                    ))}
                  </span>
                )}
              </div>
              <div className="letra-maior min-h-0 flex-1 overflow-y-auto">
                {abaDoJogo === "lances" && (
                  <LanceALance
                    eventos={estado.eventos}
                    contexto={contexto}
                    todos={todos}
                    onTodos={() => setTodos((x) => !x)}
                    recentesPrimeiro={!fim}
                    altura=""
                    semMoldura
                  />
                )}
                {abaDoJogo === "mapas" && fim?.mapas && (
                  <Mapas
                    key={mapaDe}
                    resultado={fim}
                    times={times}
                    porId={porId}
                    inicial={humano ?? "casa"}
                    jogadorInicial={mapaDe}
                  />
                )}
                {abaDoJogo === "estatisticas" && numerosDoJogo && (
                  <Estatisticas estatisticas={numerosDoJogo.estatisticas} semMoldura />
                )}
                {abaDoJogo === "notas" &&
                  (fim ? (
                    <Notas
                      resultado={fim}
                      time={times[notasDe]}
                      lado={notasDe}
                      semMoldura
                      {...(fim.mapas
                        ? {
                            onMapas: (id: string) => {
                              setMapaDe(id);
                              setAbaDoJogo("mapas");
                            },
                          }
                        : {})}
                    />
                  ) : (
                    parcial && (
                      <>
                        <NotasAoVivo
                          jogadores={parcial.jogadores}
                          times={times}
                          emCampo={{ casa: partida.emCampo("casa"), fora: partida.emCampo("fora") }}
                          destacar={humano}
                          lado={notasDe}
                        />
                        <p className="mt-2 text-xs text-suave">
                          {t(
                            "Nota parcial, considerando o placar de agora: verde acima de 7, amarela de 6 a 7, vermelha abaixo de 6. Fôlego em vermelho: abaixo de 60%.",
                          )}
                        </p>
                      </>
                    )
                  ))}
              </div>
            </div>
          )}

          {ativa === "rodada" && plantao && (
            <div className="absolute inset-0 flex flex-col gap-2 p-3">
              {plantao.abas.length > 1 && (
                <div className="flex flex-wrap gap-1" role="tablist" aria-label={t("Rodada")}>
                  {plantao.abas.map((id) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={(abaDaRodada ?? plantao.abas[0]) === id}
                      className={subAba((abaDaRodada ?? plantao.abas[0]) === id)}
                      onClick={() => setAbaDaRodada(id)}
                    >
                      {NOME_ABA_DA_RODADA[id]}
                    </button>
                  ))}
                </div>
              )}
              <div className="letra-maior min-h-0 flex-1 overflow-y-auto">
                {plantao.render(agora, abaDaRodada ?? plantao.abas[0] ?? "plantao")}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

/**
 * A partida parou no intervalo (ou antes da prorrogação): o último lance de jogo foi o fim do
 * período. Depois dele o motor já registra o reinício e as mudanças da CPU, que não contam.
 */
function acabouDeVirOIntervalo(eventos: readonly Evento[]): boolean {
  for (let k = eventos.length - 1; k >= 0; k--) {
    const tipo = eventos[k]!.tipo;
    if (tipo === "intervalo" || tipo === "fim-tempo-normal") return true;
    if (!["reinicio", "inicio-prorrogacao", "mudanca-tatica", "substituicao"].includes(tipo))
      return false;
  }
  return false;
}

/** Quem ganhou o jogo (nos pênaltis, se empatou); null no empate. */
function vencedorDe(
  placar: readonly [number, number],
  penaltis?: readonly [number, number],
): LadoCampo | null {
  const [c, f] = penaltis && placar[0] === placar[1] ? penaltis : placar;
  return c > f ? "casa" : f > c ? "fora" : null;
}

/** Os botões de câmera (TV ou do alto), iguais na 2.5D e na 3D. */
function BotoesDeCamera({ camera }: { camera: CameraDa25D }) {
  const botao = (ativo: boolean) =>
    `rounded px-2 py-0.5 text-xs font-bold ${ativo ? "bg-canarinho text-placar" : "bg-placar/80 text-suave hover:text-giz"}`;
  return (
    <div className="absolute right-2 top-2 flex items-center gap-1">
      <span className="text-xs text-suave">{t("Câmera:")}</span>
      <button
        type="button"
        className={botao(camera === "tv")}
        onClick={() => mudarPreferencias({ camera25d: "tv" })}
      >
        {t("TV")}
      </button>
      <button
        type="button"
        className={botao(camera === "alto")}
        onClick={() => mudarPreferencias({ camera25d: "alto" })}
      >
        {t("Do alto")}
      </button>
    </div>
  );
}

/** Perigo: lance com placa ("GOL!", defesa) ou a bola rondando uma das áreas. */
function perigoNaTela(e: ReturnType<ControleAoVivo["exibicao"]>): boolean {
  const bx = e.atual.bola[0];
  const voando = e.atual === e.anterior && e.atual.dono === null;
  // No motor em tempo real o jogo é contínuo: a câmera chega perto sempre que a bola ronda a área.
  return !!e.destaque || ((voando || !!e.gestos) && (bx < 24 || bx > 81));
}

/** A partida em 3D. */
function Vista3D({
  exibicao,
  camera,
  acelerando,
  ...resto
}: Pick<
  PropsDoCampo3D,
  "cores" | "numeros" | "eventos" | "emCampo" | "jogadores" | "onSemSuporte"
> & {
  exibicao: ReturnType<ControleAoVivo["exibicao"]>;
  camera: CameraDa25D;
  /** Por lances, o tempo morto passa no mini-campo; o 3D volta no próximo lance, como um corte. */
  acelerando: boolean;
}) {
  return (
    <div className="relative h-full">
      {acelerando && (
        <div className="absolute inset-0 z-10">
          <MiniCampo
            anterior={exibicao.anterior}
            atual={exibicao.atual}
            fracao={exibicao.fracao}
            cores={resto.cores}
            numeros={resto.numeros}
            destaque={null}
            preencher
          />
        </div>
      )}
      <Suspense
        fallback={
          <p className="flex h-full items-center justify-center text-sm font-bold">
            {t("Preparando os jogadores...")}
          </p>
        }
      >
        <Campo3D
          anterior={exibicao.anterior}
          atual={exibicao.atual}
          fracao={exibicao.fracao}
          altura={exibicao.altura}
          esperando={acelerando}
          {...(exibicao.bola ? { bola: exibicao.bola } : {})}
          gestos={exibicao.gestos ?? []}
          perigo={perigoNaTela(exibicao)}
          destaque={exibicao.destaque}
          camera={camera}
          {...resto}
        />
      </Suspense>
      <BotoesDeCamera camera={camera} />
    </div>
  );
}

/** A partida em 2.5D: as miniaturas no campo em perspectiva e a escolha da câmera (TV ou do alto). */
function Vista25D({
  exibicao,
  cores,
  numeros,
  camera,
  eventos,
  emCampo,
  cena,
  vencedor,
  onFimDaCena,
  escala,
}: {
  exibicao: ReturnType<ControleAoVivo["exibicao"]>;
  cores: Record<LadoCampo, CorTime>;
  numeros: readonly (number | undefined)[];
  camera: CameraDa25D;
  eventos: readonly Evento[];
  emCampo: readonly (string | null | undefined)[];
  cena: TipoDeCena | null;
  vencedor: LadoCampo | null;
  onFimDaCena: () => void;
  escala?: number;
}) {
  const perigo = perigoNaTela(exibicao);
  return (
    <div className="relative h-full">
      <Campo25D
        anterior={exibicao.anterior}
        atual={exibicao.atual}
        fracao={exibicao.fracao}
        altura={exibicao.altura}
        {...(exibicao.bola ? { bola: exibicao.bola } : {})}
        {...(exibicao.gestos ? { gestos: exibicao.gestos } : {})}
        lance={exibicao.lance}
        cores={cores}
        numeros={numeros}
        camera={camera}
        eventos={eventos}
        emCampo={emCampo}
        cena={cena ? { tipo: cena, vencedor, onFim: onFimDaCena } : null}
        perigo={perigo}
        {...(escala ? { escala } : {})}
      />
      {cena && cena !== "intervalo" && (
        <button
          type="button"
          className="absolute bottom-2 right-2 rounded bg-placar/80 px-2 py-1 text-xs font-bold text-giz hover:bg-placar"
          onClick={onFimDaCena}
        >
          {cena === "fim" ? t("Ver as estatísticas") : t("Pular a cena")}
        </button>
      )}
      <BotoesDeCamera camera={camera} />
    </div>
  );
}
