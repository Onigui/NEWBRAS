/**
 * Mini-campo: os 22 e a bola vistos de cima, deslizando entre um segundo de jogo e o seguinte.
 * O eixo y é invertido para desenhar (a esquerda de quem ataca para a direita fica em cima),
 * igual ao editor de formação.
 */
import type { Camisa } from "@newbras/data";
import type { Evento } from "@newbras/engine";
import { FichaDoJogador, MarcacoesCampo } from "../components/Pitch";
import type { Instantaneo } from "./usePartidaAoVivo";
import { t } from "@newbras/textos";

export interface CorTime {
  fundo: string;
  texto: string;
  /** Cor do calção (a segunda cor da camisa), para as miniaturas da 2.5D. */
  calcao?: string;
  /** Desenho da camisa, para os jogadores em 3D. */
  padrao?: Camisa["padrao"];
}

interface Props {
  anterior: Instantaneo;
  atual: Instantaneo;
  fracao: number;
  cores: {
    casa: CorTime;
    fora: CorTime;
  };
  numeros: readonly (number | undefined)[];
  destaque: Evento | null;
  rotuloDestaque?: string;
  /** Ocupa a altura de quem o contém (centralizado, sem distorcer). */
  preencher?: boolean;
  /**
   * Coletivo em campo reduzido (17m): metros de verdade por metro do desenho. As fichas e a bola
   * ficam maiores no campo pequeno (o campo é o mesmo desenho, na proporção certa).
   */
  escala?: number;
  /** Onde a bola acabou de passar (do mais antigo ao mais novo), para o rastro atrás dela. */
  rastro?: readonly { x: number; y: number; idade: number }[];
  /**
   * Especialidade que decide o lance: destaque rápido em cima do jogador (nome da especialidade
   * na cor do nível e o nome dele), antes da bola sair. `progresso` vai de 0 a 1.
   */
  especial?: {
    x: number;
    y: number;
    titulo: string;
    jogador: string;
    cor: string;
    progresso: number;
    parado: boolean;
  } | null;
}

const tela = (y: number) => 68 - y;
const entre = (a: number, b: number, f: number) =>
  Number.isNaN(a) ? b : Number.isNaN(b) ? b : a + (b - a) * f;

export function MiniCampo({
  anterior,
  atual,
  fracao,
  cores,
  numeros,
  destaque,
  rotuloDestaque,
  preencher = false,
  rastro = [],
  especial = null,
  escala = 1,
}: Props) {
  const tamanho = Math.sqrt(1 / escala);
  const porTime = atual.posicoes.length / 4;
  const bx = entre(anterior.bola[0], atual.bola[0], fracao);
  const by = entre(anterior.bola[1], atual.bola[1], fracao);
  return (
    <svg
      viewBox="-6 -6 117 80"
      className={`${preencher ? "h-full" : ""} w-full rounded-md`}
      role="img"
      aria-label={t("Mini-campo da partida")}
    >
      <MarcacoesCampo />
      {rastro.length > 1 && (
        // Rastro curto atrás da bola (embaixo dos jogadores): some aos poucos, só para dar a noção de movimento. Fica
        // escondido com "menos movimento".
        <g className="rastro-bola" strokeLinecap="butt" pointerEvents="none">
          {rastro.slice(1).map((p, i) => {
            const de = rastro[i] as (typeof rastro)[number];
            const vida = 1 - p.idade;
            if (vida <= 0) return null;
            return (
              <line
                key={i}
                x1={de.x}
                y1={tela(de.y)}
                x2={p.x}
                y2={tela(p.y)}
                stroke="#fff6c4"
                strokeOpacity={0.75 * vida}
                strokeWidth={0.35 + 1.1 * vida}
              />
            );
          })}
          <line
            x1={(rastro[rastro.length - 1] as (typeof rastro)[number]).x}
            y1={tela((rastro[rastro.length - 1] as (typeof rastro)[number]).y)}
            x2={bx}
            y2={tela(by)}
            stroke="#fff6c4"
            strokeOpacity={0.75}
            strokeWidth={1.45}
          />
        </g>
      )}
      {Array.from({ length: porTime * 2 }, (_, i) => {
        const x = entre(anterior.posicoes[i * 2] ?? NaN, atual.posicoes[i * 2] ?? NaN, fracao);
        const y = entre(
          anterior.posicoes[i * 2 + 1] ?? NaN,
          atual.posicoes[i * 2 + 1] ?? NaN,
          fracao,
        );
        if (Number.isNaN(x) || Number.isNaN(y)) return null;
        const cor = i < porTime ? cores.casa : cores.fora;
        const comBola = atual.dono === i;
        return (
          <g key={i} transform={`translate(${x} ${tela(y)})`}>
            <FichaDoJogador
              r={(comBola ? 2.2 : 1.95) * tamanho}
              cor={cor.fundo}
              borda={cor.texto}
              texto={cor.texto}
              rotulo={numeros[i]}
              tamanhoDoRotulo={1.9 * tamanho}
              realce={comBola}
            />
          </g>
        );
      })}
      <g transform={`translate(${bx} ${tela(by)}) scale(${tamanho})`}>
        <ellipse cx={0.35} cy={0.7} rx={0.95} ry={0.6} fill="#000000" opacity={0.35} />
        <circle r={0.9} fill="#ffffff" stroke="#111b26" strokeWidth={0.3} />
        <circle r={0.9} fill="url(#ficha-luz)" />
      </g>
      {especial &&
        (() => {
          // Entra crescendo no primeiro quarto do anúncio (parado com "menos movimento").
          const escala = especial.parado ? 1 : Math.min(1, 0.4 + especial.progresso * 2.4);
          const cy = tela(especial.y);
          const largura = 34;
          const bxEsp = Math.min(Math.max(especial.x, largura / 2 + 1), 105 - largura / 2 - 1);
          const byEsp = cy > 14 ? cy - 9 : cy + 9;
          return (
            <g
              pointerEvents="none"
              role="status"
              aria-label={`${especial.titulo}: ${especial.jogador}`}
            >
              <circle
                cx={especial.x}
                cy={cy}
                r={3.2}
                fill="none"
                stroke={especial.cor}
                strokeWidth={0.6}
                opacity={0.9}
              />
              <g transform={`translate(${bxEsp} ${byEsp}) scale(${escala})`}>
                <rect
                  x={-largura / 2}
                  y={-4.6}
                  width={largura}
                  height={9.2}
                  rx={1.6}
                  fill="var(--color-placar)"
                  stroke={especial.cor}
                  strokeWidth={0.5}
                  opacity={0.95}
                />
                <text
                  y={-0.6}
                  textAnchor="middle"
                  fontSize={3.1}
                  fontWeight={900}
                  fill={especial.cor}
                >
                  {"★ "}
                  {especial.titulo}
                </text>
                <text y={3.2} textAnchor="middle" fontSize={2.4} fontWeight={700} fill="#ffffff">
                  {especial.jogador}
                </text>
              </g>
            </g>
          );
        })()}
      {destaque && rotuloDestaque && (
        <g>
          <rect
            x={22}
            y={26}
            width={61}
            height={16}
            rx={2}
            fill="var(--color-placar)"
            opacity={0.88}
          />
          <text
            x={52.5}
            y={37.5}
            textAnchor="middle"
            fontSize={8}
            fontWeight={900}
            fill="var(--color-canarinho)"
            fontFamily="var(--font-placar, inherit)"
          >
            {rotuloDestaque}
          </text>
        </g>
      )}
    </svg>
  );
}
