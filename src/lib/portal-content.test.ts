import { afterEach, describe, expect, it, vi } from "vitest";
import {
  captainNameFromMembers,
  extractTeamList,
  mapApiTeam,
  publicClassificationQueries,
} from "./portal-content";

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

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

  it("shows the captain's member name instead of the stored account code", () => {
    const members = [
      { idGoogle: "firebase-uid-123", nome: "Capitã da Equipe" },
      { idGoogle: "member-456", nome: "Integrante da Equipe" },
    ];
    expect(captainNameFromMembers("firebase-uid-123", members)).toBe("Capitã da Equipe");
    expect(
      mapApiTeam({ id: "team-1", nome: "Equipe", capitao: "firebase-uid-123" }, 0, members)
        .captain,
    ).toBe("Capitã da Equipe");
    expect(captainNameFromMembers("unknown-code", members)).toBe("");
  });

  it("keeps the public classification readable when anonymous API access is unavailable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 401 })));
    const result = await publicClassificationQueries.teams().queryFn?.({} as never);
    expect(result).toMatchObject({ source: "official", items: [], unavailable: true });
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
