/**
 * Editor de escalação em campo: os 11 arrastáveis, cada um com a posição de campo (CA, VOL, PD...)
 * e a nota dele ali, que muda na hora conforme o lugar e a função. Abaixo do campo ficam o banco e,
 * antes do jogo, quem está fora da partida. Arrastar troca (em campo, com o banco ou com quem está
 * fora); clicar e soltar abre o cartão do jogador, com a posição e a função quando ele está em campo.
 * O goleiro fica no gol.
 */
import { InstrucoesDoJogador } from "./InstrucoesDoJogador";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  desenhoDaFormacao,
  entrosamentoDaDupla,
  FAIXA_MEIO_ATAQUE,
  formacaoPersonalizada,
  frieza,
  notaDeCobranca,
  LIMITES_VAGA,
  papelNaVaga,
  validarFormacao,
  type JogadorPartida,
  type Vaga,
  type InstrucoesIndividuais,
} from "@newbras/engine";
import {
  DADOS_ESPECIALIDADE,
  DADOS_FUNCAO,
  detalhesDosAtributos,
  especialidadesDaPosicao,
  especialidadesDosDetalhes,
  faltaParaProximoNivel,
  NOME_POSICAO_CAMPO,
  notaNoPapel,
  papeisPossiveis,
  papelValido,
  posicaoDaVaga,
  posicoesNaturais,
  melhorPapel,
  POSICOES_CAMPO,
  type Detalhes,
  type Especialidade,
  type Especialidades,
  type NivelEspecialidade,
  type PapelEmCampo,
  type Posicao,
} from "@newbras/data";
import { PainelDeAtributos } from "../carreira/Detalhes";
import { FichaDoJogador, MarcacoesCampo } from "./Pitch";
import { HUMOR } from "../partida/Resumo";
import { t } from "@newbras/textos";

/** A melhor posição de campo do jogador (a sigla na bolinha do banco e de quem está fora do jogo). */
function melhorPosicao(j: JogadorPartida): string {
  return j.posicoesCampo?.[0] ?? posicoesNaturais(j)[0] ?? j.posicao;
}

const COR: Record<Posicao, string> = {
  G: "#f4c430",
  L: "#7cc4f5",
  Z: "#4a90d9",
  M: "#7ed37a",
  A: "#ff8a5c",
};

/**
 * O motor guarda a esquerda do time em y > 34. Na tela o time ataca para a direita, então a
 * esquerda dele fica em cima: o eixo y é invertido para desenhar (e desinvertido ao arrastar).
 */
const tela = (y: number) => 68 - y;

/** Cor da nota comparada com a força: verde rende o que vale; vermelho, bem menos. */
export function corDaNotaNaVaga(nota: number, forca: number): string {
  const d = nota - forca;
  if (d >= -1) return "#7ed37a";
  if (d >= -4) return "#f4e04d";
  if (d >= -9) return "#ffa64d";
  return "#ff6b5c";
}

/** Papel e nota de um jogador numa vaga, com a escolha do técnico (ou a melhor dele ali). */
export function papelENota(j: JogadorPartida, vaga: Vaga, escolhido?: PapelEmCampo | null) {
  const papel = papelNaVaga(j, vaga, escolhido);
  return { papel, nota: notaNoPapel(j, papel) };
}

/** Nome curto da função, para caber no campo e nas listas. */
export const nomeDoPapel = (p: PapelEmCampo) =>
  DADOS_FUNCAO[p.funcao].nome === NOME_POSICAO_CAMPO[p.posicao]
    ? NOME_POSICAO_CAMPO[p.posicao]
    : `${NOME_POSICAO_CAMPO[p.posicao]}, ${DADOS_FUNCAO[p.funcao].nome.toLowerCase()}`;

/** Abaixo disto o entrosamento da dupla aparece em amarelo; abaixo de 55, em vermelho (16c). */
const DUPLA_BOA = 70;
const DUPLA_FRACA = 55;
const corDaDupla = (valor: number) =>
  valor >= DUPLA_BOA ? "#7ed37a" : valor >= DUPLA_FRACA ? "#f4c430" : "#ff6b5c";

/**
 * Duplas vizinhas no campo (16c): cada jogador com os dois companheiros mais perto, até 32 m,
 * sem repetir a dupla. Devolve as duas vagas e o entrosamento da dupla (o do menos entrosado
 * pesa mais; compatriotas se entendem um pouco melhor).
 */
export function duplasVizinhas(
  vagas: readonly Vaga[],
  ocupantes: readonly (JogadorPartida | null)[],
  entrosamentoDe: (id: string) => number,
  nacionalidadeDe?: (id: string) => string | undefined,
): [number, number, number][] {
  const vistas = new Set<string>();
  const duplas: [number, number, number][] = [];
  vagas.forEach((v, a) => {
    const ja = ocupantes[a];
    if (!ja) return;
    const perto = vagas
      .map((w, b) => ({ b, d: Math.hypot(w.x - v.x, w.y - v.y) }))
      .filter(({ b, d }) => b !== a && ocupantes[b] && d <= 32)
      .sort((x, y) => x.d - y.d)
      .slice(0, 2);
    for (const { b } of perto) {
      const chave = a < b ? `${a}-${b}` : `${b}-${a}`;
      if (vistas.has(chave)) continue;
      vistas.add(chave);
      const jb = ocupantes[b]!;
      const pa = nacionalidadeDe?.(ja.id);
      const compatriotas = !!pa && pa === nacionalidadeDe?.(jb.id);
      duplas.push([
        a,
        b,
        entrosamentoDaDupla(entrosamentoDe(ja.id), entrosamentoDe(jb.id), compatriotas),
      ]);
    }
  });
  return duplas;
}

interface Props {
  /** Entrosamento de cada jogador: com ele, o campo mostra as linhas entre vizinhos (16c). */
  entrosamentoDe?: ((id: string) => number) | undefined;
  /** Nacionalidade de cada jogador: compatriotas vizinhos se entendem um pouco melhor. */
  nacionalidadeDe?: ((id: string) => string | undefined) | undefined;
  vagas: readonly Vaga[];
  /** Quem ocupa cada vaga (mesma ordem das vagas; null = vaga vazia). */
  ocupantes: readonly (JogadorPartida | null)[];
  /** Posição e função pedidas em cada vaga (null = a melhor de quem estiver lá). */
  papeis?: readonly (PapelEmCampo | null)[];
  selecionada?: number | null;
  onSelecionar?: (vaga: number | null) => void;
  onMudar: (vagas: Vaga[]) => void;
  /** O técnico escolhe a posição e a função de quem está na vaga (null = automática). */
  onPapel?: (vaga: number, papel: PapelEmCampo | null) => void;
  /**
   * Soltar um jogador em cima de outro troca os dois de vaga (cada um assume a posição e a função
   * da vaga do outro). Recebe as duas vagas e o desenho de antes do arraste, para restaurar.
   */
  onTrocarVagas?: (a: number, b: number, vagas: Vaga[]) => void;
  /** Jogadores em campo machucados (cruz vermelha ao lado), na partida ao vivo. */
  machucados?: ReadonlySet<string>;
  /** Avisos por jogador (lesionado, suspenso, poupar), mostrados no cartão. */
  avisos?: ReadonlyMap<string, string> | undefined;
  /** Ícone de estado de cada jogador (band-aid, cruz, cartão, seleção, poupar), ao lado da bolinha. */
  icones?: ReadonlyMap<string, IconeEstado> | undefined;
  /** Aba Histórico do popup (números na carreira); sem ela, a aba avisa que é da carreira. */
  historicoDe?: ((id: string) => ReactNode) | undefined;
  /** Instruções individuais (aba Instruções do popup); sem `onIndividuais`, a aba não aparece. */
  individuaisDe?: ((id: string) => InstrucoesIndividuais | undefined) | undefined;
  onIndividuais?: ((id: string, ind: InstrucoesIndividuais) => void) | undefined;
  /** Reservas, na primeira fileira abaixo do campo. */
  banco?: readonly JogadorPartida[];
  /** Quem fica fora da partida (antes do jogo), nas fileiras de baixo. */
  foraDoJogo?: readonly JogadorPartida[];
  /**
   * Arrastar um jogador do campo para cima de alguém do banco ou de fora (ou o contrário) faz a
   * troca. Recebe a vaga, quem entra e o desenho de antes do arraste, para restaurar.
   */
  onBanco?: (vaga: number, entra: string, vagas: Vaga[]) => void;
  /** Troca um reserva com alguém que estava fora da partida. */
  onTrocarReservas?: (reserva: string, fora: string) => void;
  /**
   * Põe no banco quem está fora do jogo (se o banco tem vaga) ou tira do banco, sem troca: o banco
   * pode ficar incompleto (com desfalques, não há gente para todas as vagas).
   */
  onAlternarBanco?: (id: string) => void;
  /** Motivo de o banco não poder ser usado agora (sem trocas); null = pode. */
  bancoBloqueado?: string | null;
  /** Sem o texto de ajuda embaixo (na partida, o espaço vai para o campo). */
  semAjuda?: boolean;
  /**
   * Cabe na altura de quem o contém (a aba Time da partida): o campo e o banco encolhem juntos,
   * sem rolagem, para dar para arrastar do banco para o campo.
   */
  caber?: boolean;
}

/** Distância (em metros) para o jogador solto contar como em cima de outro. */
const RAIO_DA_TROCA = 4;
/** Primeira fileira do banco (no desenho) e a distância entre as fileiras. */
const BANCO_Y = 88;
const ENTRE_FILEIRAS = 12.5;
/**
 * Jogadores por fileira abaixo do campo (pedido do dono): em grade, como no FC, para os nomes não
 * se encostarem.
 */
const POR_FILEIRA = 7;
/** Distância entre as colunas da grade (metros do desenho). */
const ENTRE_COLUNAS = 14.5;
/** Nome que cabe na coluna: o sobrenome, cortado com reticências se for longo. */
const nomeNaGrade = (nome: string) => {
  const curto = nome.split(" ").at(-1) ?? nome;
  return curto.length > 11 ? `${curto.slice(0, 10)}…` : curto;
};

interface LugarReserva {
  jogador: JogadorPartida;
  grupo: "banco" | "fora";
  x: number;
  y: number;
}

/** Lugar de cada um abaixo do campo: o banco numa fileira, quem está fora nas seguintes. */
function lugaresAbaixo(
  banco: readonly JogadorPartida[],
  fora: readonly JogadorPartida[],
): { lugares: LugarReserva[]; fileiras: { y: number; grupo: "banco" | "fora" }[] } {
  const lugares: LugarReserva[] = [];
  const fileiras: { y: number; grupo: "banco" | "fora" }[] = [];
  let y = BANCO_Y;
  for (const [grupo, lista] of [
    ["banco", banco],
    ["fora", fora],
  ] as const) {
    if (!lista.length && grupo === "fora") continue;
    // O título de cada grupo pede um respiro acima da primeira fileira dele.
    if (grupo === "fora" && fileiras.length) y += 6;
    for (let i = 0; i < Math.max(1, lista.length); i += POR_FILEIRA) {
      const fileira = lista.slice(i, i + POR_FILEIRA);
      // Grade alinhada à esquerda: as colunas ficam no mesmo lugar em todas as fileiras.
      fileira.forEach((jogador, k) =>
        lugares.push({ jogador, grupo, x: 8 + ENTRE_COLUNAS * k, y }),
      );
      fileiras.push({ y, grupo });
      y += ENTRE_FILEIRAS;
    }
  }
  return { lugares, fileiras };
}

export function EditorFormacao({
  vagas,
  ocupantes,
  papeis = [],
  selecionada = null,
  onSelecionar,
  onMudar,
  onPapel,
  onTrocarVagas,
  machucados,
  avisos,
  banco,
  foraDoJogo,
  onBanco,
  onTrocarReservas,
  onAlternarBanco,
  bancoBloqueado = null,
  semAjuda = false,
  icones,
  historicoDe,
  individuaisDe,
  onIndividuais,
  caber = false,
  entrosamentoDe,
  nacionalidadeDe,
}: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const caixa = useRef<HTMLDivElement>(null);
  /** Jogador do campo arrastado para baixo do campo (o desenho volta ao lugar; ele segue o ponteiro). */
  const [fantasma, setFantasma] = useState<{ x: number; y: number } | null>(null);
  const [arrastando, setArrastando] = useState<number | null>(null);
  /** A linha de entrosamento sob o mouse: as duas vagas e o valor da dupla. */
  const [dupla, setDupla] = useState<[number, number, number] | null>(null);
  const duplas = entrosamentoDe
    ? duplasVizinhas(vagas, ocupantes, entrosamentoDe, nacionalidadeDe)
    : [];
  /** O quadrinho no meio da linha: os dois, o entrosamento da dupla e o de cada um. */
  const rotuloDaDupla = () => {
    if (!dupla || !entrosamentoDe) return null;
    const [a, b, valor] = dupla;
    const ja = ocupantes[a];
    const jb = ocupantes[b];
    if (!ja || !jb) return null;
    const va = vagas[a]!;
    const vb = vagas[b]!;
    const sobrenome = (j: JogadorPartida) => j.nome.split(" ").at(-1) ?? j.nome;
    const linha1 = t("{a} e {b}: {valor}", { a: sobrenome(ja), b: sobrenome(jb), valor });
    const linha2 = t("{a} {va}, {b} {vb}", {
      a: sobrenome(ja),
      va: Math.round(entrosamentoDe(ja.id)),
      b: sobrenome(jb),
      vb: Math.round(entrosamentoDe(jb.id)),
    });
    const largura = Math.max(linha1.length * 1.45, linha2.length * 1.15) + 4;
    const x = Math.min(105 - largura / 2, Math.max(largura / 2, (va.x + vb.x) / 2));
    const y = Math.max(5, (tela(va.y) + tela(vb.y)) / 2 - 4);
    return (
      <g transform={`translate(${x} ${y})`} pointerEvents="none">
        <rect
          x={-largura / 2}
          y={-3.6}
          width={largura}
          height={7.4}
          rx={1}
          fill="#0f1922"
          fillOpacity={0.94}
          stroke={corDaDupla(valor)}
          strokeWidth={0.3}
        />
        <text y={-0.6} textAnchor="middle" fontSize={2.5} fontWeight={700} fill="#f4f1e8">
          {linha1}
        </text>
        <text y={2.6} textAnchor="middle" fontSize={1.9} fill="#b8c2cc">
          {linha2}
        </text>
      </g>
    );
  };
  const inicio = useRef<{
    x: number;
    y: number;
    moveu: boolean;
    /** O desenho antes do arraste. */
    vagas: Vaga[];
  } | null>(null);
  /** Vaga sob o jogador arrastado (troca ao soltar). */
  const [alvo, setAlvo] = useState<number | null>(null);
  /** Reserva (ou de fora) sob o jogador arrastado. */
  const [alvoReserva, setAlvoReserva] = useState<string | null>(null);
  /** Reserva sendo arrastado, com o ponto onde está (no desenho) e se já se mexeu. */
  const [doBanco, setDoBanco] = useState<{
    id: string;
    grupo: "banco" | "fora";
    x: number;
    y: number;
    x0: number;
    y0: number;
    moveu: boolean;
  } | null>(null);
  /** Reserva com o cartão aberto. */
  const [reservaAberta, setReservaAberta] = useState<string | null>(null);
  const problemas = validarFormacao(vagas);
  const comBanco = !!banco && !!onBanco;
  const { lugares, fileiras } = comBanco
    ? lugaresAbaixo(banco ?? [], foraDoJogo ?? [])
    : { lugares: [], fileiras: [] };
  const bancoLivre = comBanco && !bancoBloqueado;
  const altura = comBanco ? (fileiras.at(-1)?.y ?? BANCO_Y) + 8 : 74;
  const livre = (grupo: "banco" | "fora") => (grupo === "banco" ? bancoLivre : comBanco);

  // Esc fecha o cartão.
  useEffect(() => {
    const fechar = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setReservaAberta(null);
      onSelecionar?.(null);
    };
    window.addEventListener("keydown", fechar);
    return () => window.removeEventListener("keydown", fechar);
  }, [onSelecionar]);

  // Clicar fora do editor fecha o cartão.
  const cartaoAberto = selecionada !== null || reservaAberta !== null;
  useEffect(() => {
    if (!cartaoAberto) return;
    const fora = (e: PointerEvent) => {
      if (caixa.current?.contains(e.target as Node)) return;
      setReservaAberta(null);
      onSelecionar?.(null);
    };
    document.addEventListener("pointerdown", fora);
    return () => document.removeEventListener("pointerdown", fora);
  }, [cartaoAberto, onSelecionar]);

  /** Ponto do ponteiro no desenho (y da tela). */
  const noDesenho = (e: React.PointerEvent): { x: number; y: number } | null => {
    const el = svg.current;
    const matriz = el?.getScreenCTM();
    if (!el || !matriz) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(matriz.inverse());
    return { x: p.x, y: p.y };
  };
  const paraCampo = (e: React.PointerEvent): { x: number; y: number } | null => {
    const p = noDesenho(e);
    return p ? { x: p.x, y: tela(p.y) } : null;
  };

  /** Alguém abaixo do campo perto de um ponto do desenho. */
  const reservaSob = (x: number, y: number, exceto?: string): LugarReserva | null => {
    let melhor: LugarReserva | null = null;
    let menor = RAIO_DA_TROCA;
    for (const l of lugares) {
      if (l.jogador.id === exceto || !livre(l.grupo)) continue;
      const d = Math.hypot(l.x - x, l.y - y);
      if (d < menor) {
        menor = d;
        melhor = l;
      }
    }
    return melhor;
  };

  /** Vaga do campo perto de um ponto do desenho (para o reserva arrastado). */
  const vagaNoDesenho = (x: number, y: number): number | null => {
    let melhor: number | null = null;
    let menor = RAIO_DA_TROCA;
    vagas.forEach((v, k) => {
      if (!ocupantes[k]) return;
      const d = Math.hypot(v.x - x, tela(v.y) - y);
      if (d < menor) {
        menor = d;
        melhor = k;
      }
    });
    return melhor;
  };

  const mover = (i: number, x: number, y: number) => {
    const pontos = vagas.map((v) => ({ x: v.x, y: v.y }));
    pontos[i] = { x, y };
    onMudar(formacaoPersonalizada(pontos, vagas));
  };

  /** Outra vaga (do desenho de antes do arraste) perto do ponto, se houver troca. */
  const vagaSob = (i: number, x: number, y: number): number | null => {
    const antes = inicio.current?.vagas;
    if (!onTrocarVagas || !antes || i === 0) return null;
    let melhor: number | null = null;
    let menor = RAIO_DA_TROCA;
    antes.forEach((v, k) => {
      if (k === i || k === 0) return;
      const d = Math.hypot(v.x - x, v.y - y);
      if (d < menor) {
        menor = d;
        melhor = k;
      }
    });
    return melhor;
  };

  /** Em que fileira de baixo do campo está um ponto (banco ou fora do jogo). */
  const grupoSob = (y: number): "banco" | "fora" | null => {
    if (y < BANCO_Y - ENTRE_FILEIRAS / 2) return null;
    const primeiraFora = fileiras.find((f) => f.grupo === "fora")?.y ?? BANCO_Y + ENTRE_FILEIRAS;
    return y < primeiraFora - ENTRE_FILEIRAS / 2 ? "banco" : "fora";
  };

  const limpar = () => {
    setFantasma(null);
    setArrastando(null);
    setAlvo(null);
    setAlvoReserva(null);
    setDoBanco(null);
    inicio.current = null;
  };

  const soltar = () => {
    const ini = inicio.current;
    if (doBanco) {
      if (!doBanco.moveu) {
        // Clique: abre (ou fecha) o cartão do jogador de baixo do campo.
        setReservaAberta(reservaAberta === doBanco.id ? null : doBanco.id);
        onSelecionar?.(null);
      } else if (alvo !== null && onBanco) {
        onBanco(
          alvo,
          doBanco.id,
          vagas.map((v) => ({ ...v })),
        );
      } else if (alvoReserva && onTrocarReservas) {
        const outro = lugares.find((l) => l.jogador.id === alvoReserva);
        if (outro && outro.grupo !== doBanco.grupo)
          onTrocarReservas(
            doBanco.grupo === "banco" ? doBanco.id : alvoReserva,
            doBanco.grupo === "banco" ? alvoReserva : doBanco.id,
          );
      } else if (onAlternarBanco && grupoSob(doBanco.y) !== doBanco.grupo) {
        // Solto no espaço vazio da outra fileira: sai do banco, ou entra se houver vaga.
        onAlternarBanco(doBanco.id);
      }
      limpar();
      return;
    }
    if (arrastando !== null && ini && !ini.moveu) {
      setReservaAberta(null);
      onSelecionar?.(selecionada === arrastando ? null : arrastando);
    } else if (arrastando !== null && ini && alvoReserva !== null && onBanco) {
      onBanco(arrastando, alvoReserva, ini.vagas);
    } else if (arrastando !== null && ini && alvo !== null && onTrocarVagas) {
      onTrocarVagas(arrastando, alvo, ini.vagas);
      if (selecionada === arrastando) onSelecionar?.(alvo);
    }
    limpar();
  };

  // Cartão aberto: um jogador em campo (com as funções) ou um de baixo do campo.
  const vagaAberta = selecionada !== null && ocupantes[selecionada] ? selecionada : null;
  const lugarAberto = reservaAberta
    ? (lugares.find((l) => l.jogador.id === reservaAberta) ?? null)
    : null;
  const jogadorAberto =
    vagaAberta !== null ? (ocupantes[vagaAberta] ?? null) : (lugarAberto?.jogador ?? null);
  const ancora =
    vagaAberta !== null && vagas[vagaAberta]
      ? { x: vagas[vagaAberta].x, y: tela(vagas[vagaAberta].y) }
      : lugarAberto
        ? { x: lugarAberto.x, y: lugarAberto.y }
        : null;

  return (
    <div className={`flex flex-col gap-1.5 ${caber ? "h-full min-h-0 items-center" : ""}`}>
      <div
        className={caber ? "relative h-full max-w-full" : "relative"}
        style={caber ? { aspectRatio: `117 / ${altura + 6}` } : undefined}
        ref={caixa}
      >
        <svg
          ref={svg}
          viewBox={`-6 -6 117 ${altura + 6}`}
          className={`${caber ? "h-full" : ""} w-full touch-none rounded select-none`}
          onPointerMove={(e) => {
            if (doBanco) {
              const d = noDesenho(e);
              if (!d) return;
              const moveu =
                doBanco.moveu ||
                (livre(doBanco.grupo) && Math.hypot(d.x - doBanco.x0, d.y - doBanco.y0) > 1.2);
              setDoBanco({ ...doBanco, x: d.x, y: d.y, moveu });
              if (!moveu) return;
              const vaga = vagaNoDesenho(d.x, d.y);
              setAlvo(vaga);
              setAlvoReserva(
                vaga === null ? (reservaSob(d.x, d.y, doBanco.id)?.jogador.id ?? null) : null,
              );
              return;
            }
            if (arrastando === null) return;
            const p = paraCampo(e);
            const d = noDesenho(e);
            if (!p || !d) return;
            const ini = inicio.current;
            if (ini && !ini.moveu && Math.hypot(p.x - ini.x, p.y - ini.y) < 1.2) return;
            if (ini) ini.moveu = true;
            const reserva = ocupantes[arrastando]
              ? (reservaSob(d.x, d.y)?.jogador.id ?? null)
              : null;
            setAlvoReserva(reserva);
            // Abaixo do campo: o desenho volta ao lugar e o jogador segue o ponteiro até o banco.
            if (comBanco && d.y > 70 && ocupantes[arrastando]) {
              if (!fantasma && ini) onMudar(ini.vagas.map((v) => ({ ...v })));
              setFantasma({ x: d.x, y: d.y });
              setAlvo(null);
              return;
            }
            if (fantasma) setFantasma(null);
            // O goleiro não sai do gol: só pode ser arrastado até o banco.
            if (arrastando === 0) return;
            setAlvo(reserva ? null : vagaSob(arrastando, p.x, p.y));
            mover(arrastando, p.x, p.y);
          }}
          onPointerDown={(e) => {
            // Clicar no campo (fora de um jogador) fecha o cartão.
            if (!(e.target as Element).closest("[data-jogador]")) {
              setReservaAberta(null);
              onSelecionar?.(null);
            }
          }}
          onPointerUp={soltar}
          onPointerLeave={limpar}
          role="group"
          aria-label={t(
            "Posições do time em campo. Arraste os jogadores; clique para escolher a função. O time ataca para a direita.",
          )}
        >
          <MarcacoesCampo />
          {/* Faixas que decidem a família da vaga: defesa, meio-campo, ataque. */}
          <rect
            x={FAIXA_MEIO_ATAQUE.inicio}
            y={0}
            width={FAIXA_MEIO_ATAQUE.fim - FAIXA_MEIO_ATAQUE.inicio}
            height={68}
            fill="var(--color-cal)"
            opacity={0.05}
          />
          <g stroke="var(--color-cal)" strokeWidth={0.25} strokeDasharray="1 1.5" opacity={0.5}>
            <line x1={36} y1={0} x2={36} y2={68} />
            <line x1={FAIXA_MEIO_ATAQUE.inicio} y1={0} x2={FAIXA_MEIO_ATAQUE.inicio} y2={68} />
            <line x1={FAIXA_MEIO_ATAQUE.fim} y1={0} x2={FAIXA_MEIO_ATAQUE.fim} y2={68} />
          </g>
          {/* Linhas de entrosamento entre vizinhos (16c): verde, amarela ou vermelha. Passar o
              mouse numa linha mostra a dupla e o entrosamento dela (pedido do dono). */}
          {entrosamentoDe && arrastando === null && (
            <g strokeLinecap="round">
              {duplas.map(([a, b, valor]) => {
                const va = vagas[a]!;
                const vb = vagas[b]!;
                const sobre = dupla?.[0] === a && dupla[1] === b;
                return (
                  <g key={`${a}-${b}`}>
                    <line
                      x1={va.x}
                      y1={tela(va.y)}
                      x2={vb.x}
                      y2={tela(vb.y)}
                      stroke={corDaDupla(valor)}
                      strokeWidth={sobre ? 1.2 : 0.7}
                      strokeOpacity={sobre ? 1 : 0.75}
                      pointerEvents="none"
                    />
                    <line
                      x1={va.x}
                      y1={tela(va.y)}
                      x2={vb.x}
                      y2={tela(vb.y)}
                      stroke="transparent"
                      strokeWidth={3.2}
                      pointerEvents="stroke"
                      className="cursor-help"
                      onPointerEnter={() => setDupla([a, b, valor])}
                      onPointerLeave={() => setDupla(null)}
                    />
                  </g>
                );
              })}
            </g>
          )}
          {vagas.map((v, i) => {
            const j = ocupantes[i] ?? null;
            const info = j ? papelENota(j, v, papeis[i]) : null;
            const sigla = info?.papel.posicao ?? posicaoDaVaga(v);
            const familia = info ? DADOS_FUNCAO[info.papel.funcao].familia : v.posicao;
            const nomeCurto = j?.nome.split(" ").at(-1) ?? "";
            const ativo = selecionada === i;
            return (
              <g
                key={i}
                transform={`translate(${v.x} ${tela(v.y)})`}
                className={`group outline-none ${i === 0 ? "cursor-pointer" : "cursor-grab"}`}
                data-jogador=""
                onPointerDown={(e) => {
                  (e.target as Element).setPointerCapture?.(e.pointerId);
                  const p = paraCampo(e);
                  inicio.current = p
                    ? { ...p, moveu: false, vagas: vagas.map((x) => ({ ...x })) }
                    : null;
                  setArrastando(i);
                }}
                tabIndex={0}
                role="button"
                aria-pressed={ativo}
                aria-label={t(
                  "{nome}, {info}{info2}. Enter escolhe a função; setas movem o jogador.",
                  {
                    nome: j?.nome ?? t("Vaga vazia"),
                    info: info ? nomeDoPapel(info.papel) : NOME_POSICAO_CAMPO[sigla],
                    info2: info ? t(", nota {nota}", { nota: info.nota }) : "",
                  },
                )}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setReservaAberta(null);
                    onSelecionar?.(ativo ? null : i);
                    return;
                  }
                  if (i === 0) return;
                  const passo = e.shiftKey ? 5 : 2;
                  const d: Record<string, [number, number]> = {
                    ArrowRight: [passo, 0],
                    ArrowLeft: [-passo, 0],
                    ArrowUp: [0, passo],
                    ArrowDown: [0, -passo],
                  };
                  const delta = d[e.key];
                  if (!delta) return;
                  e.preventDefault();
                  mover(i, v.x + delta[0], v.y + delta[1]);
                }}
              >
                {ativo && <circle r={4} fill="none" stroke="#ffffff" strokeWidth={0.45} />}
                {/* Foco pelo teclado: anel próprio no lugar do contorno quadrado do navegador. */}
                <circle
                  r={4.2}
                  fill="none"
                  stroke="#7cc4f5"
                  strokeWidth={0.45}
                  className="hidden group-focus-visible:block"
                />
                {alvo === i && <Anel />}
                <FichaDoJogador
                  r={2.8}
                  cor={COR[familia]}
                  borda="var(--color-placar)"
                  texto="var(--color-placar)"
                  rotulo={sigla}
                  tamanhoDoRotulo={sigla.length > 2 ? 1.8 : 2.2}
                  realce={arrastando === i}
                />
                {j && machucados?.has(j.id) && (
                  <g transform="translate(-3.6 -3.6)">
                    <title>{t("Machucado")}</title>
                    <circle r={1.5} fill="#ffffff" />
                    <path d="M-0.9 0H0.9M0 -0.9V0.9" stroke="#e53935" strokeWidth={0.6} />
                  </g>
                )}
                {j && !machucados?.has(j.id) && (
                  <MarcaDeEstado j={j} icones={icones} avisos={avisos} />
                )}
                {j && <SetasDeHumor humor={j.humor} x={-4.6} y={0.2} />}
                {j && <BarraDeCondicao valor={j.condicao} y={3.4} meia={2.8} />}
                {j && <MarcaDeEspecialidade j={j} x={3.9} y={1.4} />}
                {info && j && (
                  <g transform="translate(3.4 -3.6)">
                    <rect
                      x={-0.2}
                      y={-1.9}
                      width={4.6}
                      height={2.6}
                      rx={0.6}
                      fill="var(--color-placar)"
                    />
                    <text
                      x={2.1}
                      y={0.1}
                      textAnchor="middle"
                      fontSize={2}
                      fontWeight={800}
                      fill={corDaNotaNaVaga(info.nota, j.forca)}
                    >
                      {info.nota}
                    </text>
                  </g>
                )}
                <text
                  y={6.5}
                  textAnchor="middle"
                  fontSize={2.3}
                  fontWeight={700}
                  fill="var(--color-cal)"
                  stroke="var(--color-placar)"
                  strokeWidth={0.5}
                  paintOrder="stroke"
                >
                  {nomeCurto}
                </text>
              </g>
            );
          })}
          {dupla && arrastando === null && entrosamentoDe && rotuloDaDupla()}
          {comBanco && (
            <g>
              <rect
                x={-4}
                y={BANCO_Y - 9.5}
                width={113}
                height={altura - BANCO_Y + 11}
                rx={1.5}
                fill="#0f1922"
                opacity={0.85}
              />
              {fileiras.map((f, k) =>
                k === 0 || fileiras[k - 1]?.grupo !== f.grupo ? (
                  <g key={`r${f.y}`}>
                    <text
                      x={-2.5}
                      y={f.y - 7}
                      fontSize={2.8}
                      fontWeight={800}
                      fill="var(--color-canarinho)"
                      className="font-placar"
                    >
                      {f.grupo === "banco"
                        ? t("Reservas ({n})", { n: banco?.length ?? 0 })
                        : t("Fora da lista ({n})", { n: foraDoJogo?.length ?? 0 })}
                    </text>
                    <text
                      x={107}
                      y={f.y - 7}
                      textAnchor="end"
                      fontSize={1.6}
                      fill="var(--color-cal)"
                      opacity={0.7}
                    >
                      {f.grupo === "banco"
                        ? bancoBloqueado
                          ? bancoBloqueado
                          : t("Arraste para o campo para trocar, ou para baixo para tirar do banco")
                        : t("Arraste para o banco (com vaga ou em cima de alguém) ou para o campo")}
                    </text>
                  </g>
                ) : null,
              )}
              {lugares.map((l) => {
                const j = l.jogador;
                const pode = livre(l.grupo);
                const arrastado = doBanco?.id === j.id && doBanco.moveu;
                return (
                  <g
                    key={j.id}
                    transform={`translate(${l.x} ${l.y})`}
                    className={`outline-none ${pode ? "cursor-grab" : "cursor-pointer"}`}
                    data-jogador=""
                    opacity={pode ? (arrastado ? 0.35 : l.grupo === "fora" ? 0.8 : 1) : 0.5}
                    onPointerDown={(e) => {
                      (e.target as Element).setPointerCapture?.(e.pointerId);
                      const d = noDesenho(e);
                      if (d)
                        setDoBanco({
                          id: j.id,
                          grupo: l.grupo,
                          x: d.x,
                          y: d.y,
                          x0: d.x,
                          y0: d.y,
                          moveu: false,
                        });
                    }}
                  >
                    <title>{j.nome}</title>
                    {reservaAberta === j.id && (
                      <circle r={3.6} fill="none" stroke="#ffffff" strokeWidth={0.45} />
                    )}
                    {alvoReserva === j.id && <Anel r={4} />}
                    <FichaDoJogador
                      r={2.5}
                      cor={COR[j.posicao]}
                      borda="var(--color-placar)"
                      texto="var(--color-placar)"
                      rotulo={melhorPosicao(j)}
                      tamanhoDoRotulo={melhorPosicao(j).length > 2 ? 1.5 : 1.9}
                    />
                    <g transform="translate(1.9 -3.5)">
                      <rect
                        x={-0.2}
                        y={-1.7}
                        width={3.9}
                        height={2.4}
                        rx={0.6}
                        fill="var(--color-placar)"
                      />
                      <text
                        x={1.75}
                        y={0.1}
                        textAnchor="middle"
                        fontSize={1.7}
                        fontWeight={800}
                        fill="var(--color-cal)"
                      >
                        {j.forca}
                      </text>
                    </g>
                    <MarcaDeEstado j={j} icones={icones} avisos={avisos} dx={-2.9} dy={-2.9} />
                    <SetasDeHumor humor={j.humor} x={-4.1} y={0.2} />
                    <BarraDeCondicao valor={j.condicao} y={3.1} meia={2.5} />
                    <text
                      y={5.8}
                      textAnchor="middle"
                      fontSize={1.8}
                      fontWeight={700}
                      fill="var(--color-cal)"
                    >
                      {nomeNaGrade(j.nome)}
                    </text>
                  </g>
                );
              })}
            </g>
          )}
          {doBanco?.moveu &&
            (() => {
              const j = lugares.find((l) => l.jogador.id === doBanco.id)?.jogador;
              return j ? (
                <g transform={`translate(${doBanco.x} ${doBanco.y})`} pointerEvents="none">
                  <FichaDoJogador
                    r={2.8}
                    cor={COR[j.posicao]}
                    borda="#ffffff"
                    texto="var(--color-placar)"
                    rotulo={melhorPosicao(j)}
                    tamanhoDoRotulo={melhorPosicao(j).length > 2 ? 1.8 : 2.2}
                    realce
                  />
                  <text
                    y={5.5}
                    textAnchor="middle"
                    fontSize={2.3}
                    fontWeight={700}
                    fill="var(--color-cal)"
                    stroke="var(--color-placar)"
                    strokeWidth={0.5}
                    paintOrder="stroke"
                  >
                    {j.nome.split(" ").at(-1)}
                  </text>
                </g>
              ) : null;
            })()}
          {fantasma &&
            arrastando !== null &&
            (() => {
              const j = ocupantes[arrastando];
              return j ? (
                <g transform={`translate(${fantasma.x} ${fantasma.y})`} pointerEvents="none">
                  <FichaDoJogador
                    r={2.8}
                    cor={COR[j.posicao]}
                    borda="#ffffff"
                    texto="var(--color-placar)"
                    rotulo={melhorPosicao(j)}
                    tamanhoDoRotulo={melhorPosicao(j).length > 2 ? 1.8 : 2.2}
                    realce
                  />
                  <text
                    y={5.5}
                    textAnchor="middle"
                    fontSize={2.3}
                    fontWeight={700}
                    fill="var(--color-cal)"
                    stroke="var(--color-placar)"
                    strokeWidth={0.5}
                    paintOrder="stroke"
                  >
                    {j.nome.split(" ").at(-1)}
                  </text>
                </g>
              ) : null;
            })()}
        </svg>
        {ancora && jogadorAberto && (
          <CartaoDoJogador
            ancora={ancora}
            altura={altura + 6}
            jogador={jogadorAberto}
            vaga={vagaAberta !== null ? (vagas[vagaAberta] ?? null) : null}
            escolhido={vagaAberta !== null ? (papeis[vagaAberta] ?? null) : null}
            aviso={avisos?.get(jogadorAberto.id)}
            historico={historicoDe?.(jogadorAberto.id)}
            individuais={individuaisDe?.(jogadorAberto.id) ?? {}}
            onIndividuais={
              onIndividuais ? (ind) => onIndividuais(jogadorAberto.id, ind) : undefined
            }
            onPapel={
              vagaAberta !== null && onPapel ? (papel) => onPapel(vagaAberta, papel) : undefined
            }
            onFechar={() => {
              setReservaAberta(null);
              onSelecionar?.(null);
            }}
          />
        )}
      </div>
      {!semAjuda && (
        <p className="text-xs text-suave">
          {t(
            "Desenho {desenhoDaFormacao}. Arraste para mudar o lugar; solte em cima de outro jogador (em campo, no banco ou fora do jogo) para trocar os dois. Clique e solte para ver o jogador e escolher a posição e a função. O número é a nota do jogador naquela vaga (verde: rende o que vale; amarelo e laranja: rende menos; vermelho: improvisado). Até 36 m do próprio gol é defesa e até {inicio} m é meio-campo. Na faixa clara, de {inicio} a {fim} m, o jogador mantém o setor de onde veio: o meia sobe até perto da área e o atacante recua sem mudar de setor. Depois de {fim} m é ataque. Campo útil de {xMin} a {xMax} m.",
            {
              desenhoDaFormacao: desenhoDaFormacao(vagas),
              inicio: FAIXA_MEIO_ATAQUE.inicio,
              fim: FAIXA_MEIO_ATAQUE.fim,
              xMin: LIMITES_VAGA.xMin,
              xMax: LIMITES_VAGA.xMax,
            },
          )}
        </p>
      )}
      {problemas.length > 0 && <p className="text-xs text-[#ff8a7e]">{problemas.join("; ")}.</p>}
    </div>
  );
}

function Anel({ r = 4.6 }: { r?: number }) {
  return <circle r={r} fill="none" stroke="#f4c430" strokeWidth={0.6} strokeDasharray="1.2 0.8" />;
}

/** Estados que viram ícone ao lado da bolinha do jogador. */
export type IconeEstado = "lesao-curta" | "lesao-longa" | "suspenso" | "selecao" | "poupar";

const TITULO_DO_ICONE: Record<IconeEstado, string> = {
  "lesao-curta": t("Lesão curta"),
  "lesao-longa": t("Lesão longa"),
  suspenso: t("Suspenso"),
  selecao: t("Com a seleção"),
  poupar: t("Poupar"),
};

/** Ícone do estado (ou um ponto, quando só há o aviso em texto). */
function MarcaDeEstado({
  j,
  icones,
  avisos,
  dx = -3.5,
  dy = -3.5,
}: {
  j: JogadorPartida;
  icones: ReadonlyMap<string, IconeEstado> | undefined;
  avisos: ReadonlyMap<string, string> | undefined;
  dx?: number;
  dy?: number;
}) {
  const icone = icones?.get(j.id);
  if (!icone) {
    if (!avisos?.has(j.id)) return null;
    return (
      <circle
        cx={dx}
        cy={dy}
        r={0.9}
        fill="#ff8a5c"
        stroke="var(--color-placar)"
        strokeWidth={0.3}
      />
    );
  }
  return (
    <g transform={`translate(${dx} ${dy})`}>
      <title>{avisos?.get(j.id) ?? TITULO_DO_ICONE[icone]}</title>
      <IconeDeEstado icone={icone} />
    </g>
  );
}

/** Desenho do ícone, centrado em 0,0 (cerca de 3 unidades de largura). */
export function IconeDeEstado({ icone }: { icone: IconeEstado }) {
  switch (icone) {
    case "lesao-curta":
      // Band-aid: tira bege inclinada com a almofada no meio.
      return (
        <g transform="rotate(-35)">
          <rect x={-1.7} y={-0.65} width={3.4} height={1.3} rx={0.6} fill="#f2c79b" />
          <rect x={-0.55} y={-0.65} width={1.1} height={1.3} fill="#d9a06b" />
          <circle cx={-1.15} cy={0} r={0.12} fill="#b07b4a" />
          <circle cx={1.15} cy={0} r={0.12} fill="#b07b4a" />
        </g>
      );
    case "lesao-longa":
      return (
        <g>
          <circle r={1.5} fill="#ffffff" />
          <path d="M-0.9 0H0.9M0 -0.9V0.9" stroke="#e53935" strokeWidth={0.6} />
        </g>
      );
    case "suspenso":
      return (
        <rect
          x={-0.75}
          y={-1.05}
          width={1.5}
          height={2.1}
          rx={0.2}
          fill="#e53935"
          stroke="var(--color-placar)"
          strokeWidth={0.25}
        />
      );
    case "selecao":
      return (
        <g>
          <circle r={1.4} fill="#2f6fd6" stroke="var(--color-placar)" strokeWidth={0.25} />
          <path
            d="M0 -0.85 L0.25 -0.25 L0.85 -0.25 L0.37 0.12 L0.55 0.75 L0 0.38 L-0.55 0.75 L-0.37 0.12 L-0.85 -0.25 L-0.25 -0.25 Z"
            fill="#ffffff"
          />
        </g>
      );
    case "poupar":
      return (
        <g>
          <circle r={1.3} fill="#ff8a5c" stroke="var(--color-placar)" strokeWidth={0.25} />
          <text y={0.55} textAnchor="middle" fontSize={1.6} fontWeight={900} fill="#1b1b1b">
            !
          </text>
        </g>
      );
  }
}

/** Uma ou duas setas verdes (humor bom) ou vermelhas (ruim) ao lado da bolinha. */
/** As especialidades do jogador (as da carreira, ou as dos sub-atributos no amistoso). */
const ESPECIALIDADES_DO_ATLETA = new WeakMap<JogadorPartida, Especialidades>();
function especialidadesDoAtleta(j: JogadorPartida): Especialidades {
  if (j.especialidades) return j.especialidades;
  const guardadas = ESPECIALIDADES_DO_ATLETA.get(j);
  if (guardadas) return guardadas;
  const detalhes =
    j.detalhes ?? detalhesDosAtributos(j.id, j.posicao, j.atributos, undefined, undefined, {});
  const esp = especialidadesDosDetalhes(j.posicao, detalhes);
  ESPECIALIDADES_DO_ATLETA.set(j, esp);
  return esp;
}

/** Estrela da melhor especialidade no cartão do campo, da cor do nível; a dica lista todas. */
function MarcaDeEspecialidade({ j, x, y }: { j: JogadorPartida; x: number; y: number }) {
  const todas = (
    Object.entries(especialidadesDoAtleta(j)) as [Especialidade, NivelEspecialidade][]
  ).sort((a, b) => b[1] - a[1]);
  const melhor = todas[0];
  if (!melhor) return null;
  return (
    <g transform={`translate(${x} ${y})`} pointerEvents="visiblePainted">
      <title>
        {todas.map(([e, n]) => `${DADOS_ESPECIALIDADE[e].nome} (${NOME_DO_NIVEL[n]})`).join(", ")}
      </title>
      <path
        d="M0 -1.3 L0.38 -0.42 L1.24 -0.4 L0.56 0.16 L0.8 1.05 L0 0.52 L-0.8 1.05 L-0.56 0.16 L-1.24 -0.4 L-0.38 -0.42 Z"
        fill={COR_DO_NIVEL[melhor[1]]}
        stroke="var(--color-placar)"
        strokeWidth={0.25}
      />
      {todas.length > 1 && (
        <text x={1.1} y={1.4} fontSize={1.3} fontWeight={800} fill="var(--color-cal)">
          {todas.length}
        </text>
      )}
    </g>
  );
}

function SetasDeHumor({ humor, x, y }: { humor: JogadorPartida["humor"]; x: number; y: number }) {
  if (!humor || humor === "normal") return null;
  const sobe = humor === "otimo" || humor === "bom";
  const duas = humor === "otimo" || humor === "pessimo";
  const cor = sobe ? "#4ade80" : "#ff6b5c";
  const seta = (dy: number) =>
    sobe
      ? `M-0.7 ${dy + 0.35} L0 ${dy - 0.35} L0.7 ${dy + 0.35} Z`
      : `M-0.7 ${dy - 0.35} L0 ${dy + 0.35} L0.7 ${dy - 0.35} Z`;
  return (
    <g transform={`translate(${x} ${y}) scale(1.45)`}>
      <title>{HUMOR[humor].nome}</title>
      {duas ? (
        <>
          <path d={seta(-0.5)} fill={cor} />
          <path d={seta(0.5)} fill={cor} />
        </>
      ) : (
        <path d={seta(0)} fill={cor} />
      )}
    </g>
  );
}

/** Barra de condição física embaixo da bolinha: verde, amarela abaixo de 80 e vermelha abaixo de 60. */
function BarraDeCondicao({
  valor,
  y,
  meia,
}: {
  valor: number | undefined;
  y: number;
  meia: number;
}) {
  const v = Math.max(0, Math.min(100, valor ?? 100));
  const cor = v >= 80 ? "#4ade80" : v >= 60 ? "#f4c430" : "#ff6b5c";
  return (
    <g>
      <title>{t("Condição {v}%", { v: Math.round(v) })}</title>
      <rect x={-meia} y={y} width={meia * 2} height={0.75} rx={0.3} fill="#0b1520" />
      <rect x={-meia} y={y} width={(meia * 2 * v) / 100} height={0.75} rx={0.3} fill={cor} />
    </g>
  );
}

/**
 * Cartão flutuante do jogador, ao lado dele: força, condição, humor, aviso e, em campo, a posição e
 * a função (com a nota de cada uma ali).
 */
function CartaoDoJogador({
  ancora,
  altura,
  jogador: j,
  vaga,
  escolhido: pedido,
  aviso,
  historico,
  individuais,
  onIndividuais,
  onPapel,
  onFechar,
}: {
  ancora: { x: number; y: number };
  altura: number;
  jogador: JogadorPartida;
  vaga: Vaga | null;
  escolhido: PapelEmCampo | null;
  aviso: string | undefined;
  historico: ReactNode | undefined;
  individuais: InstrucoesIndividuais;
  onIndividuais?: ((ind: InstrucoesIndividuais) => void) | undefined;
  onPapel?: ((papel: PapelEmCampo | null) => void) | undefined;
  onFechar: () => void;
}) {
  const [aba, setAba] = useState<
    "resumo" | "atributos" | "especialidades" | "historico" | "instrucoes"
  >("resumo");
  // Sem os sub-atributos da carreira (amistoso), a frieza e as notas de bola parada saem do jogo.
  const base: Detalhes =
    j.detalhes ?? detalhesDosAtributos(j.id, j.posicao, j.atributos, undefined, undefined, {});
  const detalhes: Detalhes = {
    ...base,
    frieza: base.frieza ?? j.frieza ?? frieza(j.id),
    cobrancaDeFalta: base.cobrancaDeFalta ?? notaDeCobranca(j, "faltas"),
    batidaDePenalti: base.batidaDePenalti ?? notaDeCobranca(j, "penaltis"),
  };
  const posicao = vaga ? posicaoDaVaga(vaga) : null;
  // Escolha feita para o lugar antigo da vaga não vale mais depois de arrastar.
  const escolhido = pedido && posicao && papelValido(posicao, pedido) ? pedido : null;
  const atual = vaga ? papelENota(j, vaga, escolhido) : null;
  const automatico = vaga ? papelENota(j, vaga, null) : null;
  const opcoes = posicao ? papeisPossiveis(posicao) : [];
  const mesmo = (a: PapelEmCampo | null, b: PapelEmCampo) =>
    !!a && a.posicao === b.posicao && a.funcao === b.funcao;
  // Nota nas posições em que ele joga (as reais primeiro) e nas que chegam perto da força.
  const reais = new Set(posicoesNaturais(j));
  const porPosicao = POSICOES_CAMPO.map((p) => ({ p, nota: notaNoPapel(j, melhorPapel(j, p)) }))
    .filter((x) => reais.has(x.p) || x.nota >= j.forca - 6)
    .sort((a, b) => b.nota - a.nota)
    .slice(0, 8);
  // À direita do jogador na metade de trás e à esquerda na da frente; para cima se estiver embaixo.
  const esquerda = ((ancora.x + 6) / 117) * 100;
  const topo = ((ancora.y + 6) / altura) * 100;
  const lado =
    ancora.x < 55
      ? { left: `calc(${esquerda}% + 2.75rem)` }
      : { right: `calc(${100 - esquerda}% + 2.75rem)` };
  const vertical =
    topo > 55
      ? { bottom: `${Math.max(0, 100 - topo - 6)}%` }
      : { top: `${Math.max(0, topo - 6)}%` };
  return (
    <div
      role="dialog"
      aria-label={j.nome}
      className="absolute z-10 flex h-[min(92%,27rem)] min-h-[17rem] w-[24rem] max-w-[calc(100%-1rem)] flex-col gap-2 rounded-md border border-placar-borda bg-[#15212d] p-3 text-sm shadow-lg"
      style={{ ...lado, ...vertical }}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="flex shrink-0 items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-bold">
            <span className="truncate">{j.nome}</span>
            <span className="rounded-sm bg-white/10 px-1.5 text-xs tabular-nums" title={t("Força")}>
              {j.forca}
            </span>
            {atual && (
              <span
                className="text-xs tabular-nums"
                style={{ color: corDaNotaNaVaga(atual.nota, j.forca) }}
                title={t("Nota nesta vaga")}
              >
                {t("{nota} aqui", { nota: atual.nota })}
              </span>
            )}
          </p>
          {/* Fôlego e humor em desenho, como no campo. */}
          <p className="mt-1 flex items-center gap-1.5">
            <svg viewBox="-6 -1.6 30 3.2" className="h-4 w-32 shrink-0" aria-hidden>
              <SetasDeHumor humor={j.humor} x={-3.5} y={0} />
              <g transform="translate(12 0)">
                <BarraDeCondicao valor={j.condicao} y={-0.6} meia={10} />
              </g>
            </svg>
            <span className="text-xs font-bold tabular-nums" title={t("Fôlego")}>
              {Math.round(j.condicao ?? 100)}%
            </span>
          </p>
          {aviso && <p className="text-xs text-[#ffb38a]">{aviso}</p>}
        </div>
        <button
          type="button"
          className="rounded px-2 text-suave hover:bg-white/10"
          onClick={onFechar}
          aria-label={t("Fechar")}
        >
          ×
        </button>
      </div>
      {/* As cinco abas numa fileira só: em duas fileiras, comiam o espaço do conteúdo. */}
      <div
        className="flex shrink-0 gap-0.5 overflow-x-auto border-b border-white/10 pb-1"
        role="tablist"
      >
        {(
          [
            ["resumo", t("Resumo")],
            ["atributos", t("Atributos")],
            ["especialidades", t("Especialidades")],
            ["historico", t("Histórico")],
            ...(onIndividuais ? ([["instrucoes", t("Instruções")]] as const) : []),
          ] as const
        ).map(([id, rotulo]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={aba === id}
            onClick={() => setAba(id)}
            className={`shrink-0 whitespace-nowrap rounded-sm px-1 py-0.5 text-xs font-bold ${
              aba === id ? "bg-canarinho text-placar" : "text-suave hover:bg-white/10"
            }`}
          >
            {rotulo}
          </button>
        ))}
      </div>
      {/* O popup tem sempre o mesmo tamanho: o conteúdo da aba rola por dentro. */}
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">
        {aba === "resumo" && (
          <>
            <ul className="grid grid-cols-4 gap-1">
              {porPosicao.map(({ p, nota }) => (
                <li
                  key={p}
                  className={`flex flex-col items-center rounded py-1 ${reais.has(p) ? "bg-white/10 ring-1 ring-inset ring-canarinho/60" : "bg-white/5"}`}
                  title={NOME_POSICAO_CAMPO[p]}
                >
                  <span
                    className="font-placar text-xl font-bold leading-none"
                    style={{ color: corDaNotaNaVaga(nota, j.forca) }}
                  >
                    {nota}
                  </span>
                  <span className="text-[0.65rem] font-bold text-suave">{p}</span>
                </li>
              ))}
            </ul>
            {vaga && onPapel && (
              <fieldset className="flex flex-col gap-0.5">
                <legend className="mb-1 text-xs font-bold text-suave">
                  {t("Posição e função")}
                </legend>
                <OpcaoPapel
                  ativo={!escolhido}
                  titulo={t("Automática{automatico}", {
                    automatico: automatico ? `: ${nomeDoPapel(automatico.papel)}` : "",
                  })}
                  nota={automatico?.nota}
                  forca={j.forca}
                  onClick={() => onPapel(null)}
                />
                {opcoes.map((p) => (
                  <OpcaoPapel
                    key={`${p.posicao}-${p.funcao}`}
                    ativo={mesmo(escolhido, p)}
                    titulo={nomeDoPapel(p)}
                    descricao={DADOS_FUNCAO[p.funcao].descricao}
                    nota={notaNoPapel(j, p)}
                    forca={j.forca}
                    onClick={() => onPapel(p)}
                  />
                ))}
              </fieldset>
            )}
            {!vaga && (
              <p className="text-xs text-suave">
                {t("Arraste o jogador para cima de quem está em campo para fazer a troca.")}
              </p>
            )}
          </>
        )}
        {aba === "atributos" && (
          <PainelDeAtributos posicao={j.posicao} detalhes={detalhes} compacto />
        )}
        {aba === "especialidades" && (
          <PainelDeEspecialidades
            posicao={j.posicao}
            detalhes={detalhes}
            especialidades={j.especialidades ?? especialidadesDosDetalhes(j.posicao, detalhes)}
          />
        )}
        {aba === "instrucoes" && onIndividuais && (
          <InstrucoesDoJogador
            valor={individuais}
            funcao={atual?.papel.funcao}
            onMudar={onIndividuais}
          />
        )}
        {aba === "historico" &&
          (historico ?? (
            <p className="text-xs text-suave">{t("O histórico do jogador aparece na carreira.")}</p>
          ))}
      </div>
    </div>
  );
}

function OpcaoPapel({
  ativo,
  titulo,
  descricao,
  nota,
  forca,
  onClick,
}: {
  ativo: boolean;
  titulo: string;
  descricao?: string;
  nota: number | undefined;
  forca: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={ativo}
      onClick={onClick}
      title={descricao}
      className={`flex items-center gap-2 rounded-sm px-2 py-0.5 text-left ${ativo ? "bg-canarinho/20 ring-1 ring-inset ring-canarinho" : "hover:bg-white/5"}`}
    >
      <span
        className="w-6 shrink-0 text-right font-bold"
        style={{ color: nota !== undefined ? corDaNotaNaVaga(nota, forca) : undefined }}
      >
        {nota ?? ""}
      </span>
      <span className="min-w-0 truncate">{titulo}</span>
    </button>
  );
}

export const COR_DO_NIVEL: Record<NivelEspecialidade, string> = {
  1: "#cd8a4b",
  2: "#c9d1d9",
  3: "#f4c430",
};
export const NOME_DO_NIVEL: Record<NivelEspecialidade, string> = {
  1: t("Bronze"),
  2: t("Prata"),
  3: t("Ouro"),
};

/**
 * Especialidades do jogador com o nível, o que fazem e quanto falta para o próximo; embaixo, as
 * que estão perto de chegar.
 */
export function PainelDeEspecialidades({
  posicao,
  detalhes,
  especialidades,
}: {
  posicao: Posicao;
  detalhes: Detalhes;
  especialidades: Partial<Record<Especialidade, NivelEspecialidade>>;
}) {
  const tem = (Object.entries(especialidades) as [Especialidade, NivelEspecialidade][]).sort(
    (a, b) => b[1] - a[1],
  );
  const quase = especialidadesDaPosicao(posicao)
    .filter((e) => !especialidades[e])
    .map((e) => ({ e, f: faltaParaProximoNivel(e, posicao, detalhes, 0) }))
    .filter((x) => x.f && Math.max(x.f.nota, x.f.principal, x.f.destaque) <= 6)
    .sort(
      (a, b) =>
        Math.max(a.f!.nota, a.f!.principal, a.f!.destaque) -
        Math.max(b.f!.nota, b.f!.principal, b.f!.destaque),
    )
    .slice(0, 3);
  const falta = (f: NonNullable<ReturnType<typeof faltaParaProximoNivel>>) => {
    const partes = [
      f.nota ? t("{n} na nota", { n: f.nota }) : "",
      f.principal ? t("{n} no principal", { n: f.principal }) : "",
      f.destaque ? t("{n} de destaque", { n: f.destaque }) : "",
    ].filter(Boolean);
    return partes.length ? partes.join(", ") : t("já passou da régua");
  };
  return (
    <div className="flex flex-col gap-2">
      {tem.length === 0 && (
        <p className="text-xs text-suave">
          {t(
            "Nenhuma especialidade. Elas aparecem quando um ponto forte do jogador passa da régua.",
          )}
        </p>
      )}
      <ul className="flex flex-col gap-1.5">
        {tem.map(([e, nivel]) => {
          const f = faltaParaProximoNivel(e, posicao, detalhes, nivel);
          return (
            <li key={e} className="rounded bg-white/5 px-2 py-1">
              <p className="flex items-center justify-between gap-2">
                <span className="font-bold">{DADOS_ESPECIALIDADE[e].nome}</span>
                <span
                  className="rounded-sm px-1.5 text-xs font-black text-placar"
                  style={{ background: COR_DO_NIVEL[nivel] }}
                >
                  {NOME_DO_NIVEL[nivel]}
                </span>
              </p>
              <p className="text-xs text-suave">{DADOS_ESPECIALIDADE[e].efeito}</p>
              {f && (
                <p className="text-xs text-suave">
                  {t("Para {nivel}: falta {falta}.", {
                    nivel: NOME_DO_NIVEL[f.nivel].toLowerCase(),
                    falta: falta(f),
                  })}
                </p>
              )}
            </li>
          );
        })}
      </ul>
      {quase.length > 0 && (
        <div>
          <p className="mb-1 text-xs font-bold text-suave">{t("Perto de chegar")}</p>
          <ul className="flex flex-col gap-1 text-xs">
            {quase.map(({ e, f }) => (
              <li key={e} className="flex justify-between gap-2">
                <span>{DADOS_ESPECIALIDADE[e].nome}</span>
                <span className="text-suave">{falta(f!)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
