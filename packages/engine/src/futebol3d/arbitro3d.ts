/**
 * O juiz da partida com corpo. Ele só vê e aplica a regra: a bola saiu, quem tocou, quem estava
 * impedido na hora do passe, se a perna acertou o adversário. Com o jogo parado, manda cada um para
 * o lugar que a regra permite, espera a distância ser respeitada e apita a cobrança.
 */
import { LATERAL, LINHA, RAIO, TRAVE, TRAVESSAO } from "./bola";
import { clipesDoTipo } from "./clipes";
import { outro, type Jogador3, type Jogo3D, type Lado, type TipoDoToque } from "./jogo3d";
import { dist, limita, rumoDe, type V2 } from "./vetor";

export type TipoDeParada =
  "saida" | "lateral" | "meta" | "escanteio" | "falta" | "indireto" | "penalti" | "bola-ao-chao";

export interface Parada {
  tipo: TipoDeParada;
  time: Lado;
  ponto: V2;
  cobrador: number;
  desde: number;
  /** A bola já está no lugar da cobrança. */
  reposta: boolean;
  /** Quando ele apitou (null: ainda espera a distância e a área armada). */
  apito: number | null;
  barreira: number[];
  /** Escanteio e falta para cruzar: quem sobe, em que lugar, e quem marca quem. */
  naArea: Map<number, V2>;
  marcam: Map<number, number>;
  /** Quem vem buscar a cobrança curta (-1: ninguém). */
  curto: number;
}

/** Cada tempo tem 5 minutos de jogo corrido (o relógio da tela anda 9 vezes mais rápido). */
export const SEGUNDOS_DO_TEMPO = 300;
const RAIO_LIVRE = 9.15;
/** Quanto ele espera, no máximo, até todos chegarem ao lugar (s). */
const PACIENCIA: Readonly<Record<TipoDeParada, number>> = {
  saida: 20,
  lateral: 6,
  meta: 11,
  escanteio: 14,
  falta: 11,
  indireto: 9,
  penalti: 14,
  "bola-ao-chao": 6,
};

export class Arbitro {
  fase: "jogo" | "parada" | "gol" | "intervalo" | "fim" = "parada";
  parada: Parada | null = null;
  periodo: 1 | 2 = 1;
  inicioDoPeriodo = 0;
  acrescimo = 0;
  /** Quem cobrou e ainda não pode tocar de novo (outro precisa tocar antes). */
  cobrou = -1;
  autorDoGol = -1;
  /** O time que fez o último gol. */
  timeDoGol: Lado = 0;
  faseEm = 0;
  private semImpedimento = false;
  private semGolDireto = false;
  private impedidos = new Set<number>();
  private impedidosDe: Lado = 0;
  /** A falta que ele viu e ainda está deixando seguir. */
  private vantagem: {
    ate: number;
    ponto: V2;
    de: Jogador3;
    em: Jogador3;
    cartao: "amarelo" | "vermelho" | null;
  } | null = null;
  private cartoes: { j: Jogador3; tipo: "amarelo" | "vermelho" }[] = [];
  private quemComecou: Lado = 0;

  constructor(private readonly jogo: Jogo3D) {}

  get acabou(): boolean {
    return this.fase === "fim";
  }
  /** O relógio da tela: minuto de 0 a 90 (e os acréscimos). */
  get minuto(): number {
    const passou = Math.min(this.jogo.t - this.inicioDoPeriodo, SEGUNDOS_DO_TEMPO + this.acrescimo);
    return (this.periodo - 1) * 45 + (passou * 45) / SEGUNDOS_DO_TEMPO;
  }

  // ---------- os tempos

  comecar() {
    const g = this.jogo;
    this.quemComecou = g.rng.chance(0.5) ? 1 : 0;
    this.novoPeriodo(1);
  }

  private novoPeriodo(p: 1 | 2) {
    const g = this.jogo;
    this.periodo = p;
    this.inicioDoPeriodo = g.t;
    this.acrescimo = 0;
    if (p === 2) g.ataca = [-1, 1];
    const time = p === 1 ? this.quemComecou : outro(this.quemComecou);
    g.naMao = -1;
    this.parar("saida", time, { x: 0, y: 0 });
    // Todos entram já no lugar (é outra cena).
    for (const j of g.jogadores) {
      if (j.fora) continue;
      if (j.expulso) {
        j.fora = true;
        continue;
      }
      const l = this.lugar(j) ?? { x: 0, y: 0 };
      j.corpo.colocar(l.x, l.y, rumoDe(-l.x, -l.y * 0.3));
    }
    g.bola.p = { x: 0, y: 0, z: RAIO };
    g.bola.tocar({ x: 0, y: 0, z: 0 });
    this.parada!.reposta = true;
    g.cortes++;
  }

  // ---------- a cada passo

  andar() {
    const g = this.jogo;
    if (this.fase === "jogo") {
      this.verVantagem();
      if (g.naMao >= 0 && g.t - g.maosDesde > 8) {
        const j = g.jogadores[g.naMao]!;
        g.evento("oito-segundos", j.i);
        g.naMao = -1;
        this.parar("escanteio", outro(j.time), this.canto(j.time, j.corpo));
        return;
      }
      this.verTempo();
    } else if (this.fase === "parada") this.andarParada();
    else if (this.fase === "gol") {
      if (g.t - this.faseEm > 4.6) this.parar("saida", outro(this.timeDoGol), { x: 0, y: 0 });
    } else if (this.fase === "intervalo" && g.t - this.faseEm > 3) this.novoPeriodo(2);
  }

  private verTempo() {
    const g = this.jogo;
    const passou = g.t - this.inicioDoPeriodo;
    if (passou < SEGUNDOS_DO_TEMPO) return;
    if (!this.acrescimo) {
      // Gols, cartões e faltas do tempo.
      const eventos = g.eventos.filter((e) => e.t >= this.inicioDoPeriodo);
      const quantos = (tipo: string) => eventos.filter((e) => e.tipo === tipo).length;
      this.acrescimo = limita(
        5 + 2.6 * quantos("gol") + 1.6 * (quantos("amarelo") + quantos("vermelho")),
        6,
        34,
      );
      g.evento("acrescimo", -1, { valor: Math.round((this.acrescimo * 45) / SEGUNDOS_DO_TEMPO) });
    }
    const sobra = passou - SEGUNDOS_DO_TEMPO - this.acrescimo;
    if (sobra < 0 || this.vantagem) return;
    // Não corta um ataque no meio, mas também não espera para sempre.
    if (this.fase === "jogo" && Math.abs(g.bola.p.x) > 26 && sobra < 9) return;
    this.encerrar();
  }

  private encerrar() {
    const g = this.jogo;
    this.parada = null;
    this.vantagem = null;
    this.fase = this.periodo === 1 ? "intervalo" : "fim";
    this.faseEm = g.t;
    g.evento(this.periodo === 1 ? "intervalo" : "fim", -1);
    for (const j of g.jogadores) j.intencao = null;
  }

  // ---------- o jogo para

  parar(tipo: TipoDeParada, time: Lado, ponto: V2) {
    const g = this.jogo;
    this.aplicarCartoes();
    this.vantagem = null;
    this.fase = "parada";
    this.faseEm = g.t;
    this.cobrou = -1;
    this.impedidos.clear();
    g.destinatario = -1;
    for (const j of g.jogadores) {
      j.intencao = null;
      j.infiltra = 0;
    }
    // O goleiro que estava com a bola nas mãos a larga.
    if (g.naMao >= 0) {
      g.naMao = -1;
      g.bola.tocar({ x: 0, y: 0, z: 0 });
    }
    const p: Parada = {
      tipo,
      time,
      ponto: { ...ponto },
      cobrador: -1,
      desde: g.t,
      reposta: false,
      apito: null,
      barreira: [],
      naArea: new Map(),
      curto: -1,
      marcam: new Map(),
    };
    this.parada = p;
    p.cobrador = this.quemCobra(p).i;
    this.armar(p);
  }

  private quemCobra(p: Parada): Jogador3 {
    const g = this.jogo;
    const time = g.doTime(p.time);
    const linha = time.filter((j) => !j.goleiro);
    const goleiro = time.find((j) => j.goleiro);
    if (!linha.length) return time[0]!;
    if (p.tipo === "meta" && goleiro) return goleiro;
    if (p.tipo === "bola-ao-chao" && goleiro && g.naAreaDe(p.time, p.ponto)) return goleiro;
    const { cobradores } = g.times[p.time].dados;
    const melhor = (lista: readonly string[] | undefined, nota: (j: Jogador3) => number) =>
      lista?.map((id) => linha.find((j) => j.id === id)).find((j) => !!j) ??
      linha.reduce((a, b) => (nota(b) > nota(a) ? b : a));
    // Longe demais, quem bate bem não vem: cada segundo de jogo vale nove no relógio.
    const perto = (j: Jogador3) => limita((dist(j.corpo, p.ponto) - 32) / 20, 0, 1);
    if (p.tipo === "penalti")
      return melhor(cobradores?.penaltis, (j) => j.notas.chute * 0.6 + j.notas.frieza * 0.4);
    if (p.tipo === "escanteio")
      return melhor(cobradores?.escanteios, (j) => j.notas.cruzamento - perto(j));
    if (p.tipo === "saida") {
      const na = linha.filter((j) => j.vaga.posicao === "A");
      return (na.length ? na : linha)[0]!;
    }
    const aoGol = dist(p.ponto, g.golDe(p.time));
    if (p.tipo === "falta" && aoGol < 33)
      return melhor(
        cobradores?.faltas,
        (j) => j.notas.longe * 0.7 + j.notas.cruzamento * 0.3 - perto(j),
      );
    return linha.reduce((a, b) => (dist(b.corpo, p.ponto) < dist(a.corpo, p.ponto) ? b : a));
  }

  /** Quem sobe para a área, quem marca quem e quem forma a barreira. */
  private armar(p: Parada) {
    const g = this.jogo;
    const P = g.q(p.time, p.ponto);
    const aoGol = Math.hypot(LINHA - P.x, P.y);
    const defesa = g.doTime(outro(p.time)).filter((j) => !j.goleiro);
    const ataque = g.times[p.time].plano.tatica.bolaParada;
    const contra = g.times[outro(p.time)].plano.tatica.bolaParada;
    const lateral = (p.tipo === "falta" || p.tipo === "indireto") && P.x > 18 && Math.abs(P.y) > 13;
    const cruza = p.tipo === "escanteio" || (lateral && ataque.faltaLateral === "cruzar");
    if ((p.tipo === "falta" || p.tipo === "indireto") && aoGol < 32) {
      const n = Math.abs(P.y) > 18 ? 2 : aoGol < 21 ? 5 : aoGol < 26 ? 4 : 3;
      const meio = this.centroDaBarreira(p);
      p.barreira = [...defesa]
        .sort((a, b) => dist(a.corpo, meio) - dist(b.corpo, meio))
        .slice(0, n)
        .map((j) => j.i);
    }
    const perto = P.y < 0 ? -1 : 1;
    /** Um companheiro vem buscar a bola curta, do lado de dentro do campo. */
    const buscar = (time: Jogador3[]) => {
      const j = [...time].sort((a, b) => dist(a.corpo, p.ponto) - dist(b.corpo, p.ponto))[0];
      if (!j) return;
      const d = Math.hypot(P.x, P.y - perto * 8) || 1;
      p.curto = j.i;
      p.naArea.set(
        j.i,
        g.q(p.time, { x: P.x - (P.x / d) * 7, y: P.y - ((P.y - perto * 8) / d) * 7 }),
      );
    };
    const daLinha = g.doTime(p.time).filter((j) => !j.goleiro && j.i !== p.cobrador);
    if (lateral && !cruza) buscar(daLinha);
    if (!cruza) return;
    const recuo = p.tipo === "escanteio" ? 0 : limita(LINHA - P.x - 8, 0, 9);
    // Quem sobe se espalha conforme a batida: a primeira ou a segunda trave ganha mais gente.
    const { batida } = ataque;
    const lugares: V2[] =
      batida === "primeiro-pau"
        ? [
            { x: 47.5, y: perto * 4.6 },
            { x: 45.5, y: perto * 2 },
            { x: 48, y: perto * 1 },
            { x: 45, y: -perto * 3.5 },
            { x: 41, y: perto * 6 },
            { x: 41.5, y: -perto * 1 },
          ]
        : batida === "segundo-pau"
          ? [
              { x: 46.5, y: -perto * 5.5 },
              { x: 44.5, y: -perto * 8 },
              { x: 47.5, y: -perto * 2.5 },
              { x: 47, y: perto * 3 },
              { x: 42, y: -perto * 4 },
              { x: 41, y: perto * 4 },
            ]
          : [
              { x: 47.5, y: perto * 3.2 },
              { x: 46.5, y: -perto * 3 },
              { x: 43, y: perto * 0.5 },
              { x: 44.5, y: -perto * 6.5 },
              { x: 41, y: perto * 5 },
              { x: 41, y: -perto * 4 },
            ];
    const alto = (j: Jogador3) =>
      j.notas.cabeca + j.notas.impulsao * 0.6 + (j.corpo.fisico.altura - 1.8) * 3;
    const chega = (j: Jogador3) =>
      alto(j) - limita((dist(j.corpo, g.golDe(p.time)) - 45) / 25, 0, 1.5);
    const sobem = daLinha.sort((a, b) => chega(b) - chega(a));
    const quantos = lateral ? Math.min(ataque.naArea, 4) : ataque.naArea;
    const cabeceiam = sobem.slice(0, quantos);
    cabeceiam.forEach((j, k) => {
      const l = lugares[k]!;
      p.naArea.set(j.i, g.q(p.time, { x: l.x - recuo, y: l.y }));
    });
    // Mais dois na entrada da área, para a sobra; os outros guardam o contra-ataque.
    let resto = sobem.slice(quantos).sort((a, b) => b.notas.longe - a.notas.longe);
    if (batida === "curta" && p.tipo === "escanteio") {
      buscar(resto);
      resto = resto.filter((j) => j.i !== p.curto);
    }
    resto.slice(0, 2).forEach((j, k) => {
      p.naArea.set(j.i, g.q(p.time, { x: 32 - recuo * 0.5, y: k ? -7 : 7 }));
    });
    resto.slice(2).forEach((j, k, l) => {
      p.naArea.set(j.i, g.q(p.time, { x: 2, y: (k - (l.length - 1) / 2) * 15 }));
    });
    // Defesa: quem o técnico mandou fica na frente; os outros marcam o homem, a zona ou os dois.
    const naFrente = defesa
      .filter((j) => !p.barreira.includes(j.i))
      .sort((a, b) => b.vaga.x - a.vaga.x || b.notas.velocidade - a.notas.velocidade)
      .slice(0, contra.naFrente);
    naFrente.forEach((j, k) => {
      p.naArea.set(j.i, g.q(p.time, { x: 4 - k * 5, y: (k ? 1 : -1) * perto * 6 }));
    });
    const livres = defesa
      .filter((j) => !p.barreira.includes(j.i) && !naFrente.includes(j))
      .sort((a, b) => alto(b) - alto(a));
    const homens = { individual: quantos, mista: Math.min(3, quantos), zona: 0 }[contra.marcacao];
    for (const j of cabeceiam.slice(0, homens)) {
      const l = p.naArea.get(j.i)!;
      let m: Jogador3 | null = null;
      for (const d of livres.slice(0, 7 - p.marcam.size))
        if (!m || dist(d.corpo, l) - alto(d) * 4 < dist(m.corpo, l) - alto(m) * 4) m = d;
      if (!m) break;
      p.marcam.set(m.i, j.i);
      livres.splice(livres.indexOf(m), 1);
    }
    // Alguém sai para não deixar a cobrança curta livre.
    if (p.curto >= 0 && livres.length > 4) {
      const m = livres.reduce((a, b) => (dist(b.corpo, p.ponto) < dist(a.corpo, p.ponto) ? b : a));
      p.marcam.set(m.i, p.curto);
      livres.splice(livres.indexOf(m), 1);
    }
    // A zona guarda a primeira trave, a pequena área, a segunda trave e a entrada da área.
    const zona: V2[] = [
      { x: 51.4, y: perto * 3.1 },
      { x: 48, y: 0 },
      { x: 47.8, y: perto * 5.5 },
      { x: 47.5, y: -perto * 5 },
      { x: 43, y: perto * 2 },
      { x: 43, y: -perto * 3 },
      { x: 37, y: 0 },
      { x: 34, y: perto * 9 },
    ];
    const ordem =
      contra.marcacao === "zona"
        ? [0, 1, 2, 3, 4, 5, 6, 7]
        : contra.marcacao === "mista"
          ? [0, 1, 2, 6, 7]
          : [0, 6, 7, 2, 1];
    livres.slice(0, ordem.length).forEach((j, k) => {
      const l = zona[ordem[k]!]!;
      p.naArea.set(j.i, g.q(p.time, { x: l.x - recuo * 0.7, y: l.y }));
    });
  }

  private centroDaBarreira(p: Parada): V2 {
    const gol = this.jogo.golDe(p.time);
    // Cobre o canto mais perto da bola; o outro é do goleiro.
    const alvo = { x: gol.x, y: Math.sign(p.ponto.y || 1) * 1.5 };
    const d = dist(p.ponto, alvo) || 1;
    return {
      x: p.ponto.x + ((alvo.x - p.ponto.x) / d) * (RAIO_LIVRE + 0.55),
      y: p.ponto.y + ((alvo.y - p.ponto.y) / d) * (RAIO_LIVRE + 0.55),
    };
  }

  /** De onde quem cobra parte para a bola. */
  private partida(p: Parada): V2 {
    const g = this.jogo;
    const s = g.ataca[p.time];
    const { x, y } = p.ponto;
    if (p.tipo === "lateral") return { x, y: Math.sign(y) * (LATERAL + 0.25) };
    if (p.tipo === "escanteio") return { x: x + s * 0.9, y: y + Math.sign(y) * 1.9 };
    const gol = g.golDe(p.time);
    const d = dist(gol, p.ponto) || 1;
    const direta = p.tipo === "falta" && d < 32;
    const recuo =
      { saida: 1, meta: 2.6, penalti: 3.4, falta: direta ? 3 : 1.6 }[p.tipo as "meta"] ?? 1.4;
    const abre = direta || p.tipo === "penalti" ? 0.9 : 0;
    const u = { x: (gol.x - x) / d, y: (gol.y - y) / d };
    return { x: x - u.x * recuo - u.y * abre, y: y - u.y * recuo + u.x * abre };
  }

  private raio(tipo: TipoDeParada): number {
    return tipo === "bola-ao-chao" ? 4 : tipo === "lateral" ? 2 : RAIO_LIVRE;
  }

  /** O ponto mais perto de `alvo` que a regra da cobrança permite. */
  respeitar(j: Jogador3, alvo: V2, folga = 1): V2 {
    const g = this.jogo;
    const p = this.parada;
    if (!p || j.i === p.cobrador) return alvo;
    let a = { ...alvo };
    // Ninguém espera dentro do gol nem atrás da linha.
    if (!j.goleiro) {
      a.x = limita(a.x, -LINHA + 0.6, LINHA - 0.6);
      a.y = limita(a.y, -LATERAL + 0.6, LATERAL - 0.6);
    }
    if (p.tipo === "saida") {
      const q = g.q(j.time, a);
      if (q.x > -0.7) a = g.q(j.time, { x: -0.7, y: q.y });
    }
    if (p.tipo === "penalti" && !j.goleiro) {
      // Fora da área e da meia-lua, atrás da linha da bola (os dois times).
      const q = g.q(p.time, a);
      if (q.x > LINHA - 16.5 - folga && Math.abs(q.y) < 20.16 + folga) q.x = LINHA - 16.5 - folga;
      const d = Math.hypot(q.x - (LINHA - 11), q.y);
      if (d < RAIO_LIVRE + folga)
        q.x = LINHA - 11 - Math.sqrt((RAIO_LIVRE + folga) ** 2 - q.y ** 2);
      return g.q(p.time, q);
    }
    if (j.time === p.time) {
      // No tiro livre com barreira, o companheiro também guarda 1 m dela (e sai da frente do chute).
      return a;
    }
    if (p.tipo === "meta" && g.naAreaDe(p.time, a, folga + 0.4)) {
      const q = g.q(p.time, a);
      const pelosLados = Math.abs(q.y) > 15 && q.x < -LINHA + 13;
      a = g.q(p.time, {
        x: pelosLados ? q.x : -LINHA + 17.6,
        y: pelosLados ? Math.sign(q.y) * 21.4 : q.y,
      });
    }
    const raio = this.raio(p.tipo);
    // O goleiro na linha, na falta de dentro da área, pode ficar mais perto do que a distância.
    if (j.goleiro && Math.abs(a.x) > LINHA - 1.2) return a;
    const d = dist(a, p.ponto);
    if (d >= raio) return a;
    const meu = g.golDe(outro(j.time));
    const n = dist(meu, p.ponto) || 1;
    const u =
      d > 0.6
        ? { x: (a.x - p.ponto.x) / d, y: (a.y - p.ponto.y) / d }
        : { x: (meu.x - p.ponto.x) / n, y: (meu.y - p.ponto.y) / n };
    return {
      x: limita(p.ponto.x + u.x * (raio + folga), -LINHA + 0.4, LINHA - 0.4),
      y: limita(p.ponto.y + u.y * (raio + folga), -LATERAL + 0.4, LATERAL - 0.4),
    };
  }

  /** Está em lugar proibido para esta cobrança? */
  irregular(j: Jogador3, daquiA = 0): boolean {
    const g = this.jogo;
    const p = this.parada;
    if (!p || j.i === p.cobrador || j.expulso || j.fora) return false;
    // `daquiA`: conta para onde ele ainda está indo (parar leva um passo).
    const c = { x: j.corpo.x + j.corpo.vx * daquiA, y: j.corpo.y + j.corpo.vy * daquiA };
    if (!j.goleiro && Math.abs(c.x) > LINHA && Math.abs(c.y) < 5) return true;
    if (p.tipo === "saida") return g.q(j.time, c).x > 0 || this.perto(j, p, c);
    if (p.tipo === "penalti") {
      if (j.goleiro) return j.time !== p.time && Math.abs(c.x) < LINHA - 0.7;
      const q = g.q(p.time, c);
      const naArea = q.x > LINHA - 16.5 && Math.abs(q.y) < 20.16;
      return naArea || dist(c, p.ponto) < RAIO_LIVRE - 0.1;
    }
    if (j.time === p.time) return false;
    if (p.tipo === "meta" && g.naAreaDe(p.time, c)) return true;
    return this.perto(j, p, c);
  }
  private perto(j: Jogador3, p: Parada, onde: V2): boolean {
    if (j.time === p.time) return false;
    if (j.goleiro && Math.abs(j.corpo.x) > LINHA - 1.2) return false;
    return dist(onde, p.ponto) < this.raio(p.tipo) - 0.05;
  }

  /** Onde cada um espera a cobrança. */
  lugar(j: Jogador3): V2 | null {
    const g = this.jogo;
    const p = this.parada;
    if (!p) return null;
    if (j.i === p.cobrador) return this.partida(p);
    const ataca = j.time === p.time;
    if (p.tipo === "saida") {
      const v = j.vaga;
      const q = { x: Math.min(v.x * 0.5, 51.4) - 52.5, y: (v.y - 34) * 0.92 };
      // Um companheiro fica perto para receber o primeiro toque.
      if (ataca && v.posicao === "A") q.x = Math.max(q.x, -4.5);
      return this.respeitar(j, g.q(j.time, q));
    }
    if (j.goleiro) {
      if (!ataca && p.tipo === "penalti")
        return { x: g.golDe(p.time).x * (1 - 0.25 / LINHA), y: 0 };
      if (!ataca)
        return this.respeitar(j, g.cabeca.lugarDoGoleiro(j, p.ponto, p.barreira.length > 0));
      return g.cabeca.lugarTatico(j, "ataque", p.ponto);
    }
    const k = p.barreira.indexOf(j.i);
    if (k >= 0) {
      const meio = this.centroDaBarreira(p);
      const dx = meio.x - p.ponto.x;
      const dy = meio.y - p.ponto.y;
      const n = Math.hypot(dx, dy) || 1;
      const lado = (k - (p.barreira.length - 1) / 2) * 0.55;
      return { x: meio.x - (dy / n) * lado, y: meio.y + (dx / n) * lado };
    }
    const marcado = p.marcam.get(j.i);
    if (marcado !== undefined) {
      const m = g.jogadores[marcado]!.corpo;
      const gol = g.golDe(p.time);
      const d = dist(m, gol) || 1;
      return this.respeitar(j, {
        x: m.x + ((gol.x - m.x) / d) * 0.75,
        y: m.y + ((gol.y - m.y) / d) * 0.75,
      });
    }
    const l = p.naArea.get(j.i);
    if (l) return this.respeitar(j, l);
    let base = g.cabeca.lugarTatico(j, ataca ? "ataque" : "defesa", p.ponto);
    if (p.tipo === "lateral") {
      // Os mais perto se aproximam para receber (e quem marca vem junto).
      const d = dist(base, p.ponto);
      if (d < 24) {
        const quer = ataca ? limita(d * 0.62, 6, 14) : limita(d * 0.55, 4.5, 14);
        base = {
          x: p.ponto.x + ((base.x - p.ponto.x) / d) * quer,
          y: p.ponto.y + ((base.y - p.ponto.y) / d) * quer,
        };
      }
    }
    return this.respeitar(j, base);
  }

  private andarParada() {
    const g = this.jogo;
    const p = this.parada!;
    const passou = g.t - p.desde;
    const j = g.jogadores[p.cobrador]!;
    const c = j.corpo;
    if (!p.reposta && (passou > 1.1 || (p.tipo === "saida" && passou > 0.4))) {
      // Alguém põe outra bola no lugar da cobrança.
      p.reposta = true;
      if (dist(g.bola.p, p.ponto) > 0.4) g.reposicoes++;
      g.bola.p = { x: p.ponto.x, y: p.ponto.y, z: RAIO };
      g.bola.tocar({ x: 0, y: 0, z: 0 });
    }
    // (Um passo a mais ou a menos não atrasa a cobrança; quem se enrolou no lugar cobra de onde está.)
    const chegou = dist(c, this.partida(p)) < (passou > 5 ? 1.8 : 0.85) && c.livre;
    if (p.tipo === "lateral" && p.reposta && chegou && g.naMao < 0 && p.apito === null) {
      g.naMao = j.i;
      g.maosDesde = g.t;
    }
    if (p.apito === null) {
      // Terminou o tempo com o jogo parado: só o pênalti ainda é cobrado.
      if (
        p.tipo !== "penalti" &&
        this.acrescimo &&
        g.t - this.inicioDoPeriodo > SEGUNDOS_DO_TEMPO + this.acrescimo
      )
        return this.encerrar();
      const minimo = p.tipo === "lateral" ? 1.4 : p.tipo === "saida" ? 1.5 : 2;
      if (!p.reposta || !chegou || passou < minimo) return;
      if (passou < PACIENCIA[p.tipo]) {
        // Nem agora nem daqui a pouco: quem ainda vem andando não para no mesmo instante.
        if (g.jogadores.some((o) => [0, 0.25, 0.45, 0.7].some((t) => this.irregular(o, t)))) return;
        // No pênalti, o goleiro espera parado em cima da linha.
        const gol = p.tipo === "penalti" ? g.goleiroDe(outro(p.time)) : undefined;
        if (gol && (gol.corpo.velocidade > 0.6 || Math.abs(gol.corpo.x) < LINHA - 0.45)) return;
        const faltam = [...p.naArea.keys(), ...p.barreira].some((i) => {
          const o = g.jogadores[i]!;
          const l = this.lugar(o);
          const longe = !!l && dist(o.corpo, l) > (p.barreira.includes(i) ? 0.9 : 3);
          // Quem vem de muito longe para a área não segura a cobrança depois de um tempo.
          return longe && (passou < 7 || p.barreira.includes(i));
        });
        if (faltam) return;
      }
      p.apito = g.t;
      g.cabeca.decidirCobranca(j, p);
      return;
    }
    // Já apitou: ele vai na bola (e, se se enrolou no passo, se estica um pouco mais).
    const demora = g.t - p.apito;
    if (p.tipo === "lateral") {
      const i = j.intencao;
      if (i?.tipo !== "passe") g.cabeca.decidirCobranca(j, p);
      else if (c.tocaEm < 0 && c.livre) g.arremessar(j, i);
      return;
    }
    if (!c.livre) return;
    if (!j.intencao) g.cabeca.decidirCobranca(j, p);
    if (g.passo % 2 === 0) g.tentarTocar(j, limita((demora - 1.6) * 0.4, 0, 1));
    if (demora > 7) {
      // Não achou o pé de jeito nenhum: volta e bate de novo.
      p.apito = null;
      p.desde = g.t;
      j.intencao = null;
    }
  }

  // ---------- quem se mexe com o jogo parado

  mover(j: Jogador3) {
    const g = this.jogo;
    const c = j.corpo;
    if (j.expulso) {
      const y = Math.sign(c.y || 1) * (LATERAL + 3);
      if (Math.abs(c.y) > LATERAL + 2) {
        j.fora = true;
        return;
      }
      if (c.livre) c.irPara({ x: c.x * 0.96, y }, 0.35);
      return;
    }
    if (!c.livre) return;
    if (this.fase === "gol") return this.festejar(j);
    if (this.fase === "intervalo" || this.fase === "fim") {
      c.irPara({ x: c.x * 0.5, y: Math.min(LATERAL - 1, c.y + 6) }, 0.28);
      return;
    }
    const p = this.parada!;
    if (j.i === p.cobrador && p.apito !== null) {
      if (p.tipo === "lateral")
        c.parar(j.intencao?.tipo === "passe" ? j.intencao.ponto : undefined);
      else g.cabeca.irNaBola(j, g.bola.p);
      return;
    }
    // Refaz a conta do lugar umas dez vezes por segundo (cada um na sua hora).
    if ((g.passo + j.i) % 10 !== 0) return;
    const l = this.lugar(j);
    if (!l) return c.parar(g.bola.p);
    const d = dist(c, l);
    const irregular = this.irregular(j);
    // Apitou: quem já está no lugar espera a bola sair, sem ir chegando.
    if (d < 0.35 || (p.apito !== null && !irregular && (d < 4 || j.time !== p.time)))
      return c.parar(g.bola.p);
    // Longe, corre; perto, anda e se ajeita. Quem está em lugar proibido sai logo.
    const cobra = j.i === p.cobrador;
    const armado = p.naArea.has(j.i) || p.barreira.includes(j.i) || p.marcam.has(j.i);
    const rapidez = irregular
      ? 0.85
      : cobra
        ? d > 6
          ? 0.72
          : 0.36
        : (d > 14 ? 0.7 : d > 5 ? 0.5 : 0.24) + (armado ? 0.16 : 0);
    c.irPara(this.contornar(j, l), rapidez, d > 5 ? null : g.bola.p);
  }

  /** Quem está dentro do gol (ou atrás dele) sai por onde dá, sem atravessar a rede. */
  private contornar(j: Jogador3, l: V2): V2 {
    const c = j.corpo;
    const alem = Math.abs(c.x) - LINHA;
    if (alem < 0.1) return l;
    const s = Math.sign(c.x);
    if (Math.abs(c.y) < TRAVE - 0.2 && alem < 2.2) return { x: s * (LINHA - 1), y: c.y * 0.8 };
    if (Math.abs(c.y) < TRAVE + 0.9) return { x: c.x, y: Math.sign(c.y || 1) * (TRAVE + 1.6) };
    return { x: s * (LINHA - 1), y: c.y };
  }

  private festejar(j: Jogador3) {
    const g = this.jogo;
    const c = j.corpo;
    const passou = g.t - this.faseEm;
    const autor = g.jogadores[this.autorDoGol];
    if (Math.abs(c.x) > LINHA - 0.6 && !j.goleiro) {
      c.irPara(this.contornar(j, { x: Math.sign(c.x) * (LINHA - 4), y: c.y }), 0.7);
      return;
    }
    if (j.time !== this.timeDoGol) {
      if (passou > 0.5 + (j.i % 4) * 0.25 && c.velocidade < 1)
        c.agir(clipesDoTipo("comemoracao").find((q) => /sad/.test(q.nome))!);
      else c.parar(g.bola.p);
      return;
    }
    const canto = { x: g.ataca[this.timeDoGol] * (LINHA - 7), y: Math.sign(c.y || 1) * 30 };
    if (j === autor) {
      if (passou > 0.35 && passou < 2.2 && c.velocidade > 4.5 && Math.abs(c.x) < LINHA - 3) {
        c.agir(
          clipesDoTipo("comemoracao").find((q) => /extreme/.test(q.nome))!,
          rumoDe(c.vx, c.vy),
        );
        return;
      }
      c.irPara(canto, 0.95);
      return;
    }
    if (j.goleiro) {
      if (passou > 0.4)
        c.agir(clipesDoTipo("comemoracao").find((q) => /happy_normal/.test(q.nome))!);
      return;
    }
    const a = autor && autor.time === j.time ? autor.corpo : g.bola.p;
    if (dist(c, a) < 3 || passou > 3)
      c.agir(clipesDoTipo("comemoracao").find((q) => /happy_normal/.test(q.nome))!);
    else c.irPara({ x: limita(a.x, -LINHA + 2, LINHA - 2), y: a.y }, dist(c, a) > 30 ? 0.6 : 0.9);
  }

  // ---------- o que ele vê com a bola rolando

  /** Pode tocar na bola agora? (O impedido e quem cobrou não podem: ele apita.) */
  podeTocar(j: Jogador3, tipo: TipoDoToque): boolean {
    const g = this.jogo;
    if (this.fase === "parada") return this.parada!.cobrador === j.i && this.parada!.apito !== null;
    if (this.fase !== "jogo") return false;
    if (this.cobrou === j.i && g.ultimo === j.i && tipo !== "bloqueio") {
      g.evento("dois-toques", j.i);
      this.parar("indireto", outro(j.time), this.noCampo(g.bola.p));
      return false;
    }
    if (j.time === this.impedidosDe && this.impedidos.has(j.i)) {
      g.evento("impedimento", j.i);
      this.parar("indireto", outro(j.time), this.noCampo(j.corpo));
      return false;
    }
    return true;
  }

  bolaEmJogo(j: Jogador3): boolean {
    return (
      this.fase === "jogo" ||
      (this.fase === "parada" && this.parada!.cobrador === j.i && this.parada!.apito !== null)
    );
  }

  private readonly noCampo = (p: V2): V2 => ({
    x: limita(p.x, -LINHA + 0.6, LINHA - 0.6),
    y: limita(p.y, -LATERAL + 0.6, LATERAL - 0.6),
  });

  /** Depois de cada toque: a cobrança vale, quem está impedido agora, e se o gol direto conta. */
  aoTocar(j: Jogador3, tipo: TipoDoToque) {
    const g = this.jogo;
    if (this.fase === "parada") {
      const p = this.parada!;
      this.fase = "jogo";
      this.faseEm = g.t;
      this.parada = null;
      this.cobrou = j.i;
      this.semImpedimento = p.tipo === "lateral" || p.tipo === "meta" || p.tipo === "escanteio";
      this.semGolDireto =
        p.tipo === "lateral" || p.tipo === "indireto" || p.tipo === "bola-ao-chao";
      g.posse = j.time;
      g.evento("cobranca", j.i);
    } else if (this.cobrou !== j.i) {
      this.cobrou = -1;
      this.semGolDireto = false;
    }
    // Defesa e bola que bate no corpo não tiram ninguém do impedimento; a jogada do adversário, sim.
    if (j.time !== this.impedidosDe && (tipo === "bloqueio" || tipo === "defesa")) return;
    this.impedidos.clear();
    this.impedidosDe = j.time;
    if (this.semImpedimento) {
      this.semImpedimento = false;
      return;
    }
    const linha = this.linhaDeImpedimento(j.time);
    for (const m of g.doTime(j.time))
      if (m !== j && g.q(j.time, m.corpo).x > linha + 0.15) this.impedidos.add(m.i);
  }

  /** O x (no quadro de quem ataca) a partir do qual se está impedido. */
  linhaDeImpedimento(time: Lado): number {
    const g = this.jogo;
    const xs = g
      .doTime(outro(time))
      .map((o) => g.q(time, o.corpo).x)
      .sort((a, b) => b - a);
    return Math.max(0, xs[1] ?? 0, g.q(time, g.bola.p).x);
  }
  estaImpedido(j: Jogador3): boolean {
    return j.time === this.impedidosDe && this.impedidos.has(j.i);
  }

  /** A bola passou inteira de alguma linha? */
  verLinhas() {
    const g = this.jogo;
    const { p } = g.bola;
    const foraX = Math.abs(p.x) > LINHA + RAIO;
    if (!foraX && Math.abs(p.y) <= LATERAL + RAIO) return;
    const quem = g.jogadores[g.ultimo];
    const time: Lado = quem?.time ?? 0;
    if (!foraX) {
      const deles = outro(time);
      g.evento("lateral", -1, { valor: deles });
      this.parar("lateral", deles, {
        x: limita(p.x, -LINHA + 0.5, LINHA - 0.5),
        y: Math.sign(p.y) * (LATERAL - RAIO),
      });
      return;
    }
    // De quem é esse gol?
    const defende: Lado = Math.sign(p.x) === g.ataca[0] ? 1 : 0;
    if (Math.abs(p.y) < TRAVE && p.z < TRAVESSAO) {
      if (!this.semGolDireto) return this.gol(outro(defende), quem);
      // Direto do lateral ou do tiro indireto não vale: meta (ou escanteio, se foi contra).
    }
    if (time === defende) {
      g.evento("escanteio", -1, { valor: outro(defende) });
      this.parar("escanteio", outro(defende), this.canto(defende, p));
    } else {
      g.evento("tiro-de-meta", -1, { valor: defende });
      const s = g.ataca[defende];
      this.parar("meta", defende, { x: -s * (LINHA - 5.3), y: Math.sign(p.y || 1) * 5 });
    }
  }

  /** A bandeirinha do lado do ponto, na linha de fundo de quem defende. */
  private canto(defende: Lado, p: V2): V2 {
    const x = -this.jogo.ataca[defende] * (LINHA - 0.45);
    return { x, y: Math.sign(p.y || 1) * (LATERAL - 0.45) };
  }

  private gol(time: Lado, quem: Jogador3 | undefined) {
    const g = this.jogo;
    let autor = quem;
    if (!quem || quem.time !== time) {
      // Desviou no goleiro ou na zaga: o gol é de quem chutou.
      for (let k = g.eventos.length - 1; k >= 0 && g.t - g.eventos[k]!.t < 3; k--) {
        const e = g.eventos[k]!;
        const j = g.jogadores[e.jogador];
        if (j?.time === time && (e.tipo === "chute" || e.tipo === "cabeceio")) {
          autor = j;
          break;
        }
      }
    }
    g.placar[time]++;
    this.vantagem = null;
    this.timeDoGol = time;
    this.autorDoGol = autor?.i ?? -1;
    g.evento(autor && autor.time !== time ? "gol-contra" : "gol", this.autorDoGol, { valor: time });
    this.fase = "gol";
    this.faseEm = g.t;
    for (const j of g.jogadores) j.intencao = null;
  }

  // ---------- faltas

  /** A perna acertou o adversário (ou foi um tranco por trás). Ele espera a vantagem ou apita. */
  falta(de: Jogador3, em: Jogador3, jeito: { carrinho: boolean; porTras: boolean }) {
    const g = this.jogo;
    if (this.fase !== "jogo" || this.vantagem) return;
    const r = g.rng;
    const ponto = this.noCampo(em.corpo);
    g.evento("falta", de.i, { outro: em.i, x: ponto.x, y: ponto.y });
    const Q = g.q(em.time, em.corpo);
    const atras = g
      .doTime(de.time)
      .filter((o) => o !== de && !o.goleiro && g.q(em.time, o.corpo).x > Q.x + 0.5).length;
    const comABola = g.ultimo === em.i && dist(em.corpo, g.bola.p) < 2.5;
    const chanceClara = comABola && Q.x > 22 && Math.abs(Q.y) < 16 && atras === 0;
    const gravidade =
      0.06 +
      (jeito.carrinho ? 0.16 : 0) +
      (jeito.porTras ? 0.12 : 0) +
      0.1 * de.notas.agressividade +
      0.05 * limita(de.corpo.velocidade / 7, 0, 1) +
      // Quem entra duro porque o técnico mandou machuca mais; quem entra com cuidado, menos.
      0.05 * (g.times[de.time].inst.bote + (de.ind.bote ?? 0)) +
      (Q.x > 10 && comABola ? 0.07 : 0);
    let cartao: "amarelo" | "vermelho" | null = null;
    if (chanceClara)
      cartao = !jeito.porTras && this.jogo.naAreaDe(de.time, ponto) ? "amarelo" : "vermelho";
    else if (jeito.carrinho && jeito.porTras && r.chance(0.03 + 0.05 * de.notas.agressividade))
      cartao = "vermelho";
    else if (r.chance(gravidade)) cartao = "amarelo";
    this.vantagem = { ate: g.t + 0.9, ponto, de, em, cartao };
  }

  private verVantagem() {
    const v = this.vantagem;
    const g = this.jogo;
    if (!v || g.t < v.ate) return;
    this.vantagem = null;
    const dono = g.jogadores[g.ultimo];
    const segue =
      !!dono &&
      dono.time === v.em.time &&
      !dono.corpo.deitado &&
      dist(dono.corpo, g.bola.p) < 3.6 &&
      g.pressao(g.bola.p, dono.time) < 0.75 &&
      g.q(v.em.time, g.bola.p).x > -5 &&
      !g.naAreaDe(v.de.time, v.ponto);
    if (v.cartao) this.cartoes.push({ j: v.de, tipo: v.cartao });
    if (segue) {
      g.evento("vantagem", v.em.i);
      return;
    }
    if (g.naAreaDe(v.de.time, v.ponto)) {
      g.evento("penalti", v.em.i, { outro: v.de.i });
      const s = g.ataca[v.em.time];
      this.parar("penalti", v.em.time, { x: s * (LINHA - 11), y: 0 });
    } else this.parar("falta", v.em.time, v.ponto);
  }

  private aplicarCartoes() {
    const g = this.jogo;
    for (const { j, tipo } of this.cartoes.splice(0)) {
      if (j.expulso) continue;
      if (tipo === "amarelo") {
        j.amarelos++;
        g.evento("amarelo", j.i);
      }
      if (tipo === "vermelho" || j.amarelos > 1) {
        j.expulso = true;
        g.evento("vermelho", j.i);
        if (!j.goleiro) continue;
        // Sem goleiro, alguém da linha vai para o gol (as trocas entram numa etapa seguinte).
        const novo = g.doTime(j.time).reduce((a, b) => (b.notas.chute < a.notas.chute ? b : a));
        novo.goleiro = true;
        novo.vaga = j.vaga;
        novo.comp = j.comp;
      }
    }
  }
}
