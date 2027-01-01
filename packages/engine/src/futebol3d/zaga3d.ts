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
  /** A bola está no pé de um rival (e não viajando): quem está atrás da linha agora está impedido. */
  dominada?: boolean;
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
    // Quem ficou para trás da linha com a bola lá na frente está impedido: ninguém volta por ele.
    if (c.dominada !== false && r.p.x < alvo - 2 && bola.x - r.p.x > 9) continue;
    if (r.v.x > -3 || r.p.x > alvo + 7 || Math.abs(r.p.y) > 26) continue;
    alvo = mistura(alvo, Math.min(alvo, r.p.x + r.v.x * 0.5 - 0.8), c.livre);
  }
  // Não passa da bola, e perto do gol para na altura da marca do pênalti: atrás disso é do goleiro.
  const fundo = LINHA - Math.min(11, Math.max(5, bola.x + LINHA - 1));
  // Do meio para a frente não há impedimento: subir mais só abre campo nas costas.
  // Com a bola livre na frente dela, a linha guarda distância: colada, qualquer passe a atravessa.
  const guarda = mistura(1.5, 10, c.livre) * limita((bola.x + 38) / 14, 0.15, 1);
  alvo = Math.max(Math.min(alvo, bola.x - Math.max(1.5, guarda), -1), -fundo);
  const altura =
    c.antes === null || Math.abs(c.antes - alvo) > 14
      ? alvo
      : // Com a bola já longe, a linha sai da área correndo, todos juntos.
        c.antes +
        limita(
          alvo - c.antes,
          -7 * c.dt,
          mistura(4, 6.2, limita((bola.x - c.antes - 16) / 12, 0, 1)) * c.dt,
        );
  // A distância entre eles: aberta no meio do campo, fechada na frente da área.
  const perto = limita((-altura - 18) / 18, 0, 1);
  const vao = mistura(n > 4 ? 9 : n < 4 ? 12.5 : 10.5, n > 4 ? 6.2 : n < 4 ? 9 : 7.6, perto);
  const meia = ((n - 1) / 2) * vao;
  const centro = limita(bola.y * mistura(0.42, 0.48, perto), -(31 - meia), 31 - meia);
  // Um atacante aberto do outro lado abre a linha: ela se estica um pouco, e a ponta de lá fica uns
  // passos por dentro dele em vez de se juntar aos outros no meio.
  const larga = mistura(13.5, 10.5, perto);
  const pontas = [centro - meia, centro + meia];
  for (const s of [-1, 1]) {
    const k = s < 0 ? 0 : 1;
    if ((pontas[k]! - bola.y) * s < 6) continue;
    let abre = 0;
    for (const r of rivais) {
      if (r.p.x > altura + 14 || r.p.x < altura - 8) continue;
      const ry = r.p.y + r.v.y * 0.3;
      abre = Math.max(abre, (ry - pontas[k]!) * s - 4.5);
    }
    pontas[k] = pontas[k]! + s * Math.min(abre, 9);
    // Esticada demais, a outra ponta vem junto.
    const sobra = pontas[1]! - pontas[0]! - (n - 1) * larga * 0.84;
    if (sobra > 0) pontas[1 - k] = pontas[1 - k]! + s * sobra;
  }
  const passo = n > 1 ? (pontas[1]! - pontas[0]!) / (n - 1) : 0;
  const fora = ordem.findIndex((q) => q.i === sai);
  const lugar = new Map<number, V2>();
  ordem.forEach((q, k) => {
    let y = pontas[0]! + k * passo;
    let x = altura;
    // O vizinho de quem saiu fecha o buraco e dá a cobertura.
    if (fora >= 0 && Math.abs(k - fora) === 1) {
      y += Math.sign(fora - k) * vao * 0.38;
      x -= 1.4;
    }
    // O mesmo, mais de leve, quando o vizinho subiu para encostar num homem à frente da linha.
    else {
      for (const v of [k - 1, k + 1]) {
        const viz = ordem[v];
        if (!viz || Math.abs(viz.p.y - y) > vao * 1.8) continue;
        const subiu = limita((viz.p.x - altura - 2.5) / 3.5, 0, 1);
        y += (v - k) * vao * 0.22 * subiu;
        x -= 0.8 * subiu;
      }
    }
    // Dentro da zona dele, encosta em quem estiver, pelo lado do gol, sem sair da linha.
    // Os das pontas olham também para fora: o ponta aberto do outro lado é deles.
    const ponta = k === 0 ? -1 : k === n - 1 ? 1 : 0;
    let rival: Rival | null = null;
    let menor = vao * 0.75;
    for (const r of rivais) {
      if (r.p.x > altura + (ponta ? 13 : 9) || r.p.x < altura - 8) continue;
      const ao = r.p.y + r.v.y * 0.3 - y;
      const d =
        Math.abs(ao) * (ponta && ao * ponta > 0 ? 0.45 : 1) + 0.25 * Math.abs(r.p.x - altura);
      if (d < menor) {
        menor = d;
        rival = r;
      }
    }
    if (rival) {
      const ry = rival.p.y + rival.v.y * 0.3;
      const cola = limita(1 - (rival.p.x - altura) / (ponta ? 24 : 12), 0.2, 1);
      // Longe da bola fica uns passos por dentro dele: entre ele e o gol, e perto de quem está ao lado.
      const dentro = 0.8 + limita((Math.abs(ry - bola.y) - 14) * 0.13, 0, 3.4);
      y = mistura(y, ry - Math.sign(ry) * dentro, (ponta ? 0.92 : 0.8) * cola);
    }
    lugar.set(q.i, { x: Math.max(x, -LINHA + 1.5), y });
  });
  // O da ponta não se afasta tanto que abra um corredor entre ele e o zagueiro.
  for (const [k, viz] of [
    [0, 1],
    [n - 1, n - 2],
  ] as const) {
    const a = lugar.get(ordem[k]!.i)!;
    const b = lugar.get(ordem[viz]!.i);
    if (b && k !== viz) a.y = b.y + limita(a.y - b.y, -larga, larga);
  }
  return { altura, lugar };
}
