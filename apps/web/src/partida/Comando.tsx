/**
 * O painel do técnico durante o jogo: formação e trocas, instruções, planos e gritos. Serve às duas
 * telas de partida (a de abas e a cheia): só conhece as ordens que um jogo aceita.
 */
import { useState, type ReactNode } from "react";
import {
  FORMACOES,
  NOMES_FORMACOES,
  type Formacao,
  type GritoDoTecnico,
  type LadoCampo,
  type PartidaTR,
  type ReacaoAoGrito,
  type TimePartida,
} from "@newbras/engine";
import { EditorFormacao } from "../components/EditorFormacao";
import { PainelDeTatica } from "../components/PainelDeTatica";
import { estiloCampo } from "../editor/ui";
import { t } from "@newbras/textos";

/** O que o técnico pergunta e manda num jogo em andamento. */
export type PartidaDoTecnico = Pick<
  PartidaTR,
  | "emCampo"
  | "machucadosEmCampo"
  | "condicoes"
  | "humor"
  | "reservas"
  | "trocasRestantes"
  | "trocasEsperando"
  | "tatica"
  | "vagas"
  | "papeisEscolhidos"
  | "planoAtivo"
  | "usarPlano"
  | "mudarTatica"
  | "mudarFormacao"
  | "trocarVagas"
  | "individuais"
  | "mudarIndividuais"
  | "mudarPapel"
  | "substituir"
  | "gritoAtivo"
  | "podeGritar"
  | "gritar"
>;

/**
 * Painel do técnico: instruções, formação e trocas (arrastando do banco para o campo) durante o
 * jogo.
 */
export function Comando({
  parte,
  lado,
  time,
  partida,
  porId,
  onMudou,
  historicoDe,
}: {
  /** "time": formação e trocas no campo; "instrucoes": como o time joga. */
  parte: "time" | "instrucoes";
  lado: LadoCampo;
  time: TimePartida;
  partida: PartidaDoTecnico;
  porId: Map<string, TimePartida["jogadores"][number]>;
  onMudou: () => void;
  historicoDe: ((id: string) => ReactNode) | undefined;
}) {
  const emCampo = partida.emCampo(lado);
  const machucados = new Set(partida.machucadosEmCampo(lado));
  const condicoes = partida.condicoes(lado);
  const humores = partida.humor(lado);
  const reservas = partida.reservas(lado);
  const restantes = partida.trocasRestantes(lado);
  const esperando = partida.trocasEsperando(lado);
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
      {parte === "instrucoes" && time.planos && (
        <div className="mb-3 flex flex-wrap items-center gap-2 rounded-md bg-white/5 p-3">
          <span className="text-sm font-bold text-canarinho">{t("Plano em uso")}</span>
          {(["A", "B", "C"] as const).map((l, i) => {
            const existe = l === "A" || !!time.planos?.[l];
            const ativo = partida.planoAtivo(lado) === l;
            return (
              <button
                key={l}
                type="button"
                disabled={!existe}
                aria-pressed={ativo}
                aria-keyshortcuts={`Shift+${i + 1}`}
                onClick={() => {
                  if (partida.usarPlano(lado, l)) onMudou();
                }}
                className={`rounded px-3 py-1 text-sm font-bold ${
                  ativo
                    ? "bg-canarinho text-placar"
                    : existe
                      ? "bg-white/10 hover:bg-white/20 focus-visible:bg-white/20"
                      : "cursor-not-allowed bg-white/5 text-suave"
                }`}
              >
                {t("Plano {plano}", { plano: l })}
              </button>
            );
          })}
          <span className="text-xs text-suave">{t("Atalho: Shift + 1, 2 ou 3.")}</span>
        </div>
      )}
      {parte === "instrucoes" && <Gritos lado={lado} partida={partida} onMudou={onMudou} />}
      {parte === "instrucoes" && (
        <PainelDeTatica
          tatica={tatica}
          onMudar={(nova) => {
            partida.mudarTatica(lado, nova);
            onMudou();
          }}
        />
      )}
      {parte === "time" && (
        <section className="flex h-full min-h-[26rem] flex-col gap-1 [@media(max-height:480px)]:min-h-0">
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
            {esperando.map(([sai, entra]) => (
              <p key={sai} className="rounded bg-canarinho/15 px-2 py-1 text-xs text-canarinho">
                {t("{entra} entra no lugar de {sai} na próxima bola parada.", {
                  entra: porId.get(entra)?.nome ?? "",
                  sai: porId.get(sai)?.nome ?? "",
                })}
              </p>
            ))}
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
              historicoDe={historicoDe}
              individuaisDe={(id) => partida.individuais(lado)[id]}
              onIndividuais={(id, ind) => {
                partida.mudarIndividuais(lado, id, ind);
                onMudou();
              }}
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

const GRITOS: { tipo: GritoDoTecnico; nome: string; dica: string }[] = [
  {
    tipo: "exigir",
    nome: t("Exigir mais"),
    dica: t(
      "Perdendo ou empatando, o time rende 3% a mais por 10 minutos (com moral baixa, sente a pressão). Ganhando por mais de 1, não muda nada.",
    ),
  },
  {
    tipo: "elogiar",
    nome: t("Elogiar"),
    dica: t(
      "Ganhando ou empatando, 2% a mais por 10 minutos. Perdendo, não convence; goleando, o time relaxa ainda mais.",
    ),
  },
  {
    tipo: "acalmar",
    nome: t("Acalmar"),
    dica: t("30% menos faltas e cartões por 10 minutos, com um pouco menos de intensidade."),
  },
  {
    tipo: "concentracao",
    nome: t("Cobrar concentração"),
    dica: t("1% a mais por 10 minutos; a partir dos 75 minutos, 2,5% para segurar o resultado."),
  },
];

/** Gritos da beira do campo (17j): um a cada 10 minutos de jogo, cada um vale 10 minutos. */
function Gritos({
  lado,
  partida,
  onMudou,
}: {
  lado: LadoCampo;
  partida: PartidaDoTecnico;
  onMudou: () => void;
}) {
  const [reacao, setReacao] = useState<{ tipo: GritoDoTecnico; como: ReacaoAoGrito } | null>(null);
  const ativo = partida.gritoAtivo(lado);
  const pode = partida.podeGritar(lado);
  const nome = (tipo: GritoDoTecnico) => GRITOS.find((g) => g.tipo === tipo)?.nome ?? tipo;
  return (
    <div className="mb-3 flex flex-wrap items-center gap-2 rounded-md bg-white/5 p-3">
      <span className="text-sm font-bold text-canarinho">{t("Gritos da beira do campo")}</span>
      {GRITOS.map((g) => (
        <button
          key={g.tipo}
          type="button"
          disabled={!pode}
          title={g.dica}
          aria-pressed={ativo === g.tipo}
          onClick={() => {
            const como = partida.gritar(lado, g.tipo);
            if (como) {
              setReacao({ tipo: g.tipo, como });
              onMudou();
            }
          }}
          className={`rounded px-3 py-1 text-sm font-bold ${
            ativo === g.tipo
              ? "bg-canarinho text-placar"
              : pode
                ? "bg-white/10 hover:bg-white/20 focus-visible:bg-white/20"
                : "cursor-not-allowed bg-white/5 text-suave"
          }`}
        >
          {g.nome}
        </button>
      ))}
      <span className="text-xs text-suave" aria-live="polite">
        {reacao && ativo === reacao.tipo
          ? reacao.como === "bem"
            ? t("{grito}: o time respondeu.", { grito: nome(reacao.tipo) })
            : reacao.como === "mal"
              ? t("{grito}: o time não reagiu bem.", { grito: nome(reacao.tipo) })
              : t("{grito}: não mudou nada agora.", { grito: nome(reacao.tipo) })
          : pode
            ? t("Um grito vale 10 minutos de jogo.")
            : t("Espere 10 minutos de jogo para gritar de novo.")}
      </span>
    </div>
  );
}
