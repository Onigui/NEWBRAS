/**
 * Tela da carreira (Fases 8 e 9): data e próximo jogo no topo, abas de início, plantel, escalação,
 * calendário e jogos, e o dia de jogo (escalação e partida ao vivo).
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  assistirCerimonia,
  avisoPoupar,
  cerimoniaPendente,
  somarDias,
  comissaoDe,
  compromissoDoDia,
  definirMarcacaoIndividual,
  dataCurta,
  dataPorExtenso,
  diasEntre,
  elencoParaPartida,
  escalacaoDoTecnico,
  estadoDe,
  FORMACOES,
  FORMATO_CARREIRA,
  nomeTemporada,
  partidaDoCompromisso,
  plantaoDoCompromisso,
  proximoCompromisso,
  problemasDaConvocacao,
  capitaoDaSelecao,
  capitaoDe,
  escolherCapitao,
  escolherCapitaoDaSelecao,
  liderancaNoClube,
  registrarJogo,
  atualizarCarreira,
  nomeDoCompromisso,
  suspensosNaCompeticao,
  foraPelaSelecao,
  indisponiveisNoJogo,
  indisponiveisNaSelecao,
  clubeOuSelecao,
  type Escalacao,
  mundoNaData,
  type Carreira as CarreiraT,
  type Compromisso,
  type JogoSimulado,
  type OpcoesPartida,
  normalizarTatica,
  type Vaga,
  caixaDe,
  diretoriaDe,
  entrosamentoDoTime,
  entrosamentoDe,
  faixaDaConfianca,
  partidaDoColetivo,
  semColetivoHoje,
  assistirAoColetivo,
  partidaDaBase,
  registrarJogoDaBase,
} from "@newbras/engine";
import { dinheiro } from "../moeda";
import { NOME_DO_ESTILO } from "../components/PainelDeTatica";
import { TelaDeTatica } from "./TelaDeTatica";
import { RelatorioDoAdversario } from "./RelatorioDoAdversario";
import { ComissaoTecnica } from "./ComissaoTecnica";
import { MarcacaoNoCampo } from "./MarcacaoNoCampo";
import { EditorEscalacao, type EscalacaoEditavel } from "../components/EditorEscalacao";
import type { IconeEstado } from "../components/EditorFormacao";
import { HistoricoDoJogador } from "./Historico";
import { Escudo } from "../components/Escudo";
import { Botao } from "../editor/ui";
import { AoVivo } from "../partida/AoVivo";
import { Calendario } from "./Calendario";
import { Competicoes } from "./Competicoes";
import { Premios } from "./Premios";
import { Jogos } from "./Jogos";
import { abasDoPlantao, FaixaDoPlantao, Plantao } from "./Plantao";
import { Plantel } from "./Plantel";
import { Selecoes } from "./Selecoes";
import { Base } from "./Base";
import { Mercado } from "./Mercado";
import { Financas } from "./Financas";
import { Sondagens } from "./Sondagens";
import { Conversas } from "./Conversas";
import { Inicio, type AcaoDoInicio } from "./Inicio";
import { BarraDeEntrosamento, PlanoDeTreino } from "./Treino";
import { PainelDeEmprego } from "./Tecnico";
import { reservasDaCompeticao } from "@newbras/data";
import { PainelDoAvanco, useAvanco } from "./Avanco";
import { avisosDasAbas, type AvisoDaAba } from "./avisosDasAbas";
import { Cobradores } from "./Cobradores";
import { PAINEL, SubAbas } from "../components/Painel";
import { CenaDoCalendario } from "./CenasDoCalendario";
import { CenaDoSorteio } from "./CenaDoSorteio";
import { Comemoracao } from "./Comemoracao";
import { AnuncioDoMundo, anuncioDeHoje, CerimoniaDoMundo } from "./MelhorDoMundo";
import { useComemoracoes } from "./useComemoracoes";
import { ATALHOS_DA_CARREIRA, ATALHOS_DA_PARTIDA } from "../opcoes/atalhos";
import { Janela } from "../opcoes/Janela";
import { ListaDeAtalhos, Opcoes } from "../opcoes/Opcoes";
import { exportarCarreira } from "./salvamentos";
import { TelaDeEspera } from "./TelaDeEspera";
import { useCarreira, type MundoMontado } from "./useCarreira";
import { t, locale } from "@newbras/textos";

/** Abas do clube: fechadas enquanto o técnico está sem clube (17j). */
const ABAS_DO_CLUBE = new Set<string>([
  "plantel",
  "escalacao",
  "base",
  "mercado",
  "financas",
  "jogos",
  "calendario",
]);

type Aba =
  | "inicio"
  | "plantel"
  | "escalacao"
  | "calendario"
  | "jogos"
  | "competicoes"
  | "selecoes"
  | "base"
  | "mercado"
  | "financas"
  | "premios";
const ABAS: { id: Aba; nome: string; tecla: string }[] = [
  { id: "inicio", nome: t("Início"), tecla: "1" },
  { id: "plantel", nome: t("Plantel"), tecla: "2" },
  { id: "escalacao", nome: t("Escalação"), tecla: "3" },
  { id: "calendario", nome: t("Calendário"), tecla: "4" },
  { id: "jogos", nome: t("Jogos"), tecla: "5" },
  { id: "competicoes", nome: t("Competições"), tecla: "6" },
  { id: "selecoes", nome: t("Seleções"), tecla: "7" },
  { id: "base", nome: t("Base"), tecla: "8" },
  { id: "mercado", nome: t("Mercado"), tecla: "9" },
  { id: "financas", nome: t("Finanças"), tecla: "0" },
  { id: "premios", nome: t("Prêmios"), tecla: "p" },
];

export function Carreira({ inicial, onSair }: { inicial: CarreiraT; onSair: () => void }) {
  const cr = useCarreira(inicial);
  if (!cr.montado) return <TelaDeEspera titulo={t("Carreira")} carga={cr.carga} onBack={onSair} />;
  return <TelaCarreira cr={{ ...cr, montado: cr.montado }} onSair={onSair} />;
}

type Cr = ReturnType<typeof useCarreira> & { montado: MundoMontado };

function TelaCarreira({ cr, onSair }: { cr: Cr; onSair: () => void }) {
  const { carreira: c, mudar } = cr;
  // O mundo como está na data da carreira: jogadores evoluídos, aposentados fora, juniores dentro,
  // sem quem saiu do clube e com o ajuste dos minutos jogados.
  const montado = useMemo(
    () => ({ ...cr.montado, mundo: mundoNaData(cr.montado.mundo, c, c.data) }),
    [cr.montado, c],
  );
  const { mundo } = montado;
  const [aba, setAba] = useState<Aba>("inicio");
  // Sem clube esperando convites (17j): as abas do clube antigo ficam fechadas.
  const semClube = !!c.perfil?.demitido?.esperando;
  const abaVisivel: Aba | null = semClube && ABAS_DO_CLUBE.has(aba) ? null : aba;
  const [parteDaEscalacao, setParteDaEscalacao] = useState<ParteEscalacao>("escalacao");
  const [parteDoPlantel, setParteDoPlantel] = useState<"elenco" | "comissao">("elenco");
  const [partePreJogo, setPartePreJogo] = useState<"escalacao" | "tatica" | "adversario" | "bolas">(
    "escalacao",
  );
  const [dia, setDia] = useState<"hub" | "pre-jogo" | "jogo">("hub");
  const [coletivo, setColetivo] = useState<OpcoesPartida | null>(null);
  const [jogoDaBase, setJogoDaBase] = useState<ReturnType<typeof partidaDaBase> | null>(null);
  const avanco = useAvanco(c, mundo, mudar);
  const comemoracoes = useComemoracoes(c, mundo);
  const telaDeComemoracao = comemoracoes.momento ? (
    <Comemoracao momento={comemoracoes.momento} onFechar={comemoracoes.fechar} />
  ) : comemoracoes.cena?.tipo === "sorteio" ? (
    <CenaDoSorteio sorteio={comemoracoes.cena} mundo={mundo} onFechar={comemoracoes.fecharCena} />
  ) : comemoracoes.cena ? (
    <CenaDoCalendario
      cena={comemoracoes.cena}
      c={c}
      mundo={mundo}
      onFechar={comemoracoes.fecharCena}
      irAoMercado={() => setAba("mercado")}
    />
  ) : null;
  // Cerimônia do melhor do mundo (17e): abre sozinha no dia e pode ser revista em Prêmios.
  const [reverCerimonia, setReverCerimonia] = useState(false);
  const anoDaCerimonia = c.premios?.edicao?.cerimonia
    ? c.premios.mundo.find((x) => x.ano === c.premios?.edicao?.ano)
    : undefined;
  // As etapas antes da cerimônia (listas, finalistas e boato): uma tela de anúncio no dia.
  const [anunciosVistos, setAnunciosVistos] = useState<ReadonlySet<string>>(new Set());
  const anuncio = anuncioDeHoje(c);
  const telaDoAnuncio = anuncio && !anunciosVistos.has(anuncio.chave) && (
    <AnuncioDoMundo
      c={c}
      montado={montado}
      edicao={anuncio.edicao}
      onFechar={() => setAnunciosVistos((v) => new Set([...v, anuncio.chave]))}
      onVer={() => {
        setAnunciosVistos((v) => new Set([...v, anuncio.chave]));
        setAba("premios");
      }}
    />
  );
  const telaDaCerimonia = anoDaCerimonia && (cerimoniaPendente(c) || reverCerimonia) && (
    <CerimoniaDoMundo
      c={c}
      montado={montado}
      ano={anoDaCerimonia}
      onFechar={() => {
        setReverCerimonia(false);
        mudar((x) => assistirCerimonia(x));
      }}
    />
  );
  const [jogo, setJogo] = useState<{
    opcoes: OpcoesPartida;
    x: Compromisso;
    /** A carreira e os outros jogos do dia no começo da partida, para o plantão. */
    antes: CarreiraT;
    plantao: JogoSimulado[];
  } | null>(null);

  const clube = mundo.clube(c.clube);
  const pais = clube ? mundo.pais(clube.pais) : undefined;
  const hoje = compromissoDoDia(c);
  const proximo = proximoCompromisso(c);
  const jogadores = useMemo(() => elencoParaPartida(c, mundo, c.clube), [c, mundo]);
  // Os dois times do jogo de hoje, para o relatório do adversário.
  const opcoesHoje = useMemo(
    () => (hoje && hoje.adversario ? partidaDoCompromisso(c, mundo, hoje) : null),
    [c, mundo, hoje],
  );
  // Suspensos e convocados para o próximo jogo entram nos avisos (e ficam fora do jogo).
  const suspensos = useMemo(() => suspensosNaCompeticao(c, proximo?.competicao), [c, proximo]);
  const comASelecao = useMemo(
    () => foraPelaSelecao(c, mundo, proximo?.data ?? c.data),
    [c, mundo, proximo],
  );
  const avisos = useMemo(() => {
    const m = new Map<string, string>();
    for (const j of jogadores) {
      const selecao = comASelecao.get(j.id);
      const poupar = avisoPoupar(estadoDe(c, j.id));
      const lesao = estadoDe(c, j.id).lesao;
      const a = suspensos.has(j.id)
        ? t("suspenso")
        : lesao && lesao.ate > (proximo?.data ?? c.data)
          ? t("lesionado até {data}", { data: dataCurta(lesao.ate) })
          : selecao
            ? t("com a seleção ({selecao})", { selecao: mundo.pais(selecao)?.nome ?? selecao })
            : poupar
              ? t("poupar: {aviso}", { aviso: poupar })
              : null;
      if (a) m.set(j.id, a);
    }
    return m;
  }, [c, jogadores, suspensos, comASelecao, mundo, proximo?.data]);
  // O mesmo, como ícone ao lado da bolinha: lesão curta (até 14 dias) ou longa, suspenso,
  // convocado e poupar.
  const icones = useMemo(() => {
    const m = new Map<string, IconeEstado>();
    const ref = proximo?.data ?? c.data;
    for (const j of jogadores) {
      const e = estadoDe(c, j.id);
      const icone: IconeEstado | null = suspensos.has(j.id)
        ? "suspenso"
        : e.lesao && e.lesao.ate > ref
          ? e.lesao.ate > somarDias(ref, 14)
            ? "lesao-longa"
            : "lesao-curta"
          : comASelecao.get(j.id)
            ? "selecao"
            : avisoPoupar(e)
              ? "poupar"
              : null;
      if (icone) m.set(j.id, icone);
    }
    return m;
  }, [c, jogadores, suspensos, comASelecao, proximo?.data]);
  const historicoDe = useCallback((id: string) => <HistoricoDoJogador c={c} id={id} />, [c]);

  // Salvamento de uma versão anterior: ganha as competições ao abrir.
  useEffect(() => {
    if (c.formato !== FORMATO_CARREIRA || !c.competicoes) mudar((x) => atualizarCarreira(x, mundo));
  }, [c.formato, c.competicoes, mudar, mundo]);

  // Banco do próximo jogo: a regra da competição dele (amistoso: 12).
  const competicaoDoProximo = proximo?.competicao
    ? mundo.competicao(proximo.competicao)
    : undefined;
  const bancoDoProximo = reservasDaCompeticao(competicaoDoProximo);
  const escalacao: EscalacaoEditavel = paraEditavel(
    escalacaoDoTecnico(c, jogadores, new Set(), bancoDoProximo),
  );
  const mudarEscalacao = (v: EscalacaoEditavel) => mudar((x) => ({ ...x, escalacao: v }));

  // O jogo de hoje pode ser do clube ou da seleção que o técnico comanda.
  const selecaoHoje = hoje?.selecao;
  const jogadoresHoje = useMemo(() => {
    const pais = compromissoDoDia(c)?.selecao;
    return pais ? elencoParaPartida(c, mundo, pais) : jogadores;
  }, [c, mundo, jogadores]);
  const salvaHoje = selecaoHoje ? (c.selecao?.escalacao ?? null) : c.escalacao;
  const competicaoDeHoje = hoje?.competicao ? mundo.competicao(hoje.competicao) : undefined;
  const bancoDeHoje = reservasDaCompeticao(competicaoDeHoje);
  const escalacaoHoje: EscalacaoEditavel = paraEditavel(
    escalacaoDoTecnico({ escalacao: salvaHoje }, jogadoresHoje, new Set(), bancoDeHoje),
  );
  const mudarEscalacaoHoje = (v: EscalacaoEditavel) =>
    selecaoHoje
      ? mudar((x) => (x.selecao ? { ...x, selecao: { ...x.selecao, escalacao: v } } : x))
      : mudarEscalacao(v);

  // Lesionados, suspensos e convocados escalados para o jogo de hoje: o jogo não começa assim.
  const foraDeHoje = useMemo(() => {
    const x = compromissoDoDia(c) ?? proximoCompromisso(c);
    if (!x) return new Set<string>();
    return x.selecao
      ? indisponiveisNaSelecao(c, mundo, x.data, x.competicao)
      : indisponiveisNoJogo(c, mundo, x.competicao, x.data);
  }, [c, mundo]);
  const avisosHoje = useMemo(() => {
    if (!compromissoDoDia(c)?.selecao) return avisos;
    const m = new Map<string, string>();
    for (const j of jogadoresHoje) {
      const lesao = estadoDe(c, j.id).lesao;
      const poupar = avisoPoupar(estadoDe(c, j.id));
      const a = foraDeHoje.has(j.id)
        ? lesao
          ? t("lesionado até {data}", { data: dataCurta(lesao.ate) })
          : t("lesionado")
        : poupar
          ? t("poupar: {aviso}", { aviso: poupar })
          : null;
      if (a) m.set(j.id, a);
    }
    return m;
  }, [avisos, jogadoresHoje, c, foraDeHoje]);
  const iconesHoje = useMemo(() => {
    if (!compromissoDoDia(c)?.selecao) return icones;
    const m = new Map<string, IconeEstado>();
    for (const j of jogadoresHoje) {
      const e = estadoDe(c, j.id);
      const icone: IconeEstado | null = foraDeHoje.has(j.id)
        ? e.lesao && e.lesao.ate > somarDias(c.data, 14)
          ? "lesao-longa"
          : "lesao-curta"
        : avisoPoupar(e)
          ? "poupar"
          : null;
      if (icone) m.set(j.id, icone);
    }
    return m;
  }, [icones, jogadoresHoje, c, foraDeHoje]);
  const liderancaDe = (id: string) => {
    const j = mundo.jogador(id);
    return j ? liderancaNoClube(c, j) : 0;
  };
  const titularesFora = escalacaoHoje.titulares.filter((id) => id && foraDeHoje.has(id));
  const reservasFora = escalacaoHoje.reservas.filter((id) => foraDeHoje.has(id));
  // Avisos nas abas: o que chegou desde a última visita e o que espera uma ação.
  const avisosAbas = avisosDasAbas(c, mundo, {
    escalacao: titularesFora.length + reservasFora.length,
    selecao: c.selecao && problemasDaConvocacao(mundo.elenco(c.selecao.pais)).length ? 1 : 0,
  });
  // Abrir uma aba (e sair dela) marca o que ela tinha como visto.
  useEffect(() => {
    const marcarVista = () =>
      mudar((x) =>
        x.vistas?.[aba] === x.data ? x : { ...x, vistas: { ...x.vistas, [aba]: x.data } },
      );
    marcarVista();
    return marcarVista;
  }, [aba, mudar]);
  const nomeDoJogador = (id: string) => jogadoresHoje.find((j) => j.id === id)?.nome ?? id;
  const tirarIndisponiveis = () =>
    mudarEscalacaoHoje(
      paraEditavel(
        escalacaoDoTecnico({ escalacao: salvaHoje }, jogadoresHoje, foraDeHoje, bancoDeHoje),
      ),
    );

  // Atalhos do Brasfoot: F2 salva na hora, F3 abre as opções, F4 a F9 e Ctrl+F/Ctrl+T levam às
  // telas; 1 a 9, 0 e P trocam de aba e ? mostra a lista (fora de campos de texto).
  const salvarAgora = cr.salvarAgora;
  const [janela, setJanela] = useState<"opcoes" | "atalhos" | null>(null);
  const tecla = useCallback(
    (e: KeyboardEvent) => {
      // Na partida, F1 a F3 mudam a velocidade (a partida cuida delas).
      if (dia === "jogo" && (e.key === "F1" || e.key === "F2" || e.key === "F3")) return;
      if (e.key === "F2") {
        e.preventDefault();
        void salvarAgora();
        return;
      }
      if (e.key === "F3") {
        e.preventDefault();
        setJanela((j) => (j === "opcoes" ? null : "opcoes"));
        return;
      }
      if (dia !== "hub" || (e.target as HTMLElement).closest("input, select, textarea")) return;
      const destino = destinoDoAtalho(e);
      if (destino) {
        e.preventDefault();
        setJanela(null);
        setAba(destino);
        return;
      }
      if (e.key === "?") {
        setJanela((j) => (j === "atalhos" ? null : "atalhos"));
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const a = ABAS.find((x) => x.tecla === e.key.toLowerCase());
      if (a) setAba(a.id);
    },
    [salvarAgora, dia],
  );
  useEffect(() => {
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [tecla]);

  // O jogo da base no motor (16c): o resultado vale na competição de base.
  if (jogoDaBase) {
    const id = (x: string) => x.replace(/-base$/, "");
    return (
      <div className="mx-auto flex min-h-dvh max-w-7xl flex-col gap-4 p-4 lg:p-6">
        <AoVivo
          opcoes={jogoDaBase.opcoes}
          clubes={{
            casa: mundo.clube(id(jogoDaBase.opcoes.casa.id)),
            fora: mundo.clube(id(jogoDaBase.opcoes.fora.id)),
          }}
          humano={null}
          rotuloNovo={t("Voltar à base")}
          onTerminou={(r) =>
            mudar((x) => registrarJogoDaBase(x, mundo, jogoDaBase.competicao, jogoDaBase.indice, r))
          }
          onNovo={() => setJogoDaBase(null)}
        />
      </div>
    );
  }

  // O coletivo do treino (16c): titulares contra reservas, só para assistir.
  if (coletivo) {
    const clubeDoColetivo = mundo.clube(c.clube);
    return (
      <div className="mx-auto flex min-h-dvh max-w-7xl flex-col gap-4 p-4 lg:p-6">
        <AoVivo
          opcoes={coletivo}
          clubes={{ casa: clubeDoColetivo, fora: clubeDoColetivo }}
          humano={null}
          rotuloNovo={t("Voltar ao treino")}
          onNovo={() => setColetivo(null)}
        />
      </div>
    );
  }

  if (dia === "jogo" && jogo) {
    const lado = jogo.x.mando === "casa" ? "casa" : "fora";
    return (
      <div className="mx-auto flex min-h-dvh max-w-7xl flex-col gap-4 p-4 lg:p-6">
        {telaDeComemoracao}
        <AoVivo
          espera={comemoracoes.momento?.tipo === "jogo-grande"}
          opcoes={jogo.opcoes}
          clubes={{
            casa: clubeOuSelecao(mundo, jogo.opcoes.casa.id),
            fora: clubeOuSelecao(mundo, jogo.opcoes.fora.id),
          }}
          humano={lado}
          rotuloNovo={t("Voltar à carreira")}
          historicoDe={(id) => <HistoricoDoJogador c={jogo.antes} id={id} />}
          onTerminou={(r) => mudar((x) => registrarJogo(x, mundo, jogo.x.id, r))}
          plantao={{
            abas: abasDoPlantao(jogo.antes, mundo, jogo.x, jogo.plantao),
            render: (agora, aba) => (
              <Plantao
                c={jogo.antes}
                mundo={mundo}
                x={jogo.x}
                jogos={jogo.plantao}
                agora={agora}
                aba={aba}
              />
            ),
            faixa: (agora) => <FaixaDoPlantao mundo={mundo} jogos={jogo.plantao} agora={agora} />,
          }}
          onNovo={() => {
            setJogo(null);
            setDia("hub");
            setAba("inicio");
          }}
        />
      </div>
    );
  }

  const adversarioHoje = hoje ? clubeOuSelecao(mundo, hoje.adversario) : undefined;
  // O botão grande do Início (16c): o jogo de hoje ou o avanço até o próximo.
  const acaoDoInicio: AcaoDoInicio | undefined = hoje
    ? {
        rotulo: t("Ir para o jogo"),
        onClick: () => {
          comemoracoes.abrirJogoDoDia(hoje);
          setDia("pre-jogo");
        },
      }
    : proximo
      ? { rotulo: t("Ir até o próximo jogo"), onClick: avanco.comecar, disabled: avanco.ativo }
      : undefined;

  return (
    <div className="flex min-h-dvh flex-col">
      {telaDeComemoracao}
      {!telaDeComemoracao && (telaDaCerimonia || telaDoAnuncio)}
      {janela === "opcoes" && (
        <Janela titulo={t("Opções")} onFechar={() => setJanela(null)}>
          <Opcoes />
        </Janela>
      )}
      {janela === "atalhos" && (
        <Janela titulo={t("Atalhos")} onFechar={() => setJanela(null)}>
          <div className="grid gap-6 md:grid-cols-2">
            <ListaDeAtalhos titulo={t("Na carreira")} atalhos={ATALHOS_DA_CARREIRA} />
            <ListaDeAtalhos titulo={t("Na partida")} atalhos={ATALHOS_DA_PARTIDA} />
          </div>
        </Janela>
      )}
      <header className="border-b border-placar-borda bg-gradient-to-b from-topo to-placar shadow-[0_6px_18px_rgba(0,0,0,0.35)]">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-6 gap-y-3 px-4 py-3 lg:px-7">
          {clube && <Escudo clube={clube} tamanho={46} relevo />}
          <div className="min-w-[min(17rem,70%)] flex-1">
            <h1
              className={`truncate font-placar leading-none font-black ${(clube?.nomeCurto.length ?? 0) > 16 ? "text-3xl" : "text-4xl"}`}
            >
              {clube?.nomeCurto}
            </h1>
            <p className="text-[13px] text-suave">
              {c.tecnico}, {dataPorExtenso(c.data)}
              {pais
                ? t(", temporada {nomeTemporada}", { nomeTemporada: nomeTemporada(pais, c.data) })
                : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Moral valor={c.moral} />
            {!semClube && (
              <>
                <Medidor
                  rotulo={t("Torcida")}
                  valor={c.torcida ?? 60}
                  cor="#f4c430"
                  texto={textoDaTorcida(c.torcida ?? 60)}
                />
                <Medidor
                  rotulo={t("Diretoria")}
                  valor={diretoriaDe(c).confianca}
                  cor="#7cc4f5"
                  texto={NOME_DA_CONFIANCA[faixaDaConfianca(diretoriaDe(c).confianca)]}
                />
                <span className="rounded-lg border border-placar-borda bg-fundo px-3 py-2 text-sm text-[#c9d4dc]">
                  {t("Caixa")} <b className="text-white">{dinheiro(caixaDe(c, mundo))}</b>
                </span>
              </>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {hoje ? (
              <Botao
                variante="primario"
                onClick={() => {
                  if (hoje) comemoracoes.abrirJogoDoDia(hoje);
                  setDia("pre-jogo");
                }}
              >
                {hoje.selecao
                  ? t("Jogo da seleção: {nomeCurto}", {
                      nomeCurto: adversarioHoje?.nomeCurto ?? hoje.adversario,
                    })
                  : t("Dia de jogo: {nomeCurto}", {
                      nomeCurto: adversarioHoje?.nomeCurto ?? hoje.adversario,
                    })}
              </Botao>
            ) : (
              <>
                <Botao disabled={avanco.ativo} onClick={avanco.umDia}>
                  {t("Avançar um dia")}
                </Botao>
                {c.perfil?.demitido?.esperando && !proximo ? (
                  <Botao
                    variante="primario"
                    title={t("Avança até chegar um convite novo")}
                    disabled={avanco.ativo}
                    onClick={avanco.comecar}
                  >
                    {t("Esperar o próximo convite")}
                  </Botao>
                ) : (
                  <Botao
                    variante="primario"
                    title={
                      proximo
                        ? undefined
                        : t("Nenhum jogo marcado: marque um amistoso na aba Jogos")
                    }
                    disabled={!proximo || avanco.ativo}
                    onClick={avanco.comecar}
                  >
                    {proximo
                      ? t("Ir até o próximo jogo ({diasEntre} dias)", {
                          diasEntre: diasEntre(c.data, proximo.data),
                        })
                      : t("Sem jogos marcados")}
                  </Botao>
                )}
              </>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col md:flex-row">
        {dia !== "pre-jogo" && (
          <aside className="flex flex-col gap-3 border-placar-borda bg-[#0f1b26] p-2 md:w-56 md:shrink-0 md:border-r md:p-3">
            <nav
              className="flex gap-0.5 overflow-x-auto md:flex-col md:overflow-visible"
              aria-label={t("Seções da carreira")}
            >
              {ABAS.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  aria-current={aba === a.id ? "page" : undefined}
                  onClick={() => setAba(a.id)}
                  title={t("Tecla {tecla}", { tecla: a.tecla.toUpperCase() })}
                  className={`flex shrink-0 items-center justify-between gap-2 rounded-lg px-3.5 py-2.5 text-left text-sm whitespace-nowrap ${
                    aba === a.id
                      ? "bg-aba font-bold text-white shadow-[inset_3px_0_0_var(--color-canarinho)]"
                      : "text-[#c9d4dc] hover:bg-[#1b2b3b] hover:text-white"
                  }`}
                >
                  {a.nome}
                  <AvisoNaAba aviso={aba === a.id ? undefined : avisosAbas[a.id]} />
                </button>
              ))}
            </nav>
            <div className="mt-auto flex flex-wrap gap-2 border-t border-placar-borda pt-3 text-xs text-suave md:flex-col">
              <span role="status">
                {cr.erroSalvar
                  ? t("Não salvou: {erroSalvar}", { erroSalvar: cr.erroSalvar })
                  : cr.salvoEm
                    ? t("Salvo às {hora}", {
                        hora: new Date(cr.salvoEm).toLocaleTimeString(locale(), {
                          hour: "2-digit",
                          minute: "2-digit",
                        }),
                      })
                    : t("Salvando…")}
              </span>
              <Botao onClick={() => void cr.salvarAgora()}>{t("Salvar (F2)")}</Botao>
              <Botao className="hidden md:block" onClick={() => exportarCarreira(c, cr.nomeClube)}>
                {t("Baixar arquivo")}
              </Botao>
              <Botao onClick={onSair}>{t("Menu")}</Botao>
            </div>
          </aside>
        )}
        <main className="flex min-w-0 flex-1 flex-col gap-4 p-4 lg:p-6">
          <PainelDoAvanco c={c} mundo={mundo} avanco={avanco} />
          <PainelDeEmprego c={c} montado={montado} mudar={mudar} />
          {!semClube && <Sondagens c={c} montado={montado} mudar={mudar} />}
          {!semClube && <Conversas c={c} montado={montado} mudar={mudar} />}
          {c.versaoBanco !== montado.banco.meta.versao && (
            <p className="rounded border border-[#ffa64d]/40 bg-[#ffa64d]/10 px-3 py-2 text-sm text-[#ffc38a]">
              {t(
                "O banco do jogo foi atualizado ({versaoBanco} para {versao}) depois que esta carreira começou. Ela continua, mas jogadores que mudaram no banco podem aparecer diferentes.",
                { versaoBanco: c.versaoBanco, versao: montado.banco.meta.versao },
              )}
            </p>
          )}
          {dia === "pre-jogo" && hoje ? (
            <section className={`flex flex-col gap-3 p-4 md:p-5 ${PAINEL}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-placar text-3xl font-bold">
                  {hoje.selecao
                    ? t("{jogo}: {nos} x {eles}", {
                        jogo: nomeDoCompromisso(c, mundo, hoje),
                        nos:
                          hoje.mando === "casa"
                            ? (mundo.pais(hoje.selecao)?.nome ?? hoje.selecao)
                            : (adversarioHoje?.nomeCurto ?? hoje.adversario),
                        eles:
                          hoje.mando === "casa"
                            ? (adversarioHoje?.nomeCurto ?? hoje.adversario)
                            : (mundo.pais(hoje.selecao)?.nome ?? hoje.selecao),
                      })
                    : `${nomeDoCompromisso(c, mundo, hoje)}: ${hoje.mando === "casa" ? t("contra o") : t("na casa do")} ${adversarioHoje?.nomeCurto ?? ""}`}
                </h2>
                <div className="flex gap-2">
                  <Botao onClick={() => setDia("hub")}>{t("Voltar")}</Botao>
                  <Botao
                    variante="primario"
                    disabled={titularesFora.length + reservasFora.length > 0}
                    title={
                      titularesFora.length + reservasFora.length > 0
                        ? t("Tire os jogadores que não podem jogar antes de começar.")
                        : undefined
                    }
                    onClick={() => {
                      comemoracoes.entrarNoJogo(hoje);
                      setJogo({
                        opcoes: partidaDoCompromisso(c, mundo, hoje),
                        x: hoje,
                        antes: c,
                        plantao: plantaoDoCompromisso(c, mundo, hoje),
                      });
                      setDia("jogo");
                    }}
                  >
                    {t("Começar o jogo")}
                  </Botao>
                </div>
              </div>
              {titularesFora.length + reservasFora.length > 0 && (
                <div
                  role="alert"
                  className="flex flex-col gap-2 rounded-md border border-[#ff8a7a]/50 bg-[#ff8a7a]/10 px-3 py-2 text-sm"
                >
                  <p className="font-bold text-[#ffb3a8]">
                    {t("O jogo não pode começar com quem não tem condição de jogar.")}
                  </p>
                  <ul className="flex flex-col gap-0.5">
                    {[...titularesFora, ...reservasFora].map((id) => (
                      <li key={id}>
                        {t("{jogador} ({motivo}) está {onde}.", {
                          jogador: nomeDoJogador(id),
                          motivo: avisosHoje.get(id) ?? t("indisponível"),
                          onde: titularesFora.includes(id)
                            ? t("entre os titulares")
                            : t("no banco"),
                        })}
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs text-suave">
                    {t(
                      "Troque cada um na escalação abaixo ou deixe o jogo escolher os melhores disponíveis para essas vagas.",
                    )}
                  </p>
                  <div>
                    <Botao onClick={tirarIndisponiveis}>
                      {t("Trocar pelos melhores disponíveis")}
                    </Botao>
                  </div>
                </div>
              )}
              <SubAbas
                rotulo={t("Partes do pré-jogo")}
                atual={partePreJogo}
                onMudar={setPartePreJogo}
                abas={[
                  { id: "escalacao", nome: t("Escalação") },
                  { id: "tatica", nome: t("Tática") },
                  { id: "adversario", nome: t("Adversário e marcação") },
                  { id: "bolas", nome: t("Capitão e bolas paradas") },
                ]}
              />
              {partePreJogo === "adversario" && opcoesHoje && (
                <div className="flex flex-col gap-4">
                  <RelatorioDoAdversario
                    opcoes={opcoesHoje}
                    analista={comissaoDe(c, mundo).analista}
                  />
                  <MarcacaoNoCampo
                    opcoes={opcoesHoje}
                    marcacao={
                      c.marcacaoIndividual?.data === c.data ? c.marcacaoIndividual : undefined
                    }
                    onMarcar={(escolha) => mudar((x) => definirMarcacaoIndividual(x, escolha))}
                    corNossa={mundo.clube(c.clube)?.cores.primaria ?? "#f4c430"}
                    corDeles={adversarioHoje?.cores.primaria ?? "#9fb0bf"}
                  />
                </div>
              )}
              {partePreJogo === "tatica" && (
                <Tatica c={c} mudar={mudar} vagas={escalacaoHoje.vagas} />
              )}
              {partePreJogo === "escalacao" && (
                <EditorEscalacao
                  jogadores={jogadoresHoje}
                  valor={escalacaoHoje}
                  onMudar={mudarEscalacaoHoje}
                  tamanhoBanco={bancoDeHoje}
                  {...(competicaoDeHoje ? { competicaoDoBanco: competicaoDeHoje.nome } : {})}
                  avisos={avisosHoje}
                  icones={iconesHoje}
                  historicoDe={historicoDe}
                  individuaisDe={(id) => c.individuais?.[id]}
                  entrosamentoDe={(id) => entrosamentoDe(estadoDe(c, id))}
                  nacionalidadeDe={(id) => mundo.jogador(id)?.nacionalidade}
                  onIndividuais={(id, ind) =>
                    mudar((x) => ({ ...x, individuais: { ...x.individuais, [id]: ind } }))
                  }
                  indisponiveis={foraDeHoje}
                  guardadas={c.formacoesSalvas}
                  onGuardar={(f) =>
                    mudar((x) => ({
                      ...x,
                      formacoesSalvas: [...x.formacoesSalvas.filter((g) => g.nome !== f.nome), f],
                    }))
                  }
                />
              )}
              {partePreJogo === "bolas" && (
                <Cobradores
                  jogadores={jogadoresHoje}
                  valor={selecaoHoje ? c.selecao?.cobradores : c.cobradores}
                  onMudar={(cobradores) =>
                    mudar((x) =>
                      selecaoHoje && x.selecao
                        ? { ...x, selecao: { ...x.selecao, cobradores } }
                        : { ...x, cobradores },
                    )
                  }
                  capitao={
                    selecaoHoje
                      ? {
                          atual: capitaoDaSelecao(c, mundo),
                          onEscolher: (id: string) =>
                            mudar((x) => escolherCapitaoDaSelecao(x, mundo, id)),
                          lideranca: liderancaDe,
                        }
                      : {
                          atual: capitaoDe(c, mundo),
                          onEscolher: (id: string) => mudar((x) => escolherCapitao(x, mundo, id)),
                          lideranca: liderancaDe,
                        }
                  }
                />
              )}
            </section>
          ) : (
            <>
              <section
                className={
                  abaVisivel && ABAS_NO_VISUAL_NOVO.has(abaVisivel) ? "" : `${PAINEL} p-4 md:p-5`
                }
              >
                {abaVisivel === null ? (
                  <p className="text-sm text-suave">
                    {t(
                      "Sem clube: o {clube} agora é da CPU. Plantel, escalação, base, mercado e finanças voltam quando você assumir um clube.",
                      { clube: mundo.clube(c.clube)?.nomeCurto ?? c.clube },
                    )}
                  </p>
                ) : null}
                {abaVisivel === "inicio" && (
                  <Inicio
                    c={c}
                    montado={montado}
                    avisos={avisos}
                    entrosamento={
                      semClube
                        ? undefined
                        : entrosamentoDoTime(c, escalacao.titulares, escalacao.formacao)
                    }
                    acao={acaoDoInicio}
                    onJogos={() => setAba("jogos")}
                    onEscalacao={() => setAba("escalacao")}
                  />
                )}
                {abaVisivel === "plantel" && (
                  <div className="flex flex-col gap-3">
                    <SubAbas
                      rotulo={t("Partes do plantel")}
                      atual={parteDoPlantel}
                      onMudar={setParteDoPlantel}
                      abas={[
                        { id: "elenco", nome: t("Elenco e treino") },
                        { id: "comissao", nome: t("Comissão técnica") },
                      ]}
                    />
                  </div>
                )}
                {abaVisivel === "plantel" && parteDoPlantel === "comissao" && (
                  <ComissaoTecnica
                    c={c}
                    mundo={mundo}
                    mudar={mudar}
                    onBase={() => setAba("base")}
                  />
                )}
                {abaVisivel === "plantel" && parteDoPlantel === "elenco" && (
                  <div className="flex flex-col gap-3">
                    <PlanoDeTreino
                      c={c}
                      mudar={mudar}
                      semColetivo={semColetivoHoje(c)}
                      nomeDe={(id) => mundo.jogador(id)?.nome ?? id}
                      onAssistir={
                        partidaDoColetivo(c, mundo)
                          ? () => {
                              const o = partidaDoColetivo(c, mundo);
                              if (o && !semColetivoHoje(c)) {
                                mudar((x) => assistirAoColetivo(x));
                                setColetivo({
                                  ...o,
                                  // No 11 contra 11, titulares contra reservas; nos reduzidos,
                                  // o time de colete contra o sem colete.
                                  casa: {
                                    ...o.casa,
                                    nome: o.casa.id === c.clube ? t("Titulares") : t("Com colete"),
                                  },
                                  fora: {
                                    ...o.fora,
                                    nome: o.casa.id === c.clube ? t("Reservas") : t("Sem colete"),
                                  },
                                });
                              }
                            }
                          : undefined
                      }
                    />
                    <Plantel
                      c={c}
                      montado={montado}
                      mudar={mudar}
                      escalacao={escalacao}
                      onEscalacao={mudarEscalacao}
                    />
                  </div>
                )}
                {abaVisivel === "selecoes" && <Selecoes c={c} montado={montado} mudar={mudar} />}
                {abaVisivel === "base" && (
                  <Base
                    c={c}
                    montado={montado}
                    mudar={mudar}
                    onAssistirJogo={() => {
                      const p = partidaDaBase(c, mundo);
                      if (!p) return;
                      const categoria = p.sub17 ? t("sub-17") : t("sub-20");
                      setJogoDaBase({
                        ...p,
                        opcoes: {
                          ...p.opcoes,
                          casa: { ...p.opcoes.casa, nome: `${p.opcoes.casa.nome} ${categoria}` },
                          fora: { ...p.opcoes.fora, nome: `${p.opcoes.fora.nome} ${categoria}` },
                        },
                      });
                    }}
                  />
                )}
                {abaVisivel === "mercado" && <Mercado c={c} montado={montado} mudar={mudar} />}
                {abaVisivel === "financas" && <Financas c={c} montado={montado} mudar={mudar} />}
                {abaVisivel === "escalacao" && parteDaEscalacao === "tatica" && (
                  <div className="flex flex-col gap-3">
                    <ParteDaEscalacao parte={parteDaEscalacao} onParte={setParteDaEscalacao} />
                    <TelaDeTatica c={c} mudar={mudar} vagas={escalacao.vagas} />
                  </div>
                )}
                {abaVisivel === "escalacao" && parteDaEscalacao === "escalacao" && (
                  <div className="flex flex-col gap-3">
                    <ParteDaEscalacao parte={parteDaEscalacao} onParte={setParteDaEscalacao} />
                    <BarraDeEntrosamento
                      c={c}
                      titulares={escalacao.titulares}
                      formacao={escalacao.formacao}
                    />
                    <EditorEscalacao
                      jogadores={jogadores}
                      valor={escalacao}
                      onMudar={mudarEscalacao}
                      tamanhoBanco={bancoDoProximo}
                      {...(competicaoDoProximo
                        ? { competicaoDoBanco: competicaoDoProximo.nome }
                        : {})}
                      avisos={avisos}
                      icones={icones}
                      historicoDe={historicoDe}
                      individuaisDe={(id) => c.individuais?.[id]}
                      entrosamentoDe={(id) => entrosamentoDe(estadoDe(c, id))}
                      nacionalidadeDe={(id) => mundo.jogador(id)?.nacionalidade}
                      onIndividuais={(id, ind) =>
                        mudar((x) => ({ ...x, individuais: { ...x.individuais, [id]: ind } }))
                      }
                      indisponiveis={foraDeHoje}
                      guardadas={c.formacoesSalvas}
                      onGuardar={(f) =>
                        mudar((x) => ({
                          ...x,
                          formacoesSalvas: [
                            ...x.formacoesSalvas.filter((g) => g.nome !== f.nome),
                            f,
                          ],
                        }))
                      }
                    />
                  </div>
                )}
                {abaVisivel === "escalacao" && parteDaEscalacao === "bolas" && (
                  <div className="flex flex-col gap-3">
                    <ParteDaEscalacao parte={parteDaEscalacao} onParte={setParteDaEscalacao} />
                    <Cobradores
                      jogadores={jogadores}
                      valor={c.cobradores}
                      onMudar={(cobradores) => mudar((x) => ({ ...x, cobradores }))}
                      capitao={{
                        atual: capitaoDe(c, mundo),
                        onEscolher: (id) => mudar((x) => escolherCapitao(x, mundo, id)),
                        lideranca: liderancaDe,
                      }}
                    />
                  </div>
                )}
                {abaVisivel === "calendario" && (
                  <Calendario c={c} montado={montado} mudar={mudar} />
                )}
                {abaVisivel === "jogos" && <Jogos c={c} montado={montado} mudar={mudar} />}
                {abaVisivel === "competicoes" && <Competicoes c={c} montado={montado} />}
                {abaVisivel === "premios" && (
                  <Premios
                    c={c}
                    montado={montado}
                    mudar={mudar}
                    onVerCerimonia={() => setReverCerimonia(true)}
                  />
                )}
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

/** As teclas de função do Brasfoot, no lugar equivalente do NewBras. */
function destinoDoAtalho(e: KeyboardEvent): Aba | null {
  if (e.ctrlKey || e.metaKey) {
    const k = e.key.toLowerCase();
    return k === "f" ? "financas" : k === "t" ? "calendario" : null;
  }
  const mapa: Partial<Record<string, Aba>> = {
    F4: "jogos",
    F5: "competicoes",
    F6: "financas",
    F7: "inicio",
    F8: "mercado",
    F9: "jogos",
  };
  return mapa[e.key] ?? null;
}

function AvisoNaAba({ aviso }: { aviso: AvisoDaAba | undefined }) {
  if (!aviso) return null;
  return (
    <span
      className={`ml-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 align-middle text-[10px] font-bold ${aviso.urgente ? "bg-[#e74c3c] text-white" : "bg-canarinho text-placar"}`}
      title={aviso.urgente ? t("Espera uma ação sua") : t("Novidades desde a última visita")}
    >
      {aviso.n > 9 ? "9+" : aviso.n}
    </span>
  );
}

function Moral({ valor }: { valor: number }) {
  const texto =
    valor >= 75
      ? t("Empolgado")
      : valor >= 58
        ? t("Confiante")
        : valor >= 42
          ? t("Tranquilo")
          : valor >= 25
            ? t("Abalado")
            : t("Em crise");
  return <Medidor rotulo={t("Moral")} valor={valor} cor="#7ed37a" texto={texto} />;
}

/** Barrinha do topo (moral, torcida, diretoria): nome, situação em palavras e o valor na barra. */
function Medidor({
  rotulo,
  valor,
  cor,
  texto,
}: {
  rotulo: string;
  valor: number;
  cor: string;
  texto: string;
}) {
  return (
    <div
      className="w-[8.75rem] text-sm"
      title={t("{rotulo}: {valor} de 100", { rotulo, valor: Math.round(valor) })}
    >
      <p className="flex justify-between gap-1 text-xs text-suave">
        {rotulo} <b className="text-cal">{texto}</b>
      </p>
      <div className="mt-1 h-1.5 rounded-full bg-placar-borda">
        <div
          className="h-full rounded-full"
          style={{ width: `${Math.max(0, Math.min(100, valor))}%`, background: cor }}
        />
      </div>
    </div>
  );
}

function textoDaTorcida(v: number): string {
  return v >= 75
    ? t("Empolgada")
    : v >= 55
      ? t("Apoiando")
      : v >= 40
        ? t("Dividida")
        : v >= 25
          ? t("Impaciente")
          : t("Revoltada");
}

const NOME_DA_CONFIANCA: Record<ReturnType<typeof faixaDaConfianca>, string> = {
  prestigiado: t("Prestigiado"),
  estavel: t("Estável"),
  pressionado: t("Pressionado"),
  ameacado: t("Ameaçado"),
};

/** Escalação e tática, lado a lado na mesma aba. */
type ParteEscalacao = "escalacao" | "tatica" | "bolas";

/** Abas que já montam os próprios painéis (16c, parte 9): sem a moldura de fora. */
const ABAS_NO_VISUAL_NOVO = new Set<string>([
  "inicio",
  "calendario",
  "jogos",
  "competicoes",
  "selecoes",
  "base",
  "mercado",
  "financas",
  "premios",
]);

function ParteDaEscalacao({
  parte,
  onParte,
}: {
  parte: ParteEscalacao;
  onParte: (p: ParteEscalacao) => void;
}) {
  return (
    <SubAbas
      rotulo={t("Escalação e tática")}
      atual={parte}
      onMudar={onParte}
      abas={[
        { id: "escalacao", nome: t("Escalação") },
        { id: "tatica", nome: t("Tática") },
        { id: "bolas", nome: t("Capitão e bolas paradas") },
      ]}
    />
  );
}

function Tatica({
  c,
  mudar,
  vagas,
}: {
  c: CarreiraT;
  mudar: (f: (x: CarreiraT) => CarreiraT) => void;
  vagas: readonly Vaga[];
}) {
  const tatica = normalizarTatica(c.tatica);
  // No pré-jogo, a tática tem a aba dela: aberta, com o estilo atual no título.
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-bold">
        {t("Tática:")} <span className="text-canarinho">{NOME_DO_ESTILO[tatica.estilo]}</span>
      </p>
      <TelaDeTatica c={c} mudar={mudar} vagas={vagas} />
    </div>
  );
}

/** Escalação do motor no formato do editor (vagas copiadas, uma função por vaga). */
function paraEditavel(e: Escalacao): EscalacaoEditavel {
  const vagas = (e.vagas ?? FORMACOES[e.formacao === "personalizada" ? "4-4-2" : e.formacao]).map(
    (v) => ({ ...v }),
  );
  return {
    formacao: e.formacao,
    vagas,
    titulares: [...e.titulares],
    reservas: [...e.reservas],
    papeis: vagas.map((_, i) => e.papeis?.[i] ?? null),
  };
}
