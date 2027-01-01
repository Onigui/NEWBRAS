/**
 * A gravação de uma partida: com que times e semente começou, o que a pessoa mandou em cada passo e os
 * momentos que ela marcou como errados. `reviver` joga a mesma partida de novo, igual, para olhar por dentro
 * (o que cada um pensava) o lance marcado. As posições, cinco vezes por segundo, são a conferência: se um dia
 * o motor mudar e a partida revivida sair diferente, ainda dá para ver o que houve.
 */
import type { LadoCampo, OpcoesPartida } from "../partida/tipos";
import { Controle, type RegistroDoControle } from "./controle3d";
import type { Jogo3D } from "./jogo3d";
import { Partida3D } from "./oficial3d";

/** O que a pessoa faz na partida fora do controle, e que muda o jogo. */
const ACOES = [
  "mudarTatica",
  "mudarInstrucoes",
  "mudarIndividuais",
  "substituir",
  "desistirDaTroca",
  "trocarVagas",
  "mudarPapel",
  "gritar",
  "usarPlano",
  "recusarPlano",
  "decidirNaHora",
  "entregarParaCpu",
  "simularSozinha",
] as const;
type Acao = (typeof ACOES)[number];

export interface Marca {
  passo: number;
  /** Segundos de jogo e o minuto do relógio. */
  t: number;
  minuto: number;
}

export interface Gravacao {
  formato: 1;
  /** A versão do jogo que gravou. */
  versao: string;
  quando: string;
  opcoes: OpcoesPartida;
  controla: LadoCampo | null;
  comandos: RegistroDoControle[];
  acoes: [number, Acao, unknown[]][];
  marcas: Marca[];
  /** `passo|bola x,y,z (dm)|último,posse|x,y de cada um (dm)`. */
  amostras: string[];
  passos: number;
}

const copia = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

/** A cada quantos passos guarda as posições. */
const CADA = 20;

/** Uma foto do campo, curta. */
export function amostra(g: Jogo3D): string {
  const d = (x: number) => Math.round(x * 10);
  const b = g.bola.p;
  return [
    g.passo,
    `${d(b.x)},${d(b.y)},${d(b.z)}`,
    `${g.ultimo},${g.posse}`,
    g.jogadores.map((j) => (j.fora ? "-" : `${d(j.corpo.x)},${d(j.corpo.y)}`)).join(";"),
  ].join("|");
}

/** Grava a partida enquanto ela anda. */
export class GravadorDaPartida {
  readonly marcas: Marca[] = [];
  private readonly amostras: string[] = [];
  private readonly acoes: [number, Acao, unknown[]][] = [];

  constructor(
    private readonly partida: Partida3D,
    private readonly opcoes: OpcoesPartida,
    private readonly controla: LadoCampo | null,
  ) {
    const { jogo } = partida;
    jogo.aoPasso = () => {
      if (jogo.passo % CADA === 0) this.amostras.push(amostra(jogo));
    };
    const alvo = partida as unknown as Record<Acao, (...a: unknown[]) => unknown>;
    // Uma ação pode chamar outra por dentro: só a de fora é guardada.
    let dentro = false;
    for (const nome of ACOES) {
      const faz = alvo[nome].bind(partida);
      alvo[nome] = (...a: unknown[]) => {
        if (dentro) return faz(...a);
        this.acoes.push([jogo.passo, nome, copia(a)]);
        dentro = true;
        try {
          return faz(...a);
        } finally {
          dentro = false;
        }
      };
    }
  }

  /** "Este lance saiu errado": guarda a hora. */
  marcar(): Marca {
    const { jogo } = this.partida;
    const m = { passo: jogo.passo, t: +jogo.t.toFixed(2), minuto: Math.floor(jogo.arbitro.minuto) };
    this.marcas.push(m);
    return m;
  }

  gravacao(versao: string, quando: string): Gravacao {
    const { jogo } = this.partida;
    return {
      formato: 1,
      versao,
      quando,
      opcoes: this.opcoes,
      controla: this.controla,
      comandos: [...(jogo.controle?.registro ?? [])],
      acoes: [...this.acoes],
      marcas: [...this.marcas],
      amostras: [...this.amostras],
      passos: jogo.passo,
    };
  }
}

/**
 * A mesma partida, do começo. Cada `passo()` anda um passo e refaz o que a pessoa fez nele; devolve `false`
 * quando a gravação acaba. `desvio` diz em que passo ela deixou de ser igual à gravada (-1: ainda é).
 */
export function reviver(gravacao: Gravacao) {
  const partida = new Partida3D(gravacao.opcoes);
  const { jogo } = partida;
  if (gravacao.controla)
    jogo.controle = new Controle(jogo, gravacao.controla === "casa" ? 0 : 1, gravacao.comandos);
  const alvo = partida as unknown as Record<Acao, (...a: unknown[]) => unknown>;
  let acao = 0;
  let foto = 0;
  const r = {
    partida,
    jogo,
    desvio: -1,
    passo(): boolean {
      for (let a = gravacao.acoes[acao]; a && a[0] <= jogo.passo; a = gravacao.acoes[++acao])
        alvo[a[1]](...copia(a[2]));
      if (jogo.passo >= gravacao.passos || jogo.arbitro.acabou) return false;
      jogo.umPasso();
      if (jogo.passo % CADA === 0) {
        const certa = gravacao.amostras[foto++];
        if (r.desvio < 0 && certa !== undefined && certa !== amostra(jogo)) r.desvio = jogo.passo;
      }
      return true;
    },
  };
  return r;
}
