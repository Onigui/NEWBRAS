/**
 * Carta do jogador (16c): o plantel em cartas, com o material pela força (pedido do dono, 09/12):
 * bronze até 69, prata de 70 a 79, ouro de 80 a 85, ouro de craque (86 e 87) e ouro de estrela
 * (88 e 89) com acabamento a mais, e holográfica para lenda e gênio (90 ou mais). Luz, relevo e a
 * camisa do clube com o número. Clicar abre a ficha.
 *
 * Mais larga (pedido do dono, 10/12), com as 6 notas do cartão na frente. O botão de virar, no
 * canto de baixo, mostra o verso com o resumo (idade, país, altura, pé, contrato, valor, números
 * da carreira e especialidades); clicar no resto da carta, de frente ou de costas, abre a ficha.
 */
import {
  camisasDoClube,
  DADOS_ESPECIALIDADE,
  FORCA_CRAQUE,
  FORCA_ESTRELA,
  FORCA_LENDA,
  NOME_POSICAO,
  type Clube,
  type Jogador,
  type RotuloDoJogador,
  NOTAS_GOLEIRO,
  NOTAS_LINHA,
  notasDoCartao,
} from "@newbras/data";
import type { Especialidades } from "@newbras/data";
import { detalhesDoJogador } from "@newbras/engine";
import { t } from "@newbras/textos";
import { useState } from "react";
import { Camisa } from "../components/Camisa";
import { NOME_DO_NIVEL } from "../components/EditorFormacao";
import { especialidadesEmOrdem } from "../components/SeloDeEspecialidades";
import { NOTA } from "./Detalhes";

/** Prata a partir de 70; ouro a partir de 80. */
const FORCA_PRATA = 70;
const FORCA_OURO = 80;

interface Material {
  /** Acabamento a mais do ouro de craque (faixa de luz e filete duplo) e de estrela (estrela ao fundo). */
  marca?: "craque" | "estrela" | "em-alta";
  fundo: string;
  brilho: string;
  tinta: string;
  borda: string;
  filete: string;
  relevo: string;
  trilho: string;
  barra: string;
}

const HOLOGRAFICA: Material = {
  fundo: "linear-gradient(160deg, #4b5fa6 0%, #2d3b78 50%, #18214c 100%)",
  brilho:
    "conic-gradient(from 210deg at 70% 20%, rgba(159,243,255,0.6), rgba(227,181,255,0.5), rgba(255,229,138,0.55), rgba(159,243,255,0.6)), linear-gradient(115deg, rgba(255,255,255,0) 35%, rgba(255,255,255,0.4) 48%, rgba(255,255,255,0) 60%)",
  tinta: "#ffffff",
  borda: "#9ff3ff",
  filete: "rgba(255,255,255,0.35)",
  relevo: "0 2px 0 rgba(0,0,0,0.4), 0 0 18px rgba(159,243,255,0.6)",
  trilho: "rgba(255,255,255,0.2)",
  barra: "#9ff3ff",
};
const OURO: Material = {
  fundo: "linear-gradient(150deg, #ffe58a 0%, #f4c430 38%, #c8920c 100%)",
  brilho:
    "linear-gradient(115deg, rgba(255,255,255,0) 30%, rgba(255,255,255,0.55) 45%, rgba(255,255,255,0) 58%)",
  tinta: "#2a1d02",
  borda: "#8a6406",
  filete: "rgba(42,29,2,0.25)",
  relevo: "0 1px 0 rgba(255,255,255,0.6)",
  trilho: "rgba(42,29,2,0.2)",
  barra: "#2a1d02",
};
const PRATA: Material = {
  fundo: "linear-gradient(150deg, #ffffff 0%, #dfe6e3 40%, #9aa6a1 100%)",
  brilho:
    "linear-gradient(115deg, rgba(255,255,255,0) 30%, rgba(255,255,255,0.7) 45%, rgba(255,255,255,0) 58%)",
  tinta: "#0c1620",
  borda: "#7c8884",
  filete: "rgba(12,22,32,0.18)",
  relevo: "0 1px 0 rgba(255,255,255,0.8)",
  trilho: "rgba(12,22,32,0.18)",
  barra: "#0b6b3a",
};
const BRONZE: Material = {
  fundo: "linear-gradient(150deg, #8a6243 0%, #5c3d25 45%, #2e1e10 100%)",
  brilho:
    "linear-gradient(115deg, rgba(255,255,255,0) 30%, rgba(255,220,180,0.25) 45%, rgba(255,255,255,0) 58%)",
  tinta: "#fff4e8",
  borda: "#2e1e10",
  filete: "rgba(255,244,232,0.2)",
  relevo: "0 2px 0 rgba(0,0,0,0.45)",
  trilho: "rgba(255,255,255,0.18)",
  barra: "#7ed37a",
};

/** Ouro de craque: mais quente e com uma faixa de luz no alto. */
const OURO_CRAQUE: Material = {
  ...OURO,
  marca: "craque",
  fundo: "linear-gradient(150deg, #fff0b0 0%, #f7cf45 30%, #e0a514 62%, #a97406 100%)",
  borda: "#ffe58a",
  filete: "rgba(42,29,2,0.4)",
};
/** Ouro de estrela: lâmina com listras finas, estrela ao fundo e brilho em volta. */
const OURO_ESTRELA: Material = {
  ...OURO,
  marca: "estrela",
  fundo:
    "repeating-linear-gradient(135deg, rgba(255,255,255,0.10) 0 2px, rgba(255,255,255,0) 2px 7px), linear-gradient(150deg, #fff6cc 0%, #ffd84d 28%, #eab21a 60%, #9c6a04 100%)",
  borda: "#fff2b3",
  filete: "rgba(42,29,2,0.45)",
};

/**
 * Em alta (17o): quem entrou na seleção da rodada ganha por uma semana a carta especial, escura com
 * ouro, como as cartas da seleção da semana.
 */
const EM_ALTA: Material = {
  marca: "em-alta",
  fundo:
    "radial-gradient(ellipse at 50% 0%, rgba(244,196,48,0.28) 0%, rgba(244,196,48,0) 55%), linear-gradient(155deg, #2a2a26 0%, #121212 50%, #050505 100%)",
  brilho:
    "linear-gradient(115deg, rgba(255,255,255,0) 30%, rgba(255,229,138,0.22) 45%, rgba(255,255,255,0) 58%)",
  tinta: "#ffe58a",
  borda: "#f4c430",
  filete: "rgba(244,196,48,0.45)",
  relevo: "0 2px 0 rgba(0,0,0,0.6)",
  trilho: "rgba(255,229,138,0.2)",
  barra: "#f4c430",
};

export function materialDaCarta(forca: number): Material {
  return forca >= FORCA_LENDA
    ? HOLOGRAFICA
    : forca >= FORCA_ESTRELA
      ? OURO_ESTRELA
      : forca >= FORCA_CRAQUE
        ? OURO_CRAQUE
        : forca >= FORCA_OURO
          ? OURO
          : forca >= FORCA_PRATA
            ? PRATA
            : BRONZE;
}

const NOME_DO_ROTULO: Record<RotuloDoJogador, string> = {
  craque: t("Craque"),
  estrela: t("Estrela"),
  lenda: t("Lenda"),
  genio: t("Gênio"),
  promessa: t("Promessa"),
  joia: t("Joia"),
  fenomeno: t("Fenômeno"),
  prodigio: t("Prodígio"),
};
const PELA_FORCA = new Set<RotuloDoJogador>(["craque", "estrela", "lenda", "genio"]);

export interface SeloDaCarta {
  texto: string;
  /** "alerta" (vermelho: lesionado, suspenso), "aviso" (laranja: poupar, sondado) ou "info". */
  tipo: "alerta" | "aviso" | "info";
  dica?: string;
}

const COR_DO_SELO: Record<SeloDaCarta["tipo"], { fundo: string; tinta: string }> = {
  alerta: { fundo: "#ff6b5c", tinta: "#ffffff" },
  aviso: { fundo: "#0c1620", tinta: "#ffb34d" },
  info: { fundo: "#0c1620", tinta: "#7ed37a" },
};

/** O que vai no verso da carta (quem chama monta: a base mostra a estimativa, não o potencial). */
export interface VersoDaCarta {
  /** Linhas de ficha: rótulo e valor. */
  linhas: readonly (readonly [string, string])[];
  /** Números em destaque (jogos, gols...), rótulo e valor. */
  numeros?: readonly (readonly [string, string])[];
}

export function CartaDoJogador({
  j,
  clube,
  idade,
  condicao,
  rotulo,
  especialidades,
  selos,
  evolucao,
  aberta,
  onAbrir,
  onArrastar,
  linha,
  data,
  verso,
  emAlta,
}: {
  j: Jogador;
  clube: Clube | undefined;
  idade: number;
  condicao: number;
  rotulo: RotuloDoJogador | undefined;
  especialidades: Especialidades;
  selos: readonly SeloDaCarta[];
  /** Quanto a força subiu (ou caiu) desde a temporada anterior. */
  evolucao: number;
  aberta: boolean;
  onAbrir: () => void;
  /** Começou (true) ou terminou (false) de arrastar a carta, para escalar. */
  onArrastar?: (ativo: boolean) => void;
  /** Linha de baixo no lugar das especialidades (na base: idade e o potencial estimado). */
  linha?: string;
  /** Data do jogo, para as notas do cartão. */
  data: string;
  /** Sem verso, a carta não vira. */
  verso?: VersoDaCarta;
  /** Entrou na seleção da rodada (17o): a carta especial por uma semana. */
  emAlta?: boolean;
}) {
  const [virada, setVirada] = useState(false);
  const notas = notasDoCartao(j.posicao, detalhesDoJogador(j, data));
  const siglas = j.posicao === "G" ? NOTAS_GOLEIRO : NOTAS_LINHA;
  const todas = especialidadesEmOrdem(especialidades);
  const m = emAlta ? EM_ALTA : materialDaCarta(j.forca);
  const camisa = clube ? camisasDoClube(clube)[0] : undefined;
  const pos = j.posicoesCampo?.[0] ?? NOME_POSICAO[j.posicao];
  const melhores = todas.slice(0, 2);
  const linhaDeBaixo = linha
    ? linha
    : melhores.length
      ? melhores.map(([e, n]) => `${DADOS_ESPECIALIDADE[e].nome} ${NOME_DO_NIVEL[n]}`).join(" · ")
      : t("{idade} anos · potencial {potencial}", { idade, potencial: j.potencial });
  const rotuloAcessivel = [
    j.nome,
    pos,
    t("força {forca}", { forca: j.forca }),
    rotulo ? NOME_DO_ROTULO[rotulo] : "",
    emAlta ? t("em alta: seleção da rodada") : "",
    ...selos.map((s) => s.texto),
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <div
      className="carta relative"
      style={{ perspective: "1200px" }}
      data-virada={virada || undefined}
    >
      <div
        className="relative h-full transition-transform duration-500 motion-reduce:transition-none"
        style={{ transformStyle: "preserve-3d", transform: virada ? "rotateY(180deg)" : "none" }}
      >
        <button
          type="button"
          onClick={onAbrir}
          draggable={!!onArrastar}
          onDragStart={(e) => {
            e.dataTransfer.setData("text/plain", j.id);
            e.dataTransfer.effectAllowed = "move";
            onArrastar?.(true);
          }}
          onDragEnd={() => onArrastar?.(false)}
          aria-pressed={aberta}
          aria-label={rotuloAcessivel}
          aria-hidden={virada}
          tabIndex={virada ? -1 : 0}
          className="relative flex h-full min-h-[296px] w-full flex-col overflow-hidden rounded-[14px] p-0 text-left"
          style={{
            background: m.fundo,
            color: m.tinta,
            backfaceVisibility: "hidden",
            boxShadow: `inset 0 1px 0 rgba(255,255,255,0.55), inset 0 -2px 0 rgba(0,0,0,0.25), 0 0 0 ${aberta ? "3px #ffffff" : `${m.marca ? 2 : 1}px ${m.borda}`}, ${m === HOLOGRAFICA ? "0 0 24px rgba(159,243,255,0.5), " : m.marca === "estrela" || m.marca === "em-alta" ? "0 0 22px rgba(255,216,77,0.55), " : m.marca === "craque" ? "0 0 12px rgba(255,216,77,0.3), " : ""}0 16px 26px -10px rgba(0,0,0,0.75)`,
          }}
        >
          {m.marca === "craque" && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-16"
              style={{
                background:
                  "linear-gradient(180deg, rgba(255,255,255,0.45) 0%, rgba(255,255,255,0) 100%)",
              }}
            />
          )}
          {m.marca === "estrela" && (
            <svg
              aria-hidden="true"
              viewBox="0 0 100 100"
              className="pointer-events-none absolute top-1/2 left-1/2 h-[150px] w-[150px] -translate-x-1/2 -translate-y-[58%]"
            >
              <path
                d="M50 4 L61.8 36.2 L96 37.6 L69 58.8 L78.4 92 L50 72.8 L21.6 92 L31 58.8 L4 37.6 L38.2 36.2 Z"
                fill="#ffffff"
                fillOpacity="0.28"
                stroke="#7a5203"
                strokeOpacity="0.25"
                strokeWidth="1.5"
              />
            </svg>
          )}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ background: m.brilho }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-2.5 rounded-[9px] border"
            style={{ borderColor: m.filete }}
          />
          {m.marca && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-[13px] rounded-[7px] border"
              style={{ borderColor: m.filete }}
            />
          )}
          {m.marca === "em-alta" && (
            <span className="absolute top-0 left-1/2 z-10 -translate-x-1/2 rounded-b-md bg-gradient-to-b from-[#ffe58a] to-canarinho px-2.5 py-0.5 text-[11px] font-black text-[#2a1d02]">
              {t("Em alta")}
            </span>
          )}
          <span className="relative flex items-start justify-between px-4 pt-4">
            <span className="flex flex-col leading-[0.88]">
              <span className="font-placar text-5xl font-black" style={{ textShadow: m.relevo }}>
                {j.forca}
              </span>
              <span className="font-placar text-xl font-extrabold">
                {pos}
                {evolucao !== 0 && (
                  <span className="ml-1 text-xs font-bold" title={t("Desde a temporada anterior")}>
                    {evolucao > 0 ? `+${evolucao}` : evolucao}
                  </span>
                )}
              </span>
            </span>
            <span className="flex flex-col items-end gap-1">
              {rotulo && (
                <span
                  className="rounded-[5px] bg-[#0c1620]/90 px-2 py-0.5 text-xs font-bold"
                  style={{ color: PELA_FORCA.has(rotulo) ? "#ffe58a" : "#9ff3ff" }}
                >
                  {NOME_DO_ROTULO[rotulo]}
                </span>
              )}
              {selos.slice(0, 2).map((s) => (
                <span
                  key={s.texto}
                  title={s.dica}
                  className="rounded-[5px] px-1.5 py-px text-[11px] font-bold"
                  style={{
                    background: COR_DO_SELO[s.tipo].fundo,
                    color: COR_DO_SELO[s.tipo].tinta,
                  }}
                >
                  {s.texto}
                </span>
              ))}
            </span>
          </span>
          <span
            aria-hidden="true"
            className="relative flex flex-1 items-center justify-center py-0.5 drop-shadow-[0_8px_6px_rgba(0,0,0,0.35)]"
          >
            {camisa && (
              <Camisa camisa={camisa} {...(j.numero ? { numero: j.numero } : {})} tamanho={64} />
            )}
          </span>
          <span className="relative flex flex-col gap-1.5 px-4 pb-4">
            <span className="font-placar text-[23px] leading-none font-black">{j.nome}</span>
            <span className="truncate text-xs opacity-85">{linhaDeBaixo}</span>
            <span
              className="grid grid-cols-3 gap-x-2 border-t pt-1.5"
              style={{ borderColor: m.filete }}
              aria-hidden="true"
            >
              {siglas.map((n) => (
                <span key={n} className="flex items-baseline gap-1" title={NOTA[n].nome}>
                  <span className="font-placar text-lg leading-none font-black">{notas[n]}</span>
                  <span className="text-[10px] font-bold opacity-80">{NOTA[n].sigla}</span>
                </span>
              ))}
            </span>
            <span
              className={`flex items-center gap-2 text-[11px] opacity-85 ${verso ? "pr-8" : ""}`}
            >
              <span className="block h-[5px] flex-1 rounded" style={{ background: m.trilho }}>
                <span
                  className="block h-[5px] rounded"
                  style={{ width: `${Math.round(condicao)}%`, background: m.barra }}
                />
              </span>
              {Math.round(condicao)}%
            </span>
          </span>
        </button>
        {verso && (
          <button
            type="button"
            onClick={onAbrir}
            aria-hidden={!virada}
            tabIndex={virada ? 0 : -1}
            aria-label={t("Resumo de {nome}. Abrir a ficha", { nome: j.nome })}
            className="absolute inset-0 flex flex-col gap-2 overflow-hidden rounded-[14px] p-3.5 text-left"
            style={{
              background: m.fundo,
              color: m.tinta,
              backfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
              boxShadow: `0 0 0 ${m.marca ? 2 : 1}px ${m.borda}, 0 16px 26px -10px rgba(0,0,0,0.75)`,
            }}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{ background: m.brilho, opacity: 0.6 }}
            />
            <span
              className="relative flex items-baseline gap-2 border-b pb-1.5"
              style={{ borderColor: m.filete }}
            >
              <span className="font-placar text-2xl leading-none font-black">{j.forca}</span>
              <span className="font-placar text-sm font-extrabold">{pos}</span>
              <span className="ml-auto truncate font-placar text-base leading-none font-black">
                {j.nome}
              </span>
            </span>
            <dl className="relative grid grid-cols-[auto_1fr] gap-x-2 gap-y-0.5 text-[11px] leading-tight">
              {verso.linhas.map(([r, v]) => (
                <span key={r} className="contents">
                  <dt className="opacity-75">{r}</dt>
                  <dd className="truncate text-right font-bold">{v}</dd>
                </span>
              ))}
            </dl>
            {verso.numeros && verso.numeros.length > 0 && (
              <span
                className="relative grid gap-1 border-t pt-1.5 text-center"
                style={{
                  borderColor: m.filete,
                  gridTemplateColumns: `repeat(${verso.numeros.length}, minmax(0, 1fr))`,
                }}
              >
                {verso.numeros.map(([r, v]) => (
                  <span key={r} className="flex flex-col">
                    <span className="font-placar text-base leading-none font-black">{v}</span>
                    <span className="text-[9px] font-bold opacity-75">{r}</span>
                  </span>
                ))}
              </span>
            )}
            <span className="relative mt-auto flex flex-wrap gap-1 pr-8">
              {todas.length ? (
                todas.slice(0, 4).map(([e, n]) => (
                  <span
                    key={e}
                    className="rounded-[4px] bg-[#0c1620]/85 px-1.5 py-px text-[10px] font-bold text-[#e8eef3]"
                  >
                    {DADOS_ESPECIALIDADE[e].nome} {NOME_DO_NIVEL[n]}
                  </span>
                ))
              ) : (
                <span className="text-[10px] opacity-75">{t("Sem especialidades")}</span>
              )}
            </span>
          </button>
        )}
      </div>
      {verso && (
        <button
          type="button"
          onClick={() => setVirada((v) => !v)}
          aria-pressed={virada}
          title={virada ? t("Ver a frente da carta") : t("Ver o resumo no verso")}
          aria-label={
            virada
              ? t("Ver a frente da carta de {nome}", { nome: j.nome })
              : t("Virar a carta de {nome}", { nome: j.nome })
          }
          className="absolute right-2.5 bottom-2.5 z-10 grid h-7 w-7 place-items-center rounded-full border border-white/40 bg-[#0c1620]/85 text-[#e8eef3] shadow hover:bg-[#0c1620]"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 12a9 9 0 0 1 15.5-6.2L21 8" />
            <path d="M21 3v5h-5" />
            <path d="M21 12a9 9 0 0 1-15.5 6.2L3 16" />
            <path d="M3 21v-5h5" />
          </svg>
        </button>
      )}
    </div>
  );
}
