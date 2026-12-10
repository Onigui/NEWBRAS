/**
 * Carta do jogador (16c): o plantel em cartas, com o material pela força (pedido do dono, 09/12):
 * bronze até 69, prata de 70 a 79, ouro de 80 a 85, ouro de craque (86 e 87) e ouro de estrela
 * (88 e 89) com acabamento a mais, e holográfica para lenda e gênio (90 ou mais). Luz, relevo e a
 * camisa do clube com o número. Clicar abre a ficha.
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
} from "@newbras/data";
import type { Especialidades } from "@newbras/data";
import { t } from "@newbras/textos";
import { Camisa } from "../components/Camisa";
import { NOME_DO_NIVEL } from "../components/EditorFormacao";
import { especialidadesEmOrdem } from "../components/SeloDeEspecialidades";

/** Prata a partir de 70; ouro a partir de 80. */
const FORCA_PRATA = 70;
const FORCA_OURO = 80;

interface Material {
  /** Acabamento a mais do ouro de craque (faixa de luz e filete duplo) e de estrela (estrela ao fundo). */
  marca?: "craque" | "estrela";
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
}) {
  const m = materialDaCarta(j.forca);
  const camisa = clube ? camisasDoClube(clube)[0] : undefined;
  const pos = j.posicoesCampo?.[0] ?? NOME_POSICAO[j.posicao];
  const melhores = especialidadesEmOrdem(especialidades).slice(0, 2);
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
    ...selos.map((s) => s.texto),
  ]
    .filter(Boolean)
    .join(", ");
  return (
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
      className="carta relative flex min-h-[256px] flex-col overflow-hidden rounded-[14px] p-0 text-left"
      style={{
        background: m.fundo,
        color: m.tinta,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,0.55), inset 0 -2px 0 rgba(0,0,0,0.25), 0 0 0 ${aberta ? "3px #ffffff" : `${m.marca ? 2 : 1}px ${m.borda}`}, ${m === HOLOGRAFICA ? "0 0 24px rgba(159,243,255,0.5), " : m.marca === "estrela" ? "0 0 22px rgba(255,216,77,0.55), " : m.marca === "craque" ? "0 0 12px rgba(255,216,77,0.3), " : ""}0 16px 26px -10px rgba(0,0,0,0.75)`,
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
              style={{ background: COR_DO_SELO[s.tipo].fundo, color: COR_DO_SELO[s.tipo].tinta }}
            >
              {s.texto}
            </span>
          ))}
        </span>
      </span>
      <span
        aria-hidden="true"
        className="relative flex flex-1 items-center justify-center py-1.5 drop-shadow-[0_8px_6px_rgba(0,0,0,0.35)]"
      >
        {camisa && (
          <Camisa camisa={camisa} {...(j.numero ? { numero: j.numero } : {})} tamanho={84} />
        )}
      </span>
      <span className="relative flex flex-col gap-1.5 px-4 pb-4">
        <span className="font-placar text-[23px] leading-none font-black">{j.nome}</span>
        <span className="truncate text-xs opacity-85">{linhaDeBaixo}</span>
        <span className="flex items-center gap-2 text-[11px] opacity-85">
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
  );
}
