/**
 * Cópia profunda que mantém as classes (o protótipo de cada objeto), os Map e Set e as referências
 * cruzadas (um jogador marcando outro). Serve para prever a partida: a cópia avança sozinha e mostra
 * o que vai acontecer, sem mexer na original.
 */
export function clonarProfundo<T>(
  original: T,
  /** Chaves cujos arrays são copiados por cima (os itens ficam os mesmos, por serem imutáveis). */
  rasos: ReadonlySet<string> = new Set(),
): T {
  const vistos = new Map<unknown, unknown>();
  const copiar = (v: unknown, chave?: string): unknown => {
    if (v === null || typeof v !== "object") return v;
    const visto = vistos.get(v);
    if (visto !== undefined) return visto;
    if (Array.isArray(v)) {
      const novo: unknown[] = [];
      vistos.set(v, novo);
      if (chave !== undefined && rasos.has(chave)) novo.push(...v);
      else for (const item of v) novo.push(copiar(item));
      return novo;
    }
    if (v instanceof Map) {
      const novo = new Map();
      vistos.set(v, novo);
      for (const [k, x] of v) novo.set(copiar(k), copiar(x));
      return novo;
    }
    if (v instanceof Set) {
      const novo = new Set();
      vistos.set(v, novo);
      for (const x of v) novo.add(copiar(x));
      return novo;
    }
    const novo = Object.create(Object.getPrototypeOf(v) as object) as Record<string, unknown>;
    vistos.set(v, novo);
    for (const k of Object.keys(v)) novo[k] = copiar((v as Record<string, unknown>)[k], k);
    return novo;
  };
  return copiar(original) as T;
}
