import { describe, expect, it } from "vitest";
import { timeDeExibicao } from "../futebol3d/elencos";
import { capitaoEmCampo } from "./capitao";

describe("a braçadeira", () => {
  const time = timeDeExibicao("Rubro", 78, "4-3-3");
  const ids = time.escalacao.titulares as string[];

  it("é do escolhido, e passa para o seguinte quando ele sai", () => {
    const com = { ...time, capitaes: [ids[5]!, ids[2]!, ids[8]!] };
    expect(capitaoEmCampo(com, ids)).toBe(ids[5]);
    expect(
      capitaoEmCampo(
        com,
        ids.filter((id) => id !== ids[5]),
      ),
    ).toBe(ids[2]);
  });

  it("sem lista, sempre alguém em campo a usa, e é sempre o mesmo", () => {
    const um = capitaoEmCampo(time, ids)!;
    expect(ids).toContain(um);
    expect(capitaoEmCampo(time, [...ids].reverse())).toBe(um);
    expect(
      capitaoEmCampo(
        time,
        ids.filter((id) => id !== um),
      ),
    ).not.toBe(um);
  });
});
