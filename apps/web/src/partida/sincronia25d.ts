/**
 * Sincronia dos gestos com a bola na 2.5D: cada animação de toque tem um quadro de contato (o pé
 * na bola, a mão na bola). A ação começa na hora certa para esse quadro cair exatamente quando a
 * bola sai (chute, passe) ou chega (domínio, defesa do goleiro). Antes, o gesto começava junto
 * com a bola: o chute saía e a perna vinha depois (chutando o ar), e o goleiro pulava com o lance
 * já acabado.
 */

/** Em que fração da animação acontece o toque na bola. */
export const CONTATO: Readonly<Record<string, number>> = {
  chute: 0.6,
  passe: 0.5,
  cabeceio: 0.55,
  cabeceioDisputa: 0.6,
  gChutao: 0.6,
  gArremesso: 0.5,
  dominio: 0.35,
  dividida: 0.45,
  carrinho: 0.5,
  gAgarra: 0.45,
  gAgarraAlto: 0.45,
  gEspalma: 0.45,
  gRasteira: 0.45,
  gSaida: 0.45,
  gMergulhoEsq: 0.6,
  gMergulhoDir: 0.6,
};

/** O gesto pode ficar até isso mais rápido para chegar a tempo (e até isso mais lento). */
const MAIS_RAPIDO = 0.55;
const MAIS_LENTO = 1.6;

/**
 * Quando a ação começa e quanto dura (ms) para o toque cair em `contatoEm`. Com tempo de sobra, o
 * gesto espera para começar; com pouco, acelera; sem tempo nenhum (a bola já saiu), começa já
 * adiantado, com o toque agora. Ações sem toque começam agora, na duração normal.
 */
export function agendar(
  anim: string,
  duracao: number,
  agora: number,
  contatoEm: number,
  podeEsperar = true,
): { inicio: number; duracao: number } {
  const f = CONTATO[anim];
  if (f === undefined) return { inicio: agora, duracao };
  const falta = contatoEm - agora;
  let d = duracao;
  if (!podeEsperar && falta > 0) d = Math.min(duracao * MAIS_LENTO, Math.max(duracao, falta / f));
  if (falta > 0 && falta < f * d) d = Math.max(duracao * MAIS_RAPIDO, falta / f);
  return { inicio: contatoEm - f * d, duracao: d };
}

/** Em que instante (ms) o quadro de toque da ação aparece. */
export function momentoDoContato(anim: string, inicio: number, duracao: number): number | null {
  const f = CONTATO[anim];
  return f === undefined ? null : inicio + f * duracao;
}
