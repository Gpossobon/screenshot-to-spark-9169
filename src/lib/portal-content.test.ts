import { describe, expect, it } from "vitest";
import { extractTeamList, mapApiTeam } from "./portal-content";

describe("API teams", () => {
  it("reads the team list from the plain-array and equipes wrappers", () => {
    expect(extractTeamList([{ id: "a" }])).toEqual([{ id: "a" }]);
    expect(extractTeamList({ data: { equipes: [{ id: "a" }] } })).toEqual([{ id: "a" }]);
    expect(extractTeamList({ equipes: [{ id: "a" }] })).toEqual([{ id: "a" }]);
    expect(extractTeamList({ data: null })).toEqual([]);
  });

  it("keeps every team returned by the unpaginated API", () => {
    const payload = {
      data: Array.from({ length: 7 }, (_, index) => ({ id: `t${index + 1}`, nome: `Equipe ${index + 1}` })),
    };
    const teams = extractTeamList(payload).map(mapApiTeam);
    expect(teams).toHaveLength(7);
    expect(teams.at(-1)?.name).toBe("Equipe 7");
  });

  it("maps the documented fields and tolerates whitespace in stored keys", () => {
    const [team] = [
      {
        id: "team-1",
        nome: "Equipe Velocidade\n",
        capitao: "Capitão Teste\n",
        "integrantes ": ["Capitão Teste", "Integrante Teste"],
        logotipoUrl: "https://exemplo.com/logo.png",
        ies: "UNIRITTER",
      },
    ].map(mapApiTeam);

    expect(team).toMatchObject({
      slug: "team-1",
      name: "Equipe Velocidade",
      captain: "Capitão Teste",
      members: ["Capitão Teste", "Integrante Teste"],
      logoUrl: "https://exemplo.com/logo.png",
      course: "UNIRITTER",
    });
  });
});
