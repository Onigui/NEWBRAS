/**
 * O desenho de cada especialidade, num losango da cor do nível (bronze, prata, ouro). Aparece em cima da
 * cabeça de quem a usa na partida e no cartão de quem está com a bola.
 */
import type { Especialidade, NivelEspecialidade } from "@newbras/data";
import { COR_DO_NIVEL } from "./EditorFormacao";

/** Traços num quadro de 24 por 24. */
const BOLA = (x: number, y: number, r = 2.6) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const LUVA =
  "M8 20v-4L5.5 12.5c-.8-1.2.8-2.3 1.7-1.3L9 13V5.8c0-1.3 1.9-1.3 1.9 0V11V4.8c0-1.3 1.9-1.3 1.9 0V11V5.6c0-1.3 1.9-1.3 1.9 0V12V7.8c0-1.2 1.8-1.2 1.8 0V15c0 2-.8 3-1.5 4v1z";
const DESENHO: Record<Especialidade, { traco: string; cheio?: string }> = {
  matador: {
    traco: `${BOLA(12, 12, 6.5)}M12 3v5M12 16v5M3 12h5M16 12h5`,
    cheio: BOLA(12, 12, 1.8),
  },
  chuteColocado: { traco: "M4 20C5 11 11 6 19 6M15 2.8L19.4 6L16 10", cheio: BOLA(5, 19.5) },
  bomba: { traco: "M14 9l2.5-2.5c1-1 2.5-.5 3-2", cheio: BOLA(10.5, 14, 6) },
  finalizacaoDePrimeira: { traco: "M8 7l4-3v12M8.5 16h7", cheio: BOLA(18.5, 19) },
  cabeceador: { traco: "M6 21c0-4 2-5 6-5s6 1 6 5", cheio: `${BOLA(12, 12, 3.6)}${BOLA(17.5, 5)}` },
  cobradorDeFalta: {
    traco: "M9 21v-7M12 21v-7M15 21v-7M4 17C6 6 15 3 20 12M20.6 7.500L20.2 12.300L16 10.4",
  },
  penaltiFrio: {
    traco:
      "M12 3v18M4.2 7.500l15.6 9M19.8 7.500l-15.6 9M9.5 4.500L12 7l2.5-2.500M9.5 19.500L12 17l2.5 2.5",
  },
  enfiada: { traco: "M12 21V5M8 9l4-4.500L16 9", cheio: `${BOLA(5, 12.5)}${BOLA(19, 12.5)}` },
  lancador: {
    traco: "M4 17C7 5 16 4 20 14M20.8 9.500L20.2 14.500L15.8 12.3",
    cheio: BOLA(4.5, 18.5),
  },
  tabela: {
    traco: "M5 19L11 6L18 18M13.5 17.300L18.3 18.500L19.5 13.6",
    cheio: `${BOLA(5, 19)}${BOLA(11.3, 5)}`,
  },
  cruzamentoPreciso: { traco: "M20 4v16M19 19C9 20 6 14 7 7M3.6 10.200L7.2 6.400L10.6 10.4" },
  batedorDeEscanteio: {
    traco: "M6 21V3M6 21h13M6 15.500a6 6 0 0 1 5.5 5.5",
    cheio: "M6 3l10 4L6 11z",
  },
  drible: { traco: "M5 20l9-5l-7-4l9-6M11.5 4.300L16.6 4.600L14.6 9.3", cheio: BOLA(5, 20, 2) },
  dominio: {
    traco:
      "M6 4v8a6 6 0 0 0 12 0V4M6 8h3.500M14.5 8H18M9.5 4v8a2.5 2.5 0 0 0 5 0V4M6 4h3.500M14.5 4H18",
    cheio: BOLA(12, 20.5, 1.8),
  },
  protegeABola: {
    traco: "M12 3l7.5 2.500V12c0 4.5-3.5 7.5-7.5 9c-4-1.5-7.5-4.5-7.5-9V5.500z",
    cheio: BOLA(12, 11.5, 3),
  },
  conducao: { traco: "M4 18c4 0 3-6 7-6s3 6 7 4M14 5h6M12 8h4", cheio: BOLA(19, 15) },
  explosao: {
    traco: "",
    cheio:
      "M12 2l2 6l5.5-3L17 10.500l5.5 1.500L17 14l2.5 5.500L14 16.500L12 22l-2-5.500L4.5 19.500L7 14l-5.5-2L7 10.500L4.5 5L10 8z",
  },
  velocista: { traco: "M5 5l6.5 7L5 19M12.5 5l6.5 7l-6.5 7" },
  incansavel: {
    traco:
      "M12 12C10 9 8.5 8 6.8 8a4 4 0 0 0 0 8c1.7 0 3.2-1 5.2-4s3.5-4 5.2-4a4 4 0 0 1 0 8c-1.7 0-3.2-1-5.2-4",
  },
  trombador: {
    traco:
      "M2.5 12h6M5.8 8.500L9.3 12L5.8 15.500M21.5 12h-6M18.2 8.500L14.7 12L18.2 15.500M12 3.500v3.500M12 17v3.5",
  },
  donoDaArea: {
    traco: "M7 21V11M17 21V11M4.5 21h15M10 21v-4a2 2 0 0 1 4 0v4",
    cheio: "M5 11V4h3v2.500h2.500V4h3v2.500H16V4h3v7z",
  },
  desarmador: { traco: "M4 6l7 7M13.5 15.500L20 21M20 4L4 20", cheio: BOLA(17.5, 11.5, 3) },
  carrinhoPreciso: {
    traco: "M3 20h18M4 16l6-3l7 3.500M10 13l-2-5",
    cheio: `${BOLA(7.5, 5.5, 2.5)}${BOLA(20, 16, 2)}`,
  },
  interceptacao: { traco: "M12 3v18M3 12h6M6.5 9L9.5 12L6.5 15M15 12h1.500M18.5 12H20" },
  marcacaoImplacavel: { traco: "M8 11V8a4 4 0 0 1 8 0v3", cheio: "M5.5 11h13v9.500h-13z" },
  bloqueio: {
    traco:
      "M3.5 5h17v14h-17zM3.5 9.700h17M3.5 14.300h17M9 5v4.700M15 5v4.700M12 9.700v4.600M9 14.300V19M15 14.300V19",
  },
  paredao: {
    traco: "M3 20V4h18v16M12 12.5V17M12 12.5L6.5 8.5M12 12.5l5.5-4M12 17l-3 3M12 17l3 3",
    cheio: BOLA(12, 9, 2),
  },
  maosSeguras: { traco: "", cheio: LUVA },
  goleiroDeSaida: { traco: "M4 20V5h9M4 20h9M8 12.500h12M16 8.500l4.3 4L16 16.5" },
  pegadorDePenalti: { traco: "M17 4.500l4-2M18.5 8h4M17 11.500l3.5 2", cheio: LUVA },
  goleiroArmador: {
    traco: "M5 21c1-5 3-8 7-9M8 15l-3-2M12 12C14 6 18 5 21 7M17.2 3.800L21.3 7.200L17 10",
    cheio: BOLA(6, 7.5, 3),
  },
};

export function IconeDaEspecialidade({
  qual,
  nivel,
  className = "h-7 w-7",
}: {
  qual: Especialidade;
  nivel: NivelEspecialidade;
  className?: string;
}) {
  const { traco, cheio } = DESENHO[qual];
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <path
        d="M20 1.500L38.5 20L20 38.500L1.5 20z"
        fill="#14161a"
        stroke={COR_DO_NIVEL[nivel]}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <g transform="translate(9.2 9.2) scale(0.9)" strokeLinecap="round" strokeLinejoin="round">
        {cheio && <path d={cheio} fill={COR_DO_NIVEL[nivel]} />}
        <path d={traco} fill="none" stroke={COR_DO_NIVEL[nivel]} strokeWidth="2" />
      </g>
    </svg>
  );
}
