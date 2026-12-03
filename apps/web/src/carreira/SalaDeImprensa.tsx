/**
 * Sala de imprensa (17f): a coletiva como cena própria. O painel atrás do técnico repete o escudo
 * do clube, os microfones dos veículos ficam na mesa e os repórteres perguntam um de cada vez.
 * Cada resposta mostra o efeito antes de seguir; no fim, o resumo do que a coletiva mexeu. "Pular"
 * responde o resto do jeito mais neutro; com menos movimento, nada se mexe nem pisca.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  EFEITO_DA_RESPOSTA,
  efeitoDaColetiva,
  responderColetiva,
  VEICULOS,
  type Carreira,
  type Conversa,
  type PerguntaDaColetiva,
  type RespostaDaColetiva,
} from "@newbras/engine";
import { t } from "@newbras/textos";
import { Escudo } from "../components/Escudo";
import { usePreferencias } from "../opcoes/preferencias";
import type { MundoMontado } from "./useCarreira";

const ROTULO: Record<RespostaDaColetiva, string> = {
  confiante: t("Confiante: vamos vencer"),
  cauteloso: t("Cauteloso: respeito o adversário"),
  provocador: t("Provocar o adversário"),
  "elogiar-time": t("Elogiar o time"),
  "pes-no-chao": t("Pés no chão, ainda não ganhamos nada"),
  "assumir-culpa": t("A culpa é minha"),
  "cobrar-elenco": t("Cobrar o elenco em público"),
  "culpar-arbitragem": t("Culpar a arbitragem"),
  "temos-elenco": t("Temos elenco para isso"),
  "vai-fazer-falta": t("Vai fazer muita falta"),
  "respeito-craque": t("É um grande jogador, merece respeito"),
  "temos-um-plano": t("Temos um plano para ele"),
  "grupo-merece": t("O grupo merece, está trabalhando muito"),
  "nada-ganho": t("Não ganhamos nada ainda"),
  "confio-no-grupo": t("Confio neste grupo"),
  "vamos-corrigir": t("Vamos corrigir os erros"),
  "cobrar-mais": t("O time precisa entregar mais"),
  "elogiar-jogador": t("Elogiar {jogador}"),
  "merito-do-grupo": t("O mérito é de todos"),
  "defender-jogador": t("Defender {jogador}"),
  "conversar-com-ele": t("Vou conversar com ele em particular"),
  "ele-errou": t("Ele errou e sabe disso"),
  "confio-no-trabalho": t("Confio no meu trabalho"),
  "diretoria-decide": t("Quem decide é a diretoria"),
  "foco-no-proximo": t("O foco já é o próximo jogo"),
  "jogo-a-jogo": t("Vamos jogo a jogo"),
  "dedicar-a-torcida": t("A vitória é da torcida"),
  "pedir-apoio": t("Peço que continuem com a gente"),
  "torcida-tem-razao": t("A torcida tem razão de cobrar"),
};

/** O tom de antes do jogo ainda pesa depois dele. */
const PESA_NO_RESULTADO: Partial<Record<RespostaDaColetiva, string>> = {
  confiante: t("Vitória anima a torcida; derrota a irrita."),
  provocador: t("Vitória é festa; derrota irrita a torcida e a diretoria."),
};

/** Cores dos microfones (uma por veículo). */
const CORES_DOS_MICROFONES = [
  "#e8443a",
  "#2f7de1",
  "#f4c430",
  "#25a35a",
  "#f2f2f2",
  "#8a4fd8",
  "#ff8a2a",
  "#19b5c4",
];

const MIUDAS = new Set(["do", "da", "de", "das", "dos", "e"]);
const sigla = (veiculo: string) =>
  veiculo
    .split(/\s+/)
    .filter((p) => p && !MIUDAS.has(p.toLowerCase()))
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");

const sinal = (n: number) => (n > 0 ? `+${n}` : `${n}`);

interface Linha {
  rotulo: string;
  valor: number;
}

function linhasDoEfeito(
  e: { moral?: number; torcida?: number; diretoria?: number; jogador?: number },
  jogador?: string,
): Linha[] {
  const ls: Linha[] = [];
  if (e.moral) ls.push({ rotulo: t("Moral do time"), valor: e.moral });
  if (e.jogador && jogador)
    ls.push({ rotulo: t("Moral de {jogador}", { jogador }), valor: e.jogador });
  if (e.torcida) ls.push({ rotulo: t("Torcida"), valor: e.torcida });
  if (e.diretoria) ls.push({ rotulo: t("Diretoria"), valor: e.diretoria });
  return ls;
}

function Efeitos({ linhas }: { linhas: Linha[] }) {
  if (!linhas.length) return <span className="text-xs text-suave">{t("Sem efeito")}</span>;
  return (
    <span className="flex flex-wrap gap-1">
      {linhas.map((l) => (
        <span
          key={l.rotulo}
          className={`rounded-sm px-1.5 py-px text-xs font-bold ${l.valor > 0 ? "bg-[#7ed37a]/15 text-[#9be597]" : "bg-[#ff8a7a]/15 text-[#ffab9f]"}`}
        >
          {l.rotulo} {sinal(l.valor)}
        </span>
      ))}
    </span>
  );
}

/** Um microfone na mesa, com o cubo do veículo. */
function Microfone({
  veiculo,
  ativo,
  altura,
}: {
  veiculo: string;
  ativo: boolean;
  altura: number;
}) {
  const i = Math.max(0, VEICULOS.indexOf(veiculo));
  const cor = CORES_DOS_MICROFONES[i % CORES_DOS_MICROFONES.length]!;
  const escuro = cor === "#f2f2f2" || cor === "#f4c430";
  return (
    <div
      className={`flex flex-col items-center transition-transform duration-300 ${ativo ? "-translate-y-2" : ""}`}
      title={veiculo}
    >
      <div
        className={`h-10 w-8 rounded-t-full rounded-b-lg bg-[radial-gradient(circle_at_35%_30%,#5a616b,#15181c_70%)] ring-1 ${ativo ? "ring-2 ring-canarinho" : "ring-white/15"}`}
      />
      <div
        className="flex h-8 w-12 items-center justify-center rounded text-xs font-black tracking-tight shadow-md"
        style={{ background: cor, color: escuro ? "#111" : "#fff" }}
      >
        {sigla(veiculo)}
      </div>
      <div
        className="w-1.5 bg-gradient-to-r from-[#3a3f46] to-[#1b1e22]"
        style={{ height: altura }}
      />
    </div>
  );
}

export function SalaDeImprensa({
  c,
  montado,
  conversa,
  mudar,
  onFechar,
}: {
  c: Carreira;
  montado: MundoMontado;
  conversa: Conversa;
  mudar: (f: (c: Carreira) => Carreira) => void;
  onFechar: () => void;
}) {
  const { mundo } = montado;
  const parado = usePreferencias().menosMovimento;
  const perguntas: readonly PerguntaDaColetiva[] = useMemo(
    () => conversa.perguntas ?? [],
    [conversa.perguntas],
  );
  const [respostas, setRespostas] = useState<RespostaDaColetiva[]>([]);
  const [respondida, setRespondida] = useState(false);
  const k = Math.min(respostas.length - (respondida ? 1 : 0), perguntas.length);
  const fim = k >= perguntas.length;
  const pergunta = perguntas[k];
  const clube = mundo.clube(c.clube);
  const nome = (id?: string) => (id ? (mundo.jogador(id)?.nome ?? id) : "");
  const botao = useRef<HTMLButtonElement>(null);

  const sair = useCallback(() => {
    const completas = perguntas.map((p, i) => respostas[i] ?? p.neutra);
    mudar((x) => responderColetiva(x, mundo, conversa.id, completas));
    onFechar();
  }, [perguntas, respostas, mudar, mundo, conversa.id, onFechar]);

  const seguir = useCallback(() => setRespondida(false), []);

  const pular = useCallback(() => {
    setRespostas(perguntas.map((p, i) => respostas[i] ?? p.neutra));
    setRespondida(false);
  }, [perguntas, respostas]);

  const responder = (r: RespostaDaColetiva) => {
    if (respondida) return;
    setRespostas((xs) => [...xs, r]);
    setRespondida(true);
  };

  // Depois de responder, a próxima pergunta vem sozinha.
  useEffect(() => {
    if (!respondida) return;
    const id = window.setTimeout(seguir, parado ? 2200 : 1700);
    return () => window.clearTimeout(id);
  }, [respondida, seguir, parado]);

  useEffect(() => {
    botao.current?.focus();
  }, [k, respondida]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (fim) sair();
      else pular();
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [fim, sair, pular]);

  const total = useMemo(() => efeitoDaColetiva(perguntas, respostas), [perguntas, respostas]);
  const mics = useMemo(() => {
    const vistos = [...new Set(perguntas.map((p) => p.veiculo))];
    for (const v of VEICULOS) if (vistos.length < 5 && !vistos.includes(v)) vistos.push(v);
    return vistos;
  }, [perguntas]);
  const ultima = respondida ? respostas[respostas.length - 1] : undefined;
  const textoDe = (p: PerguntaDaColetiva) => t(p.texto, p.params ?? {});
  const rotuloDe = (p: PerguntaDaColetiva, r: RespostaDaColetiva) =>
    t(ROTULO[r], { jogador: nome(p.jogador) });
  const cor = clube?.cores.primaria ?? "#1b3a5a";

  return (
    <div
      className="comemoracao fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#0b1118]"
      role="dialog"
      aria-modal="true"
      aria-label={t("Sala de imprensa")}
    >
      {/* O painel atrás da mesa: o escudo e o nome do clube repetidos. */}
      <div
        className="absolute inset-x-0 top-0 h-[68%]"
        style={{ background: `linear-gradient(180deg, ${cor}55, ${cor}22 70%, transparent)` }}
        aria-hidden="true"
      >
        <div className="grid h-full grid-cols-4 place-items-center gap-y-2 overflow-hidden px-6 py-4 opacity-[0.16] sm:grid-cols-6">
          {Array.from({ length: 24 }, (_, i) =>
            (i + Math.floor(i / 6)) % 2 === 0 && clube ? (
              <Escudo key={i} clube={clube} tamanho={44} />
            ) : (
              <span key={i} className="font-placar text-lg font-black tracking-wide text-white">
                {clube?.nomeCurto ?? ""}
              </span>
            ),
          )}
        </div>
      </div>
      {!parado && pergunta && !respondida && (
        <div key={`flash-${k}`} className="flash-de-camera pointer-events-none absolute inset-0" />
      )}

      <header className="relative flex items-center justify-between gap-3 px-5 pt-4">
        <p className="font-placar text-sm font-bold text-white/80">
          {t("Coletiva de imprensa")}
          {!fim && (
            <span className="ml-2 font-normal text-white/50">
              {t("Pergunta {n} de {total}", { n: k + 1, total: perguntas.length })}
            </span>
          )}
        </p>
        <div className="flex gap-2">
          {!fim && !respostas.length && (
            <button
              type="button"
              className="rounded border border-white/25 px-2 py-0.5 text-xs text-white/80 hover:border-canarinho hover:text-canarinho"
              onClick={onFechar}
            >
              {t("Responder depois")}
            </button>
          )}
          {!fim && (
            <button
              type="button"
              className="rounded border border-white/25 px-2 py-0.5 text-xs text-white/80 hover:border-canarinho hover:text-canarinho"
              onClick={pular}
              title={t("Responde o resto do jeito mais neutro")}
            >
              {t("Pular")}
            </button>
          )}
        </div>
      </header>

      <main className="relative flex flex-1 items-center justify-center px-4 pb-2">
        {pergunta && !fim && (
          <div
            key={`p-${k}`}
            className={`w-full max-w-2xl rounded-lg border border-white/10 bg-[#0e151d]/90 p-5 shadow-2xl ${parado ? "" : "comemoracao-sobe"}`}
          >
            <p className="text-sm text-white/60">
              <span className="font-bold text-white">{pergunta.reporter}</span>
              <span className="mx-1.5 text-white/30">/</span>
              {pergunta.veiculo}
            </p>
            <p className="mt-2 text-xl leading-snug text-white sm:text-2xl">
              “{textoDe(pergunta)}”
            </p>
            {!respondida ? (
              <div className="mt-4 flex flex-col gap-1.5">
                {pergunta.opcoes.map((r, i) => (
                  <button
                    key={r}
                    ref={i === 0 ? botao : undefined}
                    type="button"
                    onClick={() => responder(r)}
                    className="group flex flex-col items-start gap-1 rounded border border-white/15 px-3 py-2 text-left hover:border-canarinho focus-visible:border-canarinho focus-visible:outline-none"
                  >
                    <span className="font-bold text-white group-hover:text-canarinho">
                      {rotuloDe(pergunta, r)}
                    </span>
                    <span className="flex flex-wrap items-center gap-1.5">
                      <Efeitos
                        linhas={linhasDoEfeito(EFEITO_DA_RESPOSTA[r], nome(pergunta.jogador))}
                      />
                      {PESA_NO_RESULTADO[r] && (
                        <span className="text-xs text-suave">{PESA_NO_RESULTADO[r]}</span>
                      )}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              ultima && (
                <div className="mt-4 flex flex-col gap-2 border-l-2 border-canarinho pl-3">
                  <p className="text-lg text-canarinho">
                    {t("{tecnico}: “{resposta}”", {
                      tecnico: c.tecnico,
                      resposta: rotuloDe(pergunta, ultima),
                    })}
                  </p>
                  <Efeitos
                    linhas={linhasDoEfeito(EFEITO_DA_RESPOSTA[ultima], nome(pergunta.jogador))}
                  />
                  <button
                    ref={botao}
                    type="button"
                    onClick={seguir}
                    className="self-start rounded border border-white/20 px-2 py-0.5 text-xs text-white/80 hover:border-canarinho hover:text-canarinho"
                  >
                    {k + 1 < perguntas.length ? t("Próxima pergunta") : t("Encerrar")}
                  </button>
                </div>
              )
            )}
          </div>
        )}

        {fim && (
          <div
            className={`w-full max-w-2xl rounded-lg border border-white/10 bg-[#0e151d]/90 p-5 shadow-2xl ${parado ? "" : "comemoracao-sobe"}`}
          >
            <h2 className="font-placar text-2xl font-bold text-white">{t("Fim da coletiva")}</h2>
            <ol className="mt-3 flex flex-col gap-2">
              {perguntas.map((p, i) => {
                const r = respostas[i] ?? p.neutra;
                return (
                  <li key={i} className="text-sm">
                    <p className="text-white/60">“{textoDe(p)}”</p>
                    <p className="text-canarinho">{rotuloDe(p, r)}</p>
                  </li>
                );
              })}
            </ol>
            <div className="mt-4 flex flex-col gap-1">
              <p className="text-xs font-bold text-suave">{t("O que a coletiva mexeu")}</p>
              <Efeitos
                linhas={[
                  ...linhasDoEfeito({ moral: total.moral }),
                  ...Object.entries(total.jogadores).map(([id, valor]) => ({
                    rotulo: t("Moral de {jogador}", { jogador: nome(id) }),
                    valor,
                  })),
                  ...linhasDoEfeito({ torcida: total.torcida, diretoria: total.diretoria }),
                ]}
              />
            </div>
            <button
              ref={botao}
              type="button"
              onClick={sair}
              className="mt-5 rounded bg-canarinho px-3 py-1 text-sm font-bold text-black hover:brightness-110"
            >
              {t("Sair da sala")}
            </button>
          </div>
        )}
      </main>

      {/* A mesa: os microfones dos veículos e a placa do técnico. */}
      <footer className="relative flex flex-col items-center" aria-hidden="true">
        <div className="flex items-end gap-4 sm:gap-6">
          {mics.map((v, i) => (
            <Microfone
              key={v}
              veiculo={v}
              ativo={!fim && v === pergunta?.veiculo}
              altura={46 + ((i * 17) % 34)}
            />
          ))}
        </div>
        <div className="h-20 w-full border-t-4 border-[#4a3524] bg-gradient-to-b from-[#2e2017] to-[#120c08]">
          <div className="mx-auto mt-3 w-fit rounded bg-[#f1ead8] px-5 py-1.5 text-sm font-bold text-[#1d1a14] shadow-lg">
            {c.tecnico}
            {clube && <span className="ml-1.5 font-normal">({clube.nomeCurto})</span>}
          </div>
        </div>
      </footer>
    </div>
  );
}
