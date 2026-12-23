/**
 * Telas de comemoração (etapa 16b): título, acesso, rebaixamento, a entrada dos jogos grandes e a
 * troca entre o clube e a seleção. Cada uma é um momento só, por cima da tela, com o escudo, as
 * cores do clube e a vinheta. Com menos movimento (sistema ou Opções), aparecem sem animação.
 */
import { useEffect, useMemo, useRef } from "react";
import type { Clube } from "@newbras/data";
import { t } from "@newbras/textos";
import { Escudo } from "../components/Escudo";
import { sons } from "../sons/sons";

export type Momento =
  | { tipo: "titulo"; clube: Clube | undefined; competicao: string; temporada: string }
  | { tipo: "acesso" | "rebaixamento"; clube: Clube | undefined; destino: string }
  | {
      tipo: "jogo-grande";
      rotulo: string;
      competicao: string;
      casa: Clube | undefined;
      fora: Clube | undefined;
    }
  | { tipo: "troca"; para: Clube | undefined; selecao: boolean; nome: string };

/** Quanto a entrada do jogo grande e a troca ficam na tela antes de seguir sozinhas. */
const DURACAO_AUTOMATICA = 2800;

export function Comemoracao({ momento, onFechar }: { momento: Momento; onFechar: () => void }) {
  const botao = useRef<HTMLButtonElement>(null);
  const automatica = momento.tipo === "jogo-grande" || momento.tipo === "troca";

  useEffect(() => {
    botao.current?.focus();
    if (momento.tipo === "titulo") sons.titulo();
    else if (momento.tipo === "acesso") sons.acesso();
    else if (momento.tipo === "rebaixamento") sons.rebaixamento();
    else if (momento.tipo === "jogo-grande") sons.jogoGrande();
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter") onFechar();
    };
    window.addEventListener("keydown", tecla);
    const fim = automatica ? setTimeout(onFechar, DURACAO_AUTOMATICA) : undefined;
    return () => {
      window.removeEventListener("keydown", tecla);
      if (fim) clearTimeout(fim);
    };
  }, [momento, onFechar, automatica]);

  const cores = coresDoMomento(momento);
  return (
    <div
      className="comemoracao fixed inset-0 z-50 flex items-center justify-center overflow-hidden p-6"
      style={{
        background:
          momento.tipo === "rebaixamento"
            ? "radial-gradient(circle at 50% 40%, #2a3036, #101418 70%)"
            : `radial-gradient(circle at 50% 40%, ${cores[0]}59, transparent 62%), #0e1620f5`,
      }}
      role="dialog"
      aria-modal="true"
      aria-label={tituloDoMomento(momento)}
      onClick={onFechar}
    >
      {momento.tipo === "titulo" && <Confete cores={cores} />}
      <div className="comemoracao-conteudo relative flex max-w-2xl flex-col items-center gap-4 text-center">
        <Conteudo momento={momento} />
        {!automatica && (
          <button
            ref={botao}
            type="button"
            onClick={onFechar}
            className="mt-4 rounded-sm bg-canarinho px-6 py-2.5 font-placar text-2xl font-bold text-placar hover:brightness-110"
          >
            {t("Continuar")}
          </button>
        )}
      </div>
    </div>
  );
}

function tituloDoMomento(m: Momento): string {
  switch (m.tipo) {
    case "titulo":
      return t("Campeão");
    case "acesso":
      return t("Acesso");
    case "rebaixamento":
      return t("Rebaixado");
    case "jogo-grande":
      return m.rotulo;
    case "troca":
      return m.nome;
  }
}

function coresDoMomento(m: Momento): [string, string] {
  const clube = m.tipo === "jogo-grande" ? m.casa : m.tipo === "troca" ? m.para : m.clube;
  return [clube?.cores.primaria ?? "#f4c430", clube?.cores.secundaria ?? "#ffffff"];
}

function Conteudo({ momento: m }: { momento: Momento }) {
  switch (m.tipo) {
    case "titulo":
      return (
        <>
          <Taca />
          <p className="font-placar text-7xl leading-none font-black tracking-tight text-canarinho sm:text-8xl">
            {t("Campeão!")}
          </p>
          <p className="flex items-center gap-3 font-placar text-3xl font-bold">
            {m.clube && <Escudo clube={m.clube} tamanho={48} />}
            {m.competicao} {m.temporada}
          </p>
        </>
      );
    case "acesso":
    case "rebaixamento":
      return (
        <>
          {m.clube && (
            <div className={m.tipo === "acesso" ? "comemoracao-sobe" : "comemoracao-desce"}>
              <Escudo clube={m.clube} tamanho={120} />
            </div>
          )}
          <p
            className={`font-placar text-7xl leading-none font-black ${m.tipo === "acesso" ? "text-canarinho" : "text-suave"}`}
          >
            {m.tipo === "acesso" ? t("Acesso!") : t("Rebaixado")}
          </p>
          <p className="text-xl">
            {m.tipo === "acesso"
              ? t("Na próxima temporada, o {clube} joga a {destino}.", {
                  clube: m.clube?.nomeCurto ?? "",
                  destino: m.destino,
                })
              : t("O {clube} vai para a {destino}. A volta começa agora.", {
                  clube: m.clube?.nomeCurto ?? "",
                  destino: m.destino,
                })}
          </p>
        </>
      );
    case "jogo-grande":
      return (
        <>
          <p className="font-placar text-2xl tracking-wide text-canarinho">{m.competicao}</p>
          <div className="flex items-center gap-6 sm:gap-10">
            <div className="comemoracao-entra-esquerda">
              {m.casa && <Escudo clube={m.casa} tamanho={110} />}
            </div>
            <span className="font-placar text-4xl font-black text-suave">x</span>
            <div className="comemoracao-entra-direita">
              {m.fora && <Escudo clube={m.fora} tamanho={110} />}
            </div>
          </div>
          <p className="font-placar text-6xl leading-none font-black">{m.rotulo}</p>
          <p className="text-lg text-suave">
            {m.casa?.nomeCurto} x {m.fora?.nomeCurto}
          </p>
        </>
      );
    case "troca":
      return (
        <>
          {m.para && (
            <div className="comemoracao-sobe">
              <Escudo clube={m.para} tamanho={110} />
            </div>
          )}
          <p className="font-placar text-2xl text-canarinho">
            {m.selecao ? t("Data de seleções") : t("Fim da data de seleções")}
          </p>
          <p className="font-placar text-5xl leading-none font-black">
            {m.selecao
              ? t("Hora de comandar {selecao}", { selecao: m.nome })
              : t("De volta ao {clube}", { clube: m.nome })}
          </p>
        </>
      );
  }
}

/** Taça genérica, desenhada. */
function Taca() {
  return (
    <svg viewBox="0 0 120 140" className="comemoracao-sobe h-36 w-auto" aria-hidden>
      <defs>
        <linearGradient id="ouro" x1="0" x2="1">
          <stop offset="0" stopColor="#b8860b" />
          <stop offset="0.45" stopColor="#ffe27a" />
          <stop offset="1" stopColor="#c99a1a" />
        </linearGradient>
      </defs>
      <path d="M30 10h60v28c0 22-13 38-30 40-17-2-30-18-30-40z" fill="url(#ouro)" />
      <path
        d="M30 18H14c0 16 8 26 20 28M90 18h16c0 16-8 26-20 28"
        fill="none"
        stroke="url(#ouro)"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <rect x="52" y="78" width="16" height="22" fill="url(#ouro)" />
      <path d="M36 100h48l6 18H30z" fill="url(#ouro)" />
      <rect x="26" y="118" width="68" height="12" rx="2" fill="#5b3b16" />
    </svg>
  );
}

/** Confete nas cores do clube, caindo uma vez. */
function Confete({ cores }: { cores: [string, string] }) {
  const pedacos = useMemo(
    () =>
      Array.from({ length: 48 }, (_, i) => ({
        esquerda: (i * 37) % 100,
        atraso: ((i * 53) % 20) / 10,
        duracao: 2.6 + ((i * 29) % 15) / 10,
        cor: [cores[0], cores[1], "#f4c430"][i % 3]!,
        giro: (i * 47) % 360,
      })),
    [cores],
  );
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden>
      {pedacos.map((p, i) => (
        <span
          key={i}
          className="confete absolute top-0 block h-3 w-1.5 rounded-sm"
          style={{
            left: `${p.esquerda}%`,
            background: p.cor,
            animationDelay: `${p.atraso}s`,
            animationDuration: `${p.duracao}s`,
            transform: `rotate(${p.giro}deg)`,
          }}
        />
      ))}
    </div>
  );
}
