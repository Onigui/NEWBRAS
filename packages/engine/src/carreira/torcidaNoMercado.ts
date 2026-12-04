/**
 * A torcida reage ao mercado (17j, terceira parte; pedido das comunidades nas fases 14 e 15):
 *
 * - **Saída de ídolo:** quem sai do clube sendo craque (86+) ou um dos 3 melhores do elenco
 *   derruba o apoio: −5 (craque, −8). Cria da casa (subiu da base com o técnico) pesa 50% a mais;
 *   ir para um rival tira mais 4. Venda muito acima do valor de mercado (1,8× ou mais) acalma pela
 *   metade. Sair de graça (fim de contrato, pré-contrato, dispensa) não tem esse desconto.
 * - **Contratação de impacto:** quem chega custando o dobro da média do elenco (e ao menos
 *   5 milhões) anima: +3 (craque, +5); tirar do rival soma mais 2.
 */
import { ehCraque } from "@newbras/data";
import { marcar } from "@newbras/textos";
import type { Carreira, Mundo, Noticia } from "./carreira";
import { mexerNaTorcida } from "./vestiario";
import { valorDeMercado } from "../mercado/valor";

const SAIDAS = new Set(["venda", "leilao", "troca", "pre-contrato", "fim-de-contrato", "dispensa"]);
const CHEGADAS = new Set(["compra", "leilao", "troca", "opcao-de-compra"]);
const DE_GRACA = new Set(["pre-contrato", "fim-de-contrato", "dispensa"]);
const IMPACTO_MINIMO = 5_000_000;

export function torcidaNoMercado(
  c: Carreira,
  mundo: Mundo,
  data: string,
): { carreira: Carreira; noticias: Noticia[] } {
  const hoje = (c.transferencias ?? []).filter(
    (t) => t.data === data && (t.de === c.clube || t.para === c.clube),
  );
  if (!hoje.length) return { carreira: c, noticias: [] };
  const nosso = mundo.clube(c.clube);
  const rivais = new Set(nosso?.rivais ?? []);
  const elenco = mundo.elenco(c.clube);
  const noticias: Noticia[] = [];
  let r = c;
  for (const t of hoje) {
    const j = mundo.jogador(t.jogador);
    if (!j) continue;
    if (t.de === c.clube && SAIDAS.has(t.tipo)) {
      const melhores = elenco.filter((x) => x.id !== j.id && x.forca > j.forca).length;
      const craque = ehCraque(j);
      if (!craque && melhores >= 3) continue;
      const cria = (c.promovidos ?? []).some((b) => b.j.id === j.id);
      const rival = !!t.para && rivais.has(t.para);
      const valor = valorDeMercado(j, data);
      const caro = !DE_GRACA.has(t.tipo) && valor > 0 && t.valor >= valor * 1.8;
      const delta = ((craque ? -8 : -5) * (cria ? 1.5 : 1) - (rival ? 4 : 0)) * (caro ? 0.5 : 1);
      r = mexerNaTorcida(r, delta);
      const destino = t.para ? (mundo.clube(t.para)?.nomeCurto ?? "") : "";
      noticias.push({
        data,
        tipo: "carreira",
        ...(rival
          ? marcar("Revolta na torcida: o ídolo {jogador} foi parar no rival {clube}.", {
              jogador: j.nome,
              clube: destino,
            })
          : caro
            ? marcar(
                "A torcida lamenta a saída de {jogador}, mas o valor da venda acalma parte dela.",
                { jogador: j.nome },
              )
            : cria
              ? marcar("Protesto no CT: a torcida não aceita perder {jogador}, cria da casa.", {
                  jogador: j.nome,
                })
              : marcar("A torcida não perdoa a saída do ídolo {jogador}.", { jogador: j.nome })),
      });
    } else if (t.para === c.clube && CHEGADAS.has(t.tipo) && t.valor > 0) {
      const media = elenco.length
        ? elenco.reduce((s, x) => s + valorDeMercado(x, data), 0) / elenco.length
        : 0;
      const craque = ehCraque(j);
      if (!craque && (t.valor < IMPACTO_MINIMO || t.valor < 2 * media)) continue;
      const doRival = !!t.de && rivais.has(t.de);
      r = mexerNaTorcida(r, (craque ? 5 : 3) + (doRival ? 2 : 0));
      noticias.push({
        data,
        tipo: "carreira",
        ...(doRival
          ? marcar("Festa na torcida: {jogador} chega tirado do rival.", { jogador: j.nome })
          : marcar("A torcida faz festa com a chegada de {jogador}: contratação de impacto.", {
              jogador: j.nome,
            })),
      });
    }
  }
  return { carreira: r, noticias };
}
