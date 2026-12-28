/**
 * A linha de zaga: os de trás jogam como um só. Têm a mesma altura, a mesma distância entre si, sobem
 * quando a bola está apertada e descem juntos quando ela está livre ou alguém arranca nas costas. Um
 * só sai para dar combate, e os do lado fecham o buraco dele, um passo atrás.
 *
 * Quadro do time que defende: o próprio gol em x = -52,5.
 */
import { LINHA } from "./bola";
import { limita, mistura, type V2 } from "./vetor";

export interface DaLinha {
  i: number;
  p: V2;
  /** O lugar dele na formação sem a bola. */
  base: V2;
}

export interface Rival {
  i: number;
  p: V2;
  v: V2;
}

export interface CenaDaZaga {
  linha: readonly DaLinha[];
  rivais: readonly Rival[];
  bola: V2;
  /** O quanto quem tem a bola pode lançar agora (0: apertado ou de costas; 1: livre e de frente). */
  livre: number;
  /** O da linha que saiu na bola (-1: ninguém). */
  sai: number;
  /** A altura da linha até aqui, e há quanto tempo (s). */
  antes: number | null;
  dt: number;
}

export interface Zaga {
  altura: number;
  lugar: Map<number, V2>;
}

/** Onde cada um da linha deve estar agora. */
export function armarZaga(c: CenaDaZaga): Zaga {
  const { linha, rivais, bola, sai } = c;
  const n = linha.length;
  const ordem = [...linha].sort((a, b) => a.base.y - b.base.y);
  // A altura: a da tática. Sem ninguém apertando a bola, desce com quem arranca; apertada, segura a
  // linha e deixa o atacante impedido.
  const alturas = ordem.map((q) => q.base.x).sort((a, b) => a - b);
  let alvo = (alturas[Math.floor((n - 1) / 2)]! + alturas[Math.ceil((n - 1) / 2)]!) / 2;
  for (const r of rivais) {
    if (r.v.x > -3 || r.p.x > alvo + 7 || Math.abs(r.p.y) > 26) continue;
    alvo = mistura(alvo, Math.min(alvo, r.p.x + r.v.x * 0.5 - 0.8), c.livre);
  }
  // Não passa da bola, e perto do gol para na altura da marca do pênalti: atrás disso é do goleiro.
  const fundo = LINHA - Math.min(11, Math.max(5, bola.x + LINHA - 1));
  alvo = Math.max(Math.min(alvo, bola.x - 1.5), -fundo);
  const altura =
    c.antes === null || Math.abs(c.antes - alvo) > 14
      ? alvo
      : c.antes + limita(alvo - c.antes, -7 * c.dt, 4 * c.dt);
  // A distância entre eles: aberta no meio do campo, fechada na frente da área.
  const perto = limita((-altura - 18) / 18, 0, 1);
  const vao = mistura(n > 4 ? 9 : n < 4 ? 12.5 : 10.5, n > 4 ? 6.2 : n < 4 ? 9 : 7.6, perto);
  const meia = ((n - 1) / 2) * vao;
  const centro = limita(bola.y * mistura(0.42, 0.48, perto), -(31 - meia), 31 - meia);
  const fora = ordem.findIndex((q) => q.i === sai);
  const lugar = new Map<number, V2>();
  ordem.forEach((q, k) => {
    let y = centro + (k - (n - 1) / 2) * vao;
    let x = altura;
    // O vizinho de quem saiu fecha o buraco e dá a cobertura.
    if (fora >= 0 && Math.abs(k - fora) === 1) {
      y += Math.sign(fora - k) * vao * 0.38;
      x -= 1.4;
    }
    // Dentro da zona dele, encosta em quem estiver, pelo lado do gol, sem sair da linha.
    let rival: Rival | null = null;
    let menor = vao * 0.75;
    for (const r of rivais) {
      if (r.p.x > altura + 9 || r.p.x < altura - 8) continue;
      const d = Math.abs(r.p.y + r.v.y * 0.3 - y) + 0.25 * Math.abs(r.p.x - altura);
      if (d < menor) {
        menor = d;
        rival = r;
      }
    }
    if (rival) {
      const ry = rival.p.y + rival.v.y * 0.3;
      const cola = limita(1 - (rival.p.x - altura) / 12, 0.2, 1);
      y = mistura(y, ry - Math.sign(ry) * 0.8, 0.8 * cola);
    }
    lugar.set(q.i, { x: Math.max(x, -LINHA + 1.5), y });
  });
  return { altura, lugar };
}
