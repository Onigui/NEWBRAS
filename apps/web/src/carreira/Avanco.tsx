/**
 * Avanço dia a dia até o próximo jogo: o calendário vira uma folha por vez e as notícias chegam na
 * hora, como no modo carreira dos jogos grandes. O técnico pode parar a qualquer momento para agir
 * na data, ou pular tudo de uma vez (com confirmação). Para sozinho no dia do jogo e quando algo
 * novo pede resposta (proposta, conversa, sondagem, convite, decisão).
 */
import { useEffect, useState, type CSSProperties } from "react";
import {
  avancarAteJogo,
  avancarDia,
  cerimoniaPendente,
  compromissoDoDia,
  dataPorExtenso,
  diasEntre,
  nomeDoCompromisso,
  proximoCompromisso,
  somarDias,
  type Carreira,
  type Mundo,
  type Noticia,
  votoPendente,
} from "@newbras/engine";
import { t } from "@newbras/textos";
import { textoDoMotor } from "../moeda";
import { Botao } from "../editor/ui";
import { BLOCO, PAINEL } from "../components/Painel";
import { Escudo } from "../components/Escudo";
import { mudarPreferencias, preferencias } from "../opcoes/preferencias";

export type VelocidadeDoAvanco = "lenta" | "normal" | "rapida";
/** Quanto tempo cada dia fica na tela antes de virar a folha. */
export const ESPERA: Record<VelocidadeDoAvanco, number> = {
  lenta: 5000,
  normal: 3000,
  rapida: 1000,
};

/** O que pede a atenção do técnico: quando cresce, o avanço para. */
function pendencias(c: Carreira): number {
  return (
    (c.propostas?.length ?? 0) +
    (c.conversas?.length ?? 0) +
    (c.sondagens?.length ?? 0) +
    (c.perfil?.convites?.length ?? 0) +
    (c.convitesAmistosos?.length ?? 0) +
    (votoPendente(c) ? 1 : 0) +
    (cerimoniaPendente(c) ? 1 : 0)
  );
}

/** O motivo de quando o próprio técnico parou (não pede atenção). */
const MOTIVO_DO_TECNICO = () => t("Avanço parado: faça o que precisar e continue quando quiser.");

export function useAvanco(
  c: Carreira,
  mundo: Mundo,
  mudar: (f: (c: Carreira) => Carreira) => void,
) {
  const [ativo, setAtivo] = useState(false);
  // Começa na velocidade escolhida nas Opções; trocar aqui vira a nova preferência.
  const [velocidade, setVelocidadeLocal] = useState<VelocidadeDoAvanco>(
    () => preferencias().velocidadeAvanco,
  );
  const setVelocidade = (v: VelocidadeDoAvanco) => {
    setVelocidadeLocal(v);
    mudarPreferencias({ velocidadeAvanco: v });
  };
  const [noticias, setNoticias] = useState<Noticia[]>([]);
  const [motivo, setMotivo] = useState<string | null>(null);
  const [inicio, setInicio] = useState<string | null>(null);
  // "Avançar um dia": passa pelo mesmo painel (com a folha do calendário), mas para no dia seguinte.
  const [soUmDia, setSoUmDia] = useState(false);

  useEffect(() => {
    if (!ativo) return;
    const id = window.setTimeout(() => {
      if (compromissoDoDia(c)) {
        setAtivo(false);
        setMotivo(t("Chegou o dia do jogo."));
        return;
      }
      const antes = pendencias(c);
      const r = avancarDia(c, mundo);
      mudar(() => r.carreira);
      if (r.novidades.length) setNoticias((n) => [...r.novidades, ...n].slice(0, 40));
      const parar =
        soUmDia && !r.parouPor && !compromissoDoDia(r.carreira) && pendencias(r.carreira) <= antes
          ? t("Um dia a mais.")
          : r.parouPor === "decisao"
            ? t("Uma decisão espera por você.")
            : r.parouPor === "evento"
              ? t("Saiu novidade do melhor do mundo.")
              : compromissoDoDia(r.carreira)
                ? t("Chegou o dia do jogo.")
                : pendencias(r.carreira) > antes
                  ? t("Algo novo pede sua resposta: veja as novidades abaixo.")
                  : null;
      if (parar) {
        setAtivo(false);
        setMotivo(parar);
      }
    }, ESPERA[velocidade]);
    return () => window.clearTimeout(id);
  }, [ativo, c, mundo, mudar, velocidade, soUmDia]);

  return {
    ativo,
    velocidade,
    setVelocidade,
    noticias,
    motivo,
    inicio,
    comecar: () => {
      setNoticias([]);
      setMotivo(null);
      setInicio(c.data);
      setSoUmDia(false);
      setAtivo(true);
    },
    umDia: () => {
      setNoticias([]);
      setMotivo(null);
      setInicio(c.data);
      setSoUmDia(true);
      setAtivo(true);
    },
    parar: () => {
      setAtivo(false);
      setMotivo(MOTIVO_DO_TECNICO());
    },
    continuar: () => {
      setMotivo(null);
      setSoUmDia(false);
      setAtivo(true);
    },
    pularTudo: () => {
      setAtivo(false);
      const r = avancarAteJogo(c, mundo);
      mudar(() => r.carreira);
      setNoticias((n) => [...r.novidades, ...n].slice(0, 40));
      setMotivo(
        r.parouPor === "evento"
          ? t("Saiu novidade do melhor do mundo.")
          : r.parouPor === "decisao"
            ? t("Uma decisão espera por você.")
            : t("Pulou até o jogo."),
      );
    },
    fechar: () => {
      setNoticias([]);
      setMotivo(null);
      setInicio(null);
    },
  };
}

export type Avanco = ReturnType<typeof useAvanco>;

const VELOCIDADES: { id: VelocidadeDoAvanco; nome: string }[] = [
  { id: "lenta", nome: "Lenta" },
  { id: "normal", nome: "Normal" },
  { id: "rapida", nome: "Rápida" },
];

/** Dias mostrados na régua até o jogo. */
const DIAS_NA_REGUA = 14;

/**
 * O avanço em pop-up na página toda (pedido do dono): a folha do calendário grande no centro vira a
 * animação dominante, com a régua dos dias até o jogo, as notícias que chegam e os controles.
 * Quando algo pede resposta, o avanço para e o motivo aparece em destaque, com o botão para ir
 * resolver. Esc para o avanço; parado, Esc fecha.
 */
export function PainelDoAvanco({
  c,
  mundo,
  avanco,
}: {
  c: Carreira;
  mundo: Mundo;
  avanco: Avanco;
}) {
  const [confirmar, setConfirmar] = useState(false);
  const aberto = avanco.ativo || !!avanco.inicio;
  const { ativo, parar, fechar } = avanco;
  useEffect(() => {
    if (!aberto) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      if (ativo) parar();
      else fechar();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [aberto, ativo, parar, fechar]);
  if (!aberto) return null;
  const proximo = proximoCompromisso(c);
  const faltam = proximo ? diasEntre(c.data, proximo.data) : null;
  const [semana, ...resto] = dataPorExtenso(c.data).split(", ");
  const dia = Number(c.data.slice(8, 10));
  const adversario = proximo ? mundo.clube(proximo.adversario) : undefined;
  const nomeDoAdversario = proximo
    ? (adversario?.nomeCurto ?? mundo.pais(proximo.adversario)?.nome ?? proximo.adversario)
    : "";
  // A régua: do começo do avanço até o dia do jogo (as últimas duas semanas, se for longe).
  const inicio = avanco.inicio ?? c.data;
  const ate = proximo?.data ?? c.data;
  const total = Math.max(1, diasEntre(inicio, ate) + 1);
  const pular = Math.max(0, total - DIAS_NA_REGUA);
  const regua = Array.from({ length: Math.min(total, DIAS_NA_REGUA) }, (_, i) =>
    somarDias(inicio, pular + i),
  );
  const podeAvancar = !compromissoDoDia(c) && !!proximo;
  // Parou por algo que pede resposta (não pelo técnico nem por "um dia a mais").
  const pedeAtencao =
    !ativo &&
    !!avanco.motivo &&
    ![MOTIVO_DO_TECNICO(), t("Um dia a mais."), t("Pulou até o jogo.")].includes(avanco.motivo);
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t("Avanço do calendário")}
      className="fixed inset-0 z-50 overflow-y-auto bg-[#08121b]/95 backdrop-blur-md"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_30%_0%,rgba(244,196,48,0.10),transparent_55%)]"
      />
      <div className="relative mx-auto flex min-h-full max-w-6xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10 lg:flex-row lg:items-stretch">
        <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
          <p
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold ${
              ativo ? "bg-[#7ed37a]/15 text-[#a8e6a4]" : "bg-white/10 text-suave"
            }`}
            aria-live="polite"
          >
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-full ${ativo ? "animate-pulse bg-[#7ed37a]" : "bg-suave"}`}
            />
            {ativo ? t("Avançando o calendário…") : t("Avanço parado")}
          </p>
          <div className="[perspective:900px]">
            <div
              key={c.data}
              className="folha-virando flex w-60 flex-col overflow-hidden rounded-[1.75rem] bg-[#f3efe4] text-[#14202b] shadow-[0_30px_70px_rgba(0,0,0,0.6),inset_0_-5px_0_rgba(0,0,0,0.08)] md:w-72"
            >
              <span className="relative bg-gradient-to-b from-[#ffd65a] to-canarinho py-2.5 text-lg font-black text-[#3a2a00] capitalize">
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 left-6 h-3 w-3 -translate-y-1/2 rounded-full bg-[#3a2a00]/30"
                />
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 right-6 h-3 w-3 -translate-y-1/2 rounded-full bg-[#3a2a00]/30"
                />
                {semana}
              </span>
              <span className="pt-4 font-placar text-[9rem] leading-[0.85] font-black md:text-[10.5rem]">
                {dia}
              </span>
              <span className="pt-2 pb-5 text-base font-bold text-[#5b6670]">
                {resto.join(", ").replace(/^\d+ de /, "")}
              </span>
            </div>
          </div>
          <div className="h-2 w-60 overflow-hidden rounded-full bg-white/10 md:w-72" aria-hidden>
            {ativo && (
              <div
                key={`${c.data}:${avanco.velocidade}`}
                className="dia-passando h-full rounded-full bg-gradient-to-r from-canarinho to-[#ffd65a]"
                style={
                  {
                    animationDuration: `${ESPERA[avanco.velocidade]}ms`,
                    "--duracao-do-dia": `${ESPERA[avanco.velocidade]}ms`,
                  } as CSSProperties
                }
              />
            )}
          </div>
          {proximo && (
            <div
              className={`flex w-full max-w-xl items-center gap-4 px-4 py-3 text-left ${PAINEL}`}
            >
              {adversario && <Escudo clube={adversario} tamanho={44} relevo />}
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">
                  {proximo.mando === "casa"
                    ? t("Próximo jogo: contra o {adversario}", { adversario: nomeDoAdversario })
                    : t("Próximo jogo: na casa do {adversario}", { adversario: nomeDoAdversario })}
                </p>
                <p className="truncate text-xs text-suave">
                  {nomeDoCompromisso(c, mundo, proximo)}
                </p>
              </div>
              <div className="text-right">
                <span className="block font-placar text-4xl leading-none font-black text-canarinho">
                  {faltam ? faltam : t("Hoje")}
                </span>
                {!!faltam && (
                  <span className="text-xs text-suave">{faltam === 1 ? t("dia") : t("dias")}</span>
                )}
              </div>
            </div>
          )}
          {proximo && regua.length > 1 && (
            <ol className="flex w-full max-w-xl gap-1" aria-label={t("Dias até o jogo")}>
              {regua.map((d) => {
                const passou = d < c.data;
                const hoje = d === c.data;
                const jogo = d === proximo.data;
                return (
                  <li
                    key={d}
                    title={`${d.slice(8, 10)}/${d.slice(5, 7)}`}
                    className={`flex h-9 min-w-0 flex-1 items-center justify-center rounded-lg text-xs font-bold tabular-nums ${
                      jogo
                        ? "bg-canarinho text-[#3a2a00]"
                        : hoje
                          ? "bg-white/15 text-white ring-2 ring-canarinho"
                          : passou
                            ? "bg-canarinho/25 text-canarinho"
                            : "bg-white/5 text-suave"
                    }`}
                  >
                    {jogo ? "⚽" : d.slice(8, 10)}
                  </li>
                );
              })}
            </ol>
          )}
          {pedeAtencao && (
            <div
              role="alert"
              className="sobe flex w-full max-w-xl flex-col items-center gap-3 rounded-2xl border-2 border-canarinho/60 bg-canarinho/10 px-5 py-4 shadow-[0_0_40px_rgba(244,196,48,0.18)]"
            >
              <p className="font-placar text-2xl leading-tight font-bold text-canarinho">
                {avanco.motivo}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <Botao variante="primario" onClick={fechar}>
                  {compromissoDoDia(c) ? t("Ir para o jogo") : t("Ver agora")}
                </Botao>
                {podeAvancar && (
                  <Botao onClick={avanco.continuar}>{t("Continuar avançando")}</Botao>
                )}
              </div>
            </div>
          )}
          {!pedeAtencao && avanco.motivo && (
            <p className="text-sm font-bold text-canarinho">{avanco.motivo}</p>
          )}
          <div className="flex w-full max-w-xl flex-col items-center gap-3">
            {!pedeAtencao && (
              <div className="flex flex-wrap justify-center gap-2">
                {ativo ? (
                  <Botao variante="primario" className="px-8! py-2.5! text-base!" onClick={parar}>
                    {t("Parar aqui")}
                  </Botao>
                ) : podeAvancar ? (
                  <Botao
                    variante="primario"
                    className="px-8! py-2.5! text-base!"
                    onClick={avanco.continuar}
                  >
                    {t("Continuar avançando")}
                  </Botao>
                ) : null}
                {!ativo && (
                  <Botao className="py-2.5!" onClick={fechar}>
                    {t("Voltar ao jogo")}
                  </Botao>
                )}
              </div>
            )}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <div
                role="radiogroup"
                aria-label={t("Velocidade do avanço")}
                className="flex rounded-xl border border-white/10 bg-fundo/60 p-1"
              >
                {VELOCIDADES.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    role="radio"
                    aria-checked={avanco.velocidade === v.id}
                    onClick={() => avanco.setVelocidade(v.id)}
                    className={`rounded-lg px-3 py-1 text-xs font-bold ${
                      avanco.velocidade === v.id
                        ? "bg-gradient-to-b from-[#ffd65a] to-canarinho text-[#3a2a00]"
                        : "text-suave hover:text-white"
                    }`}
                  >
                    {t(v.nome)}
                  </button>
                ))}
              </div>
              {podeAvancar && (
                <Botao variante="discreto" onClick={() => setConfirmar(true)}>
                  {t("Pular tudo até o jogo")}
                </Botao>
              )}
            </div>
            {confirmar && (
              <div
                role="alertdialog"
                className="flex flex-col items-center gap-2 rounded-xl border border-[#ffa64d]/50 bg-[#ffa64d]/10 px-4 py-3 text-sm"
              >
                <span>
                  {t(
                    "Pular tudo leva direto ao dia do jogo, sem parar nas notícias, propostas e conversas do caminho. Elas continuam valendo, mas você não terá a chance de agir em cada dia. Pular mesmo assim?",
                  )}
                </span>
                <div className="flex gap-2">
                  <Botao
                    variante="primario"
                    onClick={() => {
                      setConfirmar(false);
                      avanco.pularTudo();
                    }}
                  >
                    {t("Pular tudo")}
                  </Botao>
                  <Botao onClick={() => setConfirmar(false)}>{t("Cancelar")}</Botao>
                </div>
              </div>
            )}
            <p className="text-[11px] text-suave">
              {ativo ? t("Esc para parar") : t("Esc para voltar ao jogo")}
            </p>
          </div>
        </div>
        <aside className={`flex min-h-0 flex-col gap-2 p-4 lg:w-[24rem] lg:shrink-0 ${PAINEL}`}>
          <h3 className="font-placar text-2xl font-bold">
            {t("Novidades ({n})", { n: avanco.noticias.length })}
          </h3>
          <ul className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto pr-1 text-sm lg:max-h-[calc(100vh-10rem)]">
            {avanco.noticias.length === 0 && (
              <li className="text-suave">{t("Nenhuma novidade por enquanto.")}</li>
            )}
            {avanco.noticias.map((n, i) => (
              <li
                key={`${n.data}-${i}-${n.texto}`}
                className={`noticia-chegando flex items-start gap-2.5 px-3 py-2 ${BLOCO}`}
              >
                <span className="mt-0.5 shrink-0 rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-suave tabular-nums">
                  {n.data.slice(8, 10)}/{n.data.slice(5, 7)}
                </span>
                <span className="min-w-0">{textoDoMotor(n.texto, n.params)}</span>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
