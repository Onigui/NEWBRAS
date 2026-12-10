/**
 * Campo visto de cima, desenhado em escala real (105 x 68 m).
 * Na tela inicial ele mostra dois times perfilados; na Fase 6 vira o mini-campo da partida.
 */

const L = 105;
const W = 68;
const CAL = "var(--color-cal)";

// Posições em metros (x ao longo do campo, y na largura).
const MANDANTE_442: ReadonlyArray<readonly [number, number]> = [
  [5, 34],
  [20, 8],
  [17, 26],
  [17, 42],
  [20, 60],
  [36, 10],
  [33, 27],
  [33, 41],
  [36, 58],
  [47, 28],
  [48, 41],
];

const VISITANTE_433: ReadonlyArray<readonly [number, number]> = [
  [100, 34],
  [85, 9],
  [88, 26],
  [88, 42],
  [85, 59],
  [72, 20],
  [74, 34],
  [72, 48],
  [60, 11],
  [57, 34],
  [60, 57],
];

export function Pitch({
  className = "",
  fit = "slice",
}: {
  className?: string;
  fit?: "slice" | "meet";
}) {
  return (
    <svg
      className={className}
      viewBox={`-6 -6 ${L + 12} ${W + 12}`}
      preserveAspectRatio={`xMidYMid ${fit}`}
      aria-hidden="true"
    >
      <MarcacoesCampo />
      {MANDANTE_442.map(([x, y], i) => (
        <g key={`m${i}`} transform={`translate(${x} ${y})`}>
          <FichaDoJogador r={1.6} cor="#f4c430" borda="#0b6b3a" texto="#0b6b3a" />
        </g>
      ))}
      {VISITANTE_433.map(([x, y], i) => (
        <g key={`v${i}`} transform={`translate(${x} ${y})`}>
          <FichaDoJogador r={1.6} cor="#f1f4ec" borda="#1d2b3a" texto="#1d2b3a" />
        </g>
      ))}
      <circle
        cx={L / 2 + 1.6}
        cy={W / 2 + 0.6}
        r={0.7}
        fill="#ffffff"
        stroke="#1d2b3a"
        strokeWidth={0.2}
      />
    </svg>
  );
}

/**
 * Gramado e linhas do campo (105 x 68 m), para usar dentro de um SVG com o mesmo sistema.
 * Visual da 16c (parte 8): grama listrada com textura e luz de cima, linhas com brilho suave,
 * gols com rede e uma moldura escura em volta, como a pista de um estádio.
 */
export function MarcacoesCampo() {
  const faixas = Array.from({ length: 12 }, (_, i) => i).filter((i) => i % 2 === 1);
  return (
    <>
      <DefsDoCampo />
      <rect x={-6} y={-6} width={L + 12} height={W + 12} fill="#173a22" />
      <rect x={-6} y={-6} width={L + 12} height={W + 12} fill="url(#campo-pista)" />
      <rect
        x={-2.2}
        y={-2.2}
        width={L + 4.4}
        height={W + 4.4}
        rx={0.6}
        fill="var(--color-gramado)"
      />
      {faixas.map((i) => (
        <rect
          key={i}
          x={i * (L / 12)}
          y={-2.2}
          width={L / 12}
          height={W + 4.4}
          fill="var(--color-faixa)"
        />
      ))}
      <rect x={-2.2} y={-2.2} width={L + 4.4} height={W + 4.4} fill="url(#campo-textura)" />
      <rect x={-2.2} y={-2.2} width={L + 4.4} height={W + 4.4} fill="url(#campo-luz)" />
      <rect x={-2.2} y={-2.2} width={L + 4.4} height={W + 4.4} fill="url(#campo-vinheta)" />

      <g fill="none" stroke={CAL} strokeLinejoin="round">
        <g strokeWidth={0.9} opacity={0.12}>
          <LinhasDoCampo />
        </g>
        <g strokeWidth={0.38} opacity={0.92}>
          <LinhasDoCampo />
        </g>
      </g>
      {/* Gols com rede e traves */}
      {[-2.4, L].map((x) => (
        <g key={x}>
          <rect x={x} y={W / 2 - 3.66} width={2.4} height={7.32} fill="url(#campo-rede)" />
          <rect
            x={x}
            y={W / 2 - 3.66}
            width={2.4}
            height={7.32}
            fill="none"
            stroke="#ffffff"
            strokeWidth={0.45}
          />
        </g>
      ))}
      <g fill={CAL} opacity={0.92}>
        <circle cx={L / 2} cy={W / 2} r={0.45} />
        <circle cx={11} cy={W / 2} r={0.4} />
        <circle cx={L - 11} cy={W / 2} r={0.4} />
      </g>
    </>
  );
}

function LinhasDoCampo() {
  return (
    <>
      <rect x={0} y={0} width={L} height={W} />
      <line x1={L / 2} y1={0} x2={L / 2} y2={W} />
      <circle cx={L / 2} cy={W / 2} r={9.15} />
      <rect x={0} y={W / 2 - 20.16} width={16.5} height={40.32} />
      <rect x={L - 16.5} y={W / 2 - 20.16} width={16.5} height={40.32} />
      <rect x={0} y={W / 2 - 9.16} width={5.5} height={18.32} />
      <rect x={L - 5.5} y={W / 2 - 9.16} width={5.5} height={18.32} />
      <path d={`M16.5 ${W / 2 - 7.3} A9.15 9.15 0 0 1 16.5 ${W / 2 + 7.3}`} />
      <path d={`M${L - 16.5} ${W / 2 - 7.3} A9.15 9.15 0 0 0 ${L - 16.5} ${W / 2 + 7.3}`} />
      <path d="M0 1 A1 1 0 0 0 1 0" />
      <path d={`M${L - 1} 0 A1 1 0 0 0 ${L} 1`} />
      <path d={`M0 ${W - 1} A1 1 0 0 1 1 ${W}`} />
      <path d={`M${L - 1} ${W} A1 1 0 0 1 ${L} ${W - 1}`} />
    </>
  );
}

/** Gradientes e texturas do campo e das fichas (os ids se repetem em cada SVG com o mesmo desenho). */
function DefsDoCampo() {
  return (
    <defs>
      <linearGradient id="campo-luz" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity={0.1} />
        <stop offset="0.45" stopColor="#ffffff" stopOpacity={0} />
        <stop offset="1" stopColor="#000000" stopOpacity={0.14} />
      </linearGradient>
      <radialGradient id="campo-vinheta" cx="0.5" cy="0.5" r="0.75">
        <stop offset="0.6" stopColor="#000000" stopOpacity={0} />
        <stop offset="1" stopColor="#000000" stopOpacity={0.3} />
      </radialGradient>
      <linearGradient id="campo-pista" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffffff" stopOpacity={0.06} />
        <stop offset="1" stopColor="#000000" stopOpacity={0.25} />
      </linearGradient>
      <pattern id="campo-textura" width="1.6" height="1.6" patternUnits="userSpaceOnUse">
        <rect x={0.2} y={0.3} width={0.12} height={0.5} fill="#ffffff" opacity={0.05} />
        <rect x={1} y={1} width={0.12} height={0.45} fill="#000000" opacity={0.07} />
      </pattern>
      <pattern id="campo-rede" width="0.6" height="0.6" patternUnits="userSpaceOnUse">
        <rect width="0.6" height="0.6" fill="#0d2416" opacity={0.55} />
        <path d="M0 0 L0.6 0.6 M0.6 0 L0 0.6" stroke="#ffffff" strokeWidth={0.07} opacity={0.6} />
      </pattern>
      <radialGradient id="ficha-luz" cx="0.35" cy="0.3" r="0.75">
        <stop offset="0" stopColor="#ffffff" stopOpacity={0.6} />
        <stop offset="0.45" stopColor="#ffffff" stopOpacity={0.12} />
        <stop offset="1" stopColor="#000000" stopOpacity={0.22} />
      </radialGradient>
    </defs>
  );
}

/**
 * Ficha de jogador com volume, como um botão de futebol de mesa visto de cima: sombra no gramado,
 * base mais escura, face com luz de cima à esquerda e borda na cor de contraste. O texto (número
 * ou sigla) vai em relevo. Desenhada em volta de (0, 0); `r` é o raio da face.
 */
export function FichaDoJogador({
  r,
  cor,
  borda,
  texto,
  rotulo,
  tamanhoDoRotulo,
  realce = false,
}: {
  r: number;
  cor: string;
  borda: string;
  texto: string;
  rotulo?: string | number | undefined;
  tamanhoDoRotulo?: number;
  /** Em destaque (com a bola, sendo arrastado): borda branca e mais grossa. */
  realce?: boolean;
}) {
  const fonte = tamanhoDoRotulo ?? r * 1.05;
  return (
    <>
      <ellipse
        cx={r * 0.28}
        cy={r * 0.62}
        rx={r * 1.05}
        ry={r * 0.72}
        fill="#000000"
        opacity={0.35}
      />
      <circle r={r} cy={r * 0.16} style={{ fill: `color-mix(in srgb, ${cor} 60%, #000000)` }} />
      <circle r={r} fill={cor} />
      <circle r={r} fill="url(#ficha-luz)" />
      <circle
        r={r - (realce ? 0.3 : 0.2)}
        fill="none"
        stroke={realce ? "#ffffff" : borda}
        strokeWidth={realce ? 0.6 : 0.4}
      />
      {rotulo !== undefined && rotulo !== "" && (
        <>
          <text
            y={fonte * 0.37 + 0.12}
            textAnchor="middle"
            fontSize={fonte}
            fontWeight={900}
            fill="#000000"
            opacity={0.35}
          >
            {rotulo}
          </text>
          <text y={fonte * 0.37} textAnchor="middle" fontSize={fonte} fontWeight={900} fill={texto}>
            {rotulo}
          </text>
        </>
      )}
    </>
  );
}
