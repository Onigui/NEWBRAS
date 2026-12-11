/**
 * Peças do visual novo (16c, parte 9) para as telas da carreira: o painel com relevo, as abas
 * internas de uma tela e os estilos de tabela. Assim todas as telas falam a mesma língua do
 * Início, das cartas e dos olheiros, sem cada uma inventar o seu.
 */
import type { ReactNode } from "react";

/** O fundo dos painéis: degradê do topo para o placar, borda fina e sombra com relevo. */
export const PAINEL =
  "rounded-2xl border border-placar-borda bg-gradient-to-b from-topo to-placar shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_16px_28px_-14px_rgba(0,0,0,0.7)]";

/** Botão pequeno das listas e tabelas, no mesmo estilo do botão secundário. */
export const BOTAO_PEQUENO =
  "rounded-md border border-placar-borda bg-aba px-2.5 py-1 text-xs font-bold text-cal transition hover:border-canarinho disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-placar-borda";

/** Um bloco dentro do painel (sem sombra), para agrupar coisas parecidas. */
export const BLOCO = "rounded-xl border border-white/5 bg-fundo/50";

export function Painel({
  titulo,
  descricao,
  acao,
  children,
  className = "",
  as: Tag = "section",
}: {
  titulo?: ReactNode;
  descricao?: ReactNode;
  /** Botão ou seletor no canto do título. */
  acao?: ReactNode;
  children: ReactNode;
  className?: string;
  as?: "section" | "div" | "article";
}) {
  return (
    <Tag className={`flex flex-col gap-3 p-4 md:p-5 ${PAINEL} ${className}`}>
      {(titulo || acao) && (
        <header className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            {titulo && <h2 className="font-placar text-2xl leading-tight font-bold">{titulo}</h2>}
            {descricao && <p className="mt-1 max-w-3xl text-xs text-suave">{descricao}</p>}
          </div>
          {acao && <div className="flex flex-wrap items-center gap-2">{acao}</div>}
        </header>
      )}
      {children}
    </Tag>
  );
}

export interface AbaInterna<T extends string> {
  id: T;
  nome: string;
  /** Número pequeno ao lado (pendências, quantidade). */
  marca?: number | undefined;
}

/** Abas dentro de uma tela: um trilho com a aba atual em ouro, como os botões principais. */
export function SubAbas<T extends string>({
  abas,
  atual,
  onMudar,
  rotulo,
  className = "",
}: {
  abas: readonly AbaInterna<T>[];
  atual: T;
  onMudar: (id: T) => void;
  rotulo: string;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={rotulo}
      className={`inline-flex max-w-full flex-wrap gap-1 self-start rounded-xl border border-placar-borda bg-placar p-1 ${className}`}
    >
      {abas.map((a) => {
        const ativa = a.id === atual;
        return (
          <button
            key={a.id}
            type="button"
            role="tab"
            aria-selected={ativa}
            onClick={() => onMudar(a.id)}
            className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-sm font-bold transition ${
              ativa
                ? "bg-gradient-to-b from-[#ffd95e] via-canarinho to-[#e0ac17] text-placar shadow-[0_2px_0_-1px_#9c7a0e]"
                : "text-suave hover:bg-white/5 hover:text-cal"
            }`}
          >
            {a.nome}
            {a.marca !== undefined && a.marca > 0 && (
              <span
                className={`min-w-5 rounded-full px-1.5 text-[11px] leading-5 ${
                  ativa ? "bg-placar/20" : "bg-canarinho text-placar"
                }`}
              >
                {a.marca}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Estilos de tabela do visual novo. */
export const TABELA = {
  tabela: "w-full border-separate border-spacing-0 text-sm",
  cabeca: "px-2 py-2 text-left text-[11px] font-bold text-suave",
  cabecaNum: "px-2 py-2 text-right text-[11px] font-bold text-suave",
  linha: "transition-colors hover:bg-white/[0.03]",
  celula: "border-t border-white/5 px-2 py-2",
  celulaNum: "border-t border-white/5 px-2 py-2 text-right tabular-nums",
  /** A linha do clube do técnico. */
  destaque: "bg-canarinho/10 font-bold",
} as const;

/** Número grande com rótulo pequeno, como nos cartões do Início. */
export function Numero({
  rotulo,
  valor,
  tom,
}: {
  rotulo: string;
  valor: ReactNode;
  tom?: "bom" | "ruim" | undefined;
}) {
  return (
    <div className={`flex flex-col gap-1 px-4 py-3 ${BLOCO}`}>
      <span className="text-[12px] text-suave">{rotulo}</span>
      <span
        className={`font-placar text-2xl leading-none font-bold ${
          tom === "bom" ? "text-[#7ed37a]" : tom === "ruim" ? "text-[#ff8a7a]" : ""
        }`}
      >
        {valor}
      </span>
    </div>
  );
}
