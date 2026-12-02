import { afterEach, describe, expect, it, vi } from "vitest";
import { apiJson } from "./mt-api";
import { getApiToken, setApiToken } from "./api-client";
import { toAppUser } from "./firebase-auth";
import { addMember, createRecord, updateRecord } from "./api-endpoints";
import { mapAcademicProfile } from "./academic-profile-queries";
import { belongsToTeam } from "./team-queries";
import { mapApiEvent, mapApiNews, mapApiStarts } from "./portal-content";
const reply = (data: unknown, status = 200) => new Response(JSON.stringify({ data }), { status });
afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
});
describe("README API contract", () => {
  it("verifies identity only from auth/me UID, never a token or email", () => {
    expect(toAppUser({ user: { email: "teste@example.test" }, profile: null })).toBeNull();
    expect(
      toAppUser({
        user: { uid: "verified-uid", email: "teste@example.test", emailVerified: false },
        profile: { nome: "Piloto Teste" },
      }),
    ).toMatchObject({ id: "verified-uid", emailVerified: false });
  });
  it("keeps RA leading zeroes in the academic profile", () => {
    expect(
      mapAcademicProfile({ nome: "Piloto Teste", ra: "00123456", campus: "FAPA", turma: "2026" })
        .ra,
    ).toBe("00123456");
  });
  it("does not infer membership from a person's name", () => {
    expect(
      belongsToTeam({ capitao: "Nome do Piloto", integrantes: ["Nome do Piloto"] }, "uid-real"),
    ).toBe(false);
    expect(belongsToTeam({ capitao: "uid-real", integrantes: [] }, "uid-real")).toBe(true);
  });
  it("refreshes a rejected CSRF token and retries with X-CSRF-Token only", async () => {
    setApiToken("old");
    const mock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: { code: "CSRF_VALIDATION_FAILED" } }), {
          status: 403,
        }),
      )
      .mockResolvedValueOnce(reply({ csrfToken: "fresh" }))
      .mockResolvedValueOnce(reply({ id: "saved" }));
    vi.stubGlobal("fetch", mock);
    await expect(apiJson("/alunos", { method: "POST", body: { nome: "Piloto" } })).resolves.toEqual(
      { id: "saved" },
    );
    expect(mock.mock.calls[1]?.[0]).toBe("/api/mt/auth/csrf");
    const headers = new Headers((mock.mock.calls[2]?.[1] as RequestInit).headers);
    expect(headers.get("X-CSRF-Token")).toBe("fresh");
    expect(headers.has("Authorization")).toBe(false);
    expect(getApiToken()).toBe("fresh");
  });
  it("does not allow a sixth member when five including the captain already exist", async () => {
    const team = { id: "t1", capitao: "u1", integrantes: ["u1", "u2", "u3", "u4", "u5"] };
    const mock = vi
      .fn()
      .mockImplementation((path: string) =>
        Promise.resolve(
          reply(
            path.endsWith("/auth/me")
              ? { user: { uid: "u1" }, profile: null }
              : path.endsWith("/equipes/t1")
                ? team
                : [team],
          ),
        ),
      );
    vi.stubGlobal("fetch", mock);
    await expect(addMember("t1", "u6")).rejects.toThrow("TEAM_FULL");
    expect(mock.mock.calls.every((c) => (c[1] as RequestInit).method === "GET")).toBe(true);
  });
  it("keeps team creation locked when no approval endpoint exists", async () => {
    const mock = vi.fn();
    vi.stubGlobal("fetch", mock);
    expect(() => createRecord("equipes", { nome: "Equipe" })).toThrow("CAPTAIN_NOT_APPROVED");
    expect(mock).not.toHaveBeenCalled();
  });
  it("does not submit attendance that the API cannot persist", () => {
    const mock = vi.fn();
    vi.stubGlobal("fetch", mock);
    expect(() => updateRecord("inscricoes", "i1", { presenca_confirmada: true })).toThrow();
    expect(mock).not.toHaveBeenCalled();
  });
  it("maps official event data without renaming the competition", () => {
    expect(
      mapApiEvent({
        nome: "Nome legado",
        edicao: "Terceira Edição",
        data: "2026-12-10T22:00:00.000Z",
        local: "Bourbon Country",
      }),
    ).toMatchObject({
      name: "MouseTrap Car Race",
      startsAt: "2026-12-10T22:00:00.000Z",
      location: "Bourbon Country",
    });
  });
  it("orders starts by descending distance within each round, without inventing championship points", () => {
    const races = mapApiStarts([
      { equipe: "a", rodada: 1, distancia: 50.9 },
      { equipe: "b", rodada: 1, distancia: 80.1 },
      { equipe: "c", rodada: 1, distancia: 0, dns: true },
      { equipe: "d", rodada: 1, noShow: true },
    ]);
    expect(races[0]?.results[0]).toMatchObject({ teamSlug: "b", mark: "80,1 m" });
    expect(races[0]?.scoringKnown).toBe(false);
    expect(races[0]?.results[2]).toMatchObject({ position: 0, mark: "DNS" });
    expect(races[0]?.results[3]?.mark).toBe("Não compareceu");
  });
  it("never substitutes a fictitious image for a news item without one", () => {
    expect(mapApiNews({ id: "n1", titulo: "Notícia", texto: "Texto", imagemUrl: "" }).image).toBe(
      "",
    );
  });
});
