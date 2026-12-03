/**
 * Selo das especialidades (17d): as melhores do jogador em plaquinhas da cor do nível (bronze,
 * prata, ouro), com todas na dica. Usado no mercado, nos relatórios do olheiro e onde mais
 * couber numa linha de tabela.
 */
import {
  DADOS_ESPECIALIDADE,
  type Especialidade,
  type Especialidades,
  type NivelEspecialidade,
} from "@newbras/data";
import { t } from "@newbras/textos";
import { COR_DO_NIVEL, NOME_DO_NIVEL } from "./EditorFormacao";

/** As especialidades da maior para a menor (com `primeiro` na frente; no empate, a ordem da lista). */
export function especialidadesEmOrdem(
  esp: Especialidades,
  primeiro?: Especialidade,
): [Especialidade, NivelEspecialidade][] {
  return (Object.entries(esp) as [Especialidade, NivelEspecialidade][]).sort(
    (a, b) => Number(b[0] === primeiro) - Number(a[0] === primeiro) || b[1] - a[1],
  );
}

export function SeloDeEspecialidades({
  especialidades,
  maximo = 2,
  primeiro,
}: {
  especialidades: Especialidades;
  maximo?: number;
  /** A que vem na frente (a do filtro do mercado, por exemplo). */
  primeiro?: Especialidade | undefined;
}) {
  const todas = especialidadesEmOrdem(especialidades, primeiro);
  if (!todas.length) return <span className="text-xs text-suave">—</span>;
  const dica = todas
    .map(([e, n]) => `${DADOS_ESPECIALIDADE[e].nome} (${NOME_DO_NIVEL[n]})`)
    .join(", ");
  const sobra = todas.length - maximo;
  return (
    <span className="inline-flex flex-wrap items-center gap-1" title={dica}>
      {todas.slice(0, maximo).map(([e, n]) => (
        <span
          key={e}
          className="whitespace-nowrap rounded px-1 text-[11px] font-bold text-placar"
          style={{ background: COR_DO_NIVEL[n] }}
        >
          ★ {DADOS_ESPECIALIDADE[e].nome}
        </span>
      ))}
      {sobra > 0 && <span className="text-[11px] text-suave">{t("+{n}", { n: sobra })}</span>}
    </span>
  );
}
