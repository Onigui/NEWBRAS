/**
 * Tela de partida (Fase 7, reorganizada no Lote 2): na primeira linha o placar à esquerda e os
 * controles à direita; no meio o campo e, ao lado, as abas Instruções, Plantão, Jogos do dia e
 * Tabela ao vivo; embaixo, na largura toda, Lance a lance, Estatísticas e Notas.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { camisasDoClube, corDeTexto, type Clube } from "@newbras/data";
import {
  FORMACOES,
  NOMES_FORMACOES,
  rotuloMinuto,
  type Concentracao,
  type Estilo,
  type Evento,
  type Formacao,
  type LadoCampo,
  type Marcacao,
  type OpcoesPartida,
  type ResultadoPartida,
  type TimePartida,
} from "@newbras/engine";
import { EditorFormacao } from "../components/EditorFormacao";
import { Escudo } from "../components/Escudo";
import { Botao, Campo, estiloCampo } from "../editor/ui";
import { MiniCampo, type CorTime } from "./MiniCampo";
import { NotasAoVivo } from "./NotasAoVivo";
import { Estatisticas, LanceALance, Notas } from "./Resumo";
import { useSonsDaPartida } from "../sons/useSonsDaPartida";
import { Placas } from "./Placas";
import {
  NOME_EXIBICAO,
  NOME_VELOCIDADE,
  usePartidaAoVivo,
  type Exibicao,
  type Velocidade,
} from "./usePartidaAoVivo";
import { t } from "@newbras/textos";

const NOME_ESTILO: Record<Estilo, string> = {
  equilibrado: t("Equilibrado"),
  ataque: t("Ataque total"),
  "contra-ataque": t("Contra-ataque"),
  cadenciado: t("Cadenciado (toque de bola)"),
};
const NOME_MARCACAO: Record<Marcacao, string> = {
  leve: t("Leve"),
  pesada: t("Pesada"),
  "muito-pesada": t("Muito pesada"),
};
const NOME_CONCENTRACAO: Record<Concentracao, string> = {
  equilibrada: t("Equilibrada"),
  meio: t("Pelo meio"),
  laterais: t("Pelas laterais"),
};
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

/** Abas do plantão ao lado do campo: gols saindo, placares do dia e a tabela ao vivo. */
export type AbaDoPlantao = "plantao" | "jogos" | "tabela";
type AbaDoLado = "time" | "instrucoes" | AbaDoPlantao;
const NOME_ABA_DO_LADO: Record<AbaDoLado, string> = {
  time: t("Time"),
  instrucoes: t("Instruções"),
  plantao: t("Plantão"),
  jogos: t("Jogos do dia"),
  tabela: t("Tabela ao vivo"),
};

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
  };
  /** Parada até virar falso (a entrada do jogo grande está na tela). */
  espera?: boolean;
}

/** Cores dos times no mini-campo; se as camisas titulares forem parecidas, o visitante usa a reserva. */
function coresDosTimes(
  casa: Clube | undefined,
  fora: Clube | undefined,
): Record<LadoCampo, CorTime> {
  const cor = (c: Clube | undefined, i: number) => {
    const camisa = c ? (camisasDoClube(c)[i] ?? camisasDoClube(c)[0]) : undefined;
    const fundo = camisa?.cor1 ?? (i ? "#f1f4ec" : "#f4c430");
    return { fundo, texto: corDeTexto(fundo) };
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
}: Props) {
  const ao = usePartidaAoVivo(opcoes, espera);
  const { controle: estado, partida } = ao;
  const [classico, setClassico] = useState(false);
  const [todos, setTodos] = useState(false);
  const [aba, setAba] = useState<"lances" | "estatisticas" | "notas">("lances");
  const [notasDe, setNotasDe] = useState<LadoCampo>(humano ?? "casa");
  const fimDoJogo = !!estado.resultado;
  const abasDoLado: AbaDoLado[] = [
    ...(humano && !fimDoJogo ? (["time", "instrucoes"] as const) : []),
    ...(plantao?.abas ?? []),
  ];
  const [abaDoLado, setAbaDoLado] = useState<AbaDoLado | undefined>(abasDoLado[0]);
  const ladoAtivo = abaDoLado && abasDoLado.includes(abaDoLado) ? abaDoLado : abasDoLado[0];
  const times: Record<LadoCampo, TimePartida> = { casa: opcoes.casa, fora: opcoes.fora };
  const porId = useMemo(
    () => new Map([...opcoes.casa.jogadores, ...opcoes.fora.jogadores].map((j) => [j.id, j])),
    [opcoes],
  );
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
      if (
        (e.code !== "Space" && e.key !== "Enter") ||
        (e.target as HTMLElement).closest("input, select, textarea, button, a")
      )
        return;
      e.preventDefault();
      if (ao.rodando) ao.pausar();
      else ao.continuar();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [ao, ao.rodando]);

  const fim = estado.resultado;
  const avisado = useRef(false);
  useEffect(() => {
    if (fim && !avisado.current) {
      avisado.current = true;
      onTerminou?.(fim);
    }
  }, [fim, onTerminou]);
  // Números de agora: só calculados quando alguém vai olhar (aba aberta ou painel de trocas).
  const parcial = !fim && (aba !== "lances" || humano) ? partida.parcial() : null;
  const numerosDoJogo = fim ?? parcial;
  useSonsDaPartida(estado.eventos, partida.placar, ao.rodando, partida.terminada, humano);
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
    placar: [partida.placar[0], partida.placar[1]] as [number, number],
    fim: !!fim,
  };
  const abaBotao = (ativo: boolean) =>
    `rounded-t-md border-2 border-b-0 px-4 py-2 font-bold ${
      ativo
        ? "border-placar-borda bg-placar text-canarinho"
        : "border-transparent bg-white/5 text-suave hover:text-cal"
    }`;

  return (
    <div className="flex flex-col gap-3">
      {classico && placas(false)}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-md border-2 border-placar-borda bg-placar px-3 py-2">
        <div className="flex min-w-0 items-center gap-3">
          {clubes.casa && <Escudo clube={clubes.casa} tamanho={36} />}
          <span className="max-w-[10rem] truncate font-placar text-xl font-bold">
            {opcoes.casa.nome}
          </span>
          <span
            className="font-placar text-4xl font-black text-canarinho tabular-nums"
            aria-label={t("Placar")}
          >
            {partida.placar[0]} x {partida.placar[1]}
          </span>
          <span className="max-w-[10rem] truncate font-placar text-xl font-bold">
            {opcoes.fora.nome}
          </span>
          {clubes.fora && <Escudo clube={clubes.fora} tamanho={36} />}
          <span className="flex flex-col text-sm font-bold text-suave tabular-nums">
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
          </span>
        </div>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          {fim ? (
            <Botao variante="primario" onClick={onNovo}>
              {rotuloNovo ?? t("Novo jogo")}
            </Botao>
          ) : ao.rodando ? (
            <Botao variante="primario" onClick={ao.pausar}>
              {t("Pausar (espaço)")}
            </Botao>
          ) : (
            <Botao variante="primario" onClick={ao.continuar}>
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
          <Botao onClick={() => setClassico((c) => !c)}>
            {classico ? t("Mini-campo") : t("Modo clássico")}
          </Botao>
        </div>
      </section>

      {estado.aviso && (
        <p
          className="rounded-md border-2 border-canarinho bg-placar px-4 py-3 font-bold"
          role="status"
        >
          {estado.aviso}
        </p>
      )}

      {/* Duas colunas iguais: o campo do jogo dá a altura, e o painel ao lado rola por dentro. */}
      <div className={`grid gap-3 ${ladoAtivo ? "lg:grid-cols-2" : ""}`}>
        <div className="flex min-w-0 flex-col">
          <div className="flex items-end justify-between gap-2">
            <span className={abaBotao(true)}>{classico ? t("Lance a lance") : t("Ao vivo")}</span>
            {!classico && (
              <span className="pb-1.5 text-xs text-suave">
                {t("{nome} ataca para a {periodo}.", {
                  nome: opcoes.casa.nome,
                  periodo:
                    partida.relogio.periodo === 1 || partida.relogio.periodo === 3
                      ? "direita"
                      : "esquerda",
                })}
              </span>
            )}
          </div>
          {classico ? (
            <div className="rounded-b-md rounded-tr-md border-2 border-placar-borda bg-placar p-3 lg:aspect-[1.25]">
              <LanceALance
                eventos={estado.eventos}
                contexto={contexto}
                todos={todos}
                onTodos={() => setTodos((x) => !x)}
                recentesPrimeiro={!fim}
                altura="max-h-[24rem]"
                semMoldura
              />
            </div>
          ) : (
            <div className="relative flex flex-col justify-center rounded-b-md rounded-tr-md border-2 border-placar-borda bg-placar p-2 lg:aspect-[1.25]">
              {placas(true)}
              <MiniCampo
                anterior={exibicao.anterior}
                atual={exibicao.atual}
                fracao={exibicao.fracao}
                cores={cores}
                numeros={numeros}
                destaque={exibicao.destaque}
                {...(exibicao.destaque && ROTULO_DESTAQUE[exibicao.destaque.tipo]
                  ? { rotuloDestaque: ROTULO_DESTAQUE[exibicao.destaque.tipo] }
                  : {})}
              />
            </div>
          )}
        </div>

        {ladoAtivo && (
          <aside className="flex min-h-[28rem] min-w-0 flex-col">
            <div className="flex flex-wrap gap-1" role="tablist" aria-label={t("Ao lado do jogo")}>
              {abasDoLado.map((id) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={ladoAtivo === id}
                  className={abaBotao(ladoAtivo === id)}
                  onClick={() => setAbaDoLado(id)}
                >
                  {NOME_ABA_DO_LADO[id]}
                </button>
              ))}
            </div>
            <div className="relative flex-1 rounded-b-md rounded-tr-md border-2 border-placar-borda bg-placar">
              <div className="overflow-y-auto p-3 lg:absolute lg:inset-0">
                {(ladoAtivo === "time" || ladoAtivo === "instrucoes") && humano && !fim && (
                  <Comando
                    parte={ladoAtivo}
                    lado={humano}
                    time={times[humano]}
                    partida={partida}
                    porId={porId}
                    onMudou={ao.atualizar}
                  />
                )}
                {ladoAtivo !== "time" &&
                  ladoAtivo !== "instrucoes" &&
                  plantao?.render(agora, ladoAtivo)}
              </div>
            </div>
          </aside>
        )}
      </div>

      <section className="flex flex-col">
        <div className="flex flex-wrap gap-1" role="tablist" aria-label={t("O que ver do jogo")}>
          {(
            [
              ["lances", t("Lance a lance")],
              ["estatisticas", t("Estatísticas")],
              ["notas", t("Notas")],
            ] as const
          ).map(([id, rotulo]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={aba === id}
              className={abaBotao(aba === id)}
              onClick={() => setAba(id)}
            >
              {rotulo}
            </button>
          ))}
        </div>
        <div className="rounded-b-md rounded-tr-md border-2 border-placar-borda bg-placar p-3">
          {aba === "lances" &&
            (classico ? (
              <p className="text-sm text-suave">
                {t("No modo clássico, o lance a lance fica no lugar do campo.")}
              </p>
            ) : (
              <LanceALance
                eventos={estado.eventos}
                contexto={contexto}
                todos={todos}
                onTodos={() => setTodos((x) => !x)}
                recentesPrimeiro={!fim}
                altura="max-h-80"
                semMoldura
              />
            ))}
          {aba === "estatisticas" && numerosDoJogo && (
            <Estatisticas estatisticas={numerosDoJogo.estatisticas} semMoldura />
          )}
          {aba === "notas" && (
            <div className="flex flex-col gap-2">
              <div className="flex gap-1" role="tablist" aria-label={t("Notas de qual time")}>
                {(["casa", "fora"] as const).map((l) => (
                  <button
                    key={l}
                    type="button"
                    role="tab"
                    aria-selected={notasDe === l}
                    onClick={() => setNotasDe(l)}
                    className={`rounded-sm px-3 py-1 text-sm font-bold ${
                      notasDe === l ? "bg-canarinho text-placar" : "bg-white/10 hover:bg-white/20"
                    }`}
                  >
                    {times[l].nome}
                  </button>
                ))}
              </div>
              {fim ? (
                <Notas resultado={fim} time={times[notasDe]} lado={notasDe} semMoldura />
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
                    <p className="text-xs text-suave">
                      {t(
                        "Nota parcial, considerando o placar de agora: verde acima de 7, amarela de 6 a 7, vermelha abaixo de 6. Fôlego em vermelho: abaixo de 60%.",
                      )}
                    </p>
                  </>
                )
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

/**
 * Painel do técnico: instruções, formação e trocas (arrastando do banco para o campo) durante o
 * jogo.
 */
function Comando({
  parte,
  lado,
  time,
  partida,
  porId,
  onMudou,
}: {
  /** "time": formação e trocas no campo; "instrucoes": como o time joga. */
  parte: "time" | "instrucoes";
  lado: LadoCampo;
  time: TimePartida;
  partida: ReturnType<typeof usePartidaAoVivo>["partida"];
  porId: Map<string, TimePartida["jogadores"][number]>;
  onMudou: () => void;
}) {
  const emCampo = partida.emCampo(lado);
  const machucados = new Set(partida.machucadosEmCampo(lado));
  const condicoes = partida.condicoes(lado);
  const humores = partida.humor(lado);
  const reservas = partida.reservas(lado);
  const restantes = partida.trocasRestantes(lado);
  const tatica = partida.tatica(lado);
  const vagas = partida.vagas(lado);
  const [selecionada, setSelecionada] = useState<number | null>(null);
  const escolhidos = partida.papeisEscolhidos(lado);
  // O jogador como está agora (fôlego e humor da partida), para o cartão e a barra de fôlego.
  const agora = (id: string, vaga: number) => {
    const j = porId.get(id);
    if (!j) return null;
    const condicao = condicoes[vaga] ?? j.condicao;
    const humor = humores.get(id) ?? j.humor;
    return {
      ...j,
      ...(condicao !== undefined ? { condicao } : {}),
      ...(humor !== undefined ? { humor } : {}),
    };
  };
  const ocupantes = emCampo.map((id, i) => (id ? agora(id, i) : null));
  const [formacao, setFormacao] = useState<Formacao | "personalizada">(time.escalacao.formacao);

  return (
    <>
      {parte === "instrucoes" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <fieldset className="flex flex-col gap-2 rounded-md bg-white/5 p-3">
            <legend className="px-1 text-sm font-bold text-canarinho">{t("Com a bola")}</legend>
            <Campo rotulo={t("Estilo")}>
              <select
                className={estiloCampo}
                value={tatica.estilo}
                onChange={(e) => {
                  partida.mudarTatica(lado, { estilo: e.target.value as Estilo });
                  onMudou();
                }}
              >
                {(Object.keys(NOME_ESTILO) as Estilo[]).map((v) => (
                  <option key={v} value={v}>
                    {NOME_ESTILO[v]}
                  </option>
                ))}
              </select>
            </Campo>
            <Campo rotulo={t("Ataques")}>
              <select
                className={estiloCampo}
                value={tatica.concentracao}
                onChange={(e) => {
                  partida.mudarTatica(lado, { concentracao: e.target.value as Concentracao });
                  onMudou();
                }}
              >
                {(Object.keys(NOME_CONCENTRACAO) as Concentracao[]).map((v) => (
                  <option key={v} value={v}>
                    {NOME_CONCENTRACAO[v]}
                  </option>
                ))}
              </select>
            </Campo>
          </fieldset>
          <fieldset className="flex flex-col gap-2 rounded-md bg-white/5 p-3">
            <legend className="px-1 text-sm font-bold text-canarinho">{t("Sem a bola")}</legend>
            <Campo rotulo={t("Marcação")}>
              <select
                className={estiloCampo}
                value={tatica.marcacao}
                onChange={(e) => {
                  partida.mudarTatica(lado, { marcacao: e.target.value as Marcacao });
                  onMudou();
                }}
              >
                {(Object.keys(NOME_MARCACAO) as Marcacao[]).map((v) => (
                  <option key={v} value={v}>
                    {NOME_MARCACAO[v]}
                  </option>
                ))}
              </select>
            </Campo>
          </fieldset>
        </div>
      )}
      {parte === "time" && (
        <section className="flex h-full min-h-[26rem] flex-col gap-1">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm font-bold">
              {t("Formação")}
              <select
                className={estiloCampo.replace("w-full", "w-auto").replace("py-1.5", "py-1")}
                value={formacao}
                onChange={(e) => {
                  const valor = e.target.value as Formacao | "personalizada";
                  setFormacao(valor);
                  if (valor !== "personalizada" && partida.mudarFormacao(lado, FORMACOES[valor]))
                    onMudou();
                }}
              >
                {NOMES_FORMACOES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
                <option value="personalizada">{t("Personalizada")}</option>
              </select>
            </label>
            <p className="text-xs text-suave">
              {restantes > 0
                ? t("Trocas: arraste do banco para o campo. Pode fazer mais {restantes}.", {
                    restantes,
                  })
                : t("Sem trocas disponíveis.")}
            </p>
          </div>
          <div className="min-h-0 flex-1">
            <EditorFormacao
              vagas={vagas}
              ocupantes={ocupantes}
              papeis={escolhidos}
              machucados={machucados}
              selecionada={selecionada}
              onSelecionar={setSelecionada}
              onMudar={(novas) => {
                setFormacao("personalizada");
                if (partida.mudarFormacao(lado, novas)) onMudou();
              }}
              onTrocarVagas={(a, b, antes) => {
                partida.mudarFormacao(lado, antes);
                if (partida.trocarVagas(lado, a, b)) onMudou();
              }}
              banco={reservas.flatMap((id) => {
                const j = porId.get(id);
                return j ? [j] : [];
              })}
              bancoBloqueado={restantes > 0 ? null : t("sem trocas disponíveis")}
              semAjuda
              caber
              onPapel={(vaga, papel) => {
                partida.mudarPapel(lado, vaga, papel);
                onMudou();
              }}
              onBanco={(vaga, reserva, antes) => {
                partida.mudarFormacao(lado, antes);
                const sai = emCampo[vaga];
                if (sai && partida.substituir(lado, sai, reserva)) {
                  setSelecionada(null);
                  onMudou();
                } else onMudou();
              }}
            />
          </div>
        </section>
      )}
    </>
  );
}
