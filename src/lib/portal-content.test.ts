import { describe, expect, it } from "vitest";
import { extractTeamList, loadAllTeams } from "./portal-content";

describe("loadAllTeams", () => {
  it("collects every page until the API stops returning new teams", async () => {
    const pages: Record<string, unknown>[] = [
      { data: { equipes: [{ id: "a", nome: "Alpha" }, { id: "b", nome: "Beta" }] } },
      { data: { equipes: [{ id: "c", nome: "Gamma" }] } },
      { data: { equipes: [] } },
    ];
    const teams = await loadAllTeams(async (page) => pages[page - 1] ?? { data: { equipes: [] } });
    expect(teams.map((t) => t.name)).toEqual(["Alpha", "Beta", "Gamma"]);
  });

  it("stops when the API ignores the page params and repeats the same list", async () => {
    const same = { data: [{ id: "a", nome: "Alpha" }, { id: "b", nome: "Beta" }] };
    let calls = 0;
    const teams = await loadAllTeams(async () => {
      calls++;
      return same;
    });
    expect(teams.map((t) => t.slug)).toEqual(["a", "b"]);
    expect(calls).toBe(2);
  });

  it("returns no teams when the API sends an empty list", async () => {
    expect(await loadAllTeams(async () => ({ data: [] }))).toEqual([]);
  });

  it("stops after the safety cap instead of looping forever", async () => {
    const teams = await loadAllTeams(async (page) => ({ data: [{ id: `t${page}`, nome: `T ${page}` }] }));
    expect(teams).toHaveLength(100);
  });

  it("reads the team list from the plain-array and equipes wrappers", () => {
    expect(extractTeamList([{ id: "a" }])).toEqual([{ id: "a" }]);
    expect(extractTeamList({ data: { equipes: [{ id: "a" }] } })).toEqual([{ id: "a" }]);
    expect(extractTeamList({ equipes: [{ id: "a" }] })).toEqual([{ id: "a" }]);
    expect(extractTeamList({ data: null })).toEqual([]);
  });
});
