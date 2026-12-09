/**
 * Carta do jogador (16c): o plantel em cartas, com o material pela força (holográfica para lenda e
 * gênio, ouro para craque e estrela, prata de 80 a 85, bronze abaixo de 80), luz, relevo e a camisa
 * do clube com o número. Clicar abre a ficha.
 */
import {
  camisasDoClube,
  DADOS_ESPECIALIDADE,
  FORCA_CRAQUE,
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

/** A partir de 80, a carta é de prata (abaixo de 86, onde começa o ouro). */
const FORCA_PRATA = 80;

interface Material {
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
  fundo: "linear-gradient(160deg, #2b3a66 0%, #1c2547 55%, #121833 100%)",
  brilho:
    "conic-gradient(from 210deg at 70% 20%, rgba(159,243,255,0.45), rgba(227,181,255,0.35), rgba(255,229,138,0.4), rgba(159,243,255,0.45)), linear-gradient(115deg, rgba(255,255,255,0) 35%, rgba(255,255,255,0.35) 48%, rgba(255,255,255,0) 60%)",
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

export function materialDaCarta(forca: number): Material {
  return forca >= FORCA_LENDA
    ? HOLOGRAFICA
    : forca >= FORCA_CRAQUE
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
}) {
  const m = materialDaCarta(j.forca);
  const camisa = clube ? camisasDoClube(clube)[0] : undefined;
  const pos = j.posicoesCampo?.[0] ?? NOME_POSICAO[j.posicao];
  const melhores = especialidadesEmOrdem(especialidades).slice(0, 2);
  const linhaDeBaixo = melhores.length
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
      aria-pressed={aberta}
      aria-label={rotuloAcessivel}
      className="carta relative flex min-h-[256px] flex-col overflow-hidden rounded-[14px] p-0 text-left"
      style={{
        background: m.fundo,
        color: m.tinta,
        boxShadow: `inset 0 1px 0 rgba(255,255,255,0.55), inset 0 -2px 0 rgba(0,0,0,0.25), 0 0 0 ${aberta ? "3px #ffffff" : `1px ${m.borda}`}, 0 16px 26px -10px rgba(0,0,0,0.75)`,
      }}
    >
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
