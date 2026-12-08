import { afterEach, describe, expect, it, vi } from "vitest";
import {
  addMember,
  replaceMember,
  createRegistration,
  updateRecord,
  createRecord,
  catalogQuery,
} from "./api-endpoints";
import { isTeamCaptain } from "./api-permissions";
import { API_BASE, setApiToken } from "./api-client";
const reply = (data: unknown) => new Response(JSON.stringify({ data }), { status: 200 });
const team = { id: "t1", nome: "Equipe de teste", capitao: "captain", integrantes: ["member"] };
function setup(uid: string) {
  setApiToken("test-csrf");
  const fetchMock = vi.fn().mockImplementation((path: string, init: RequestInit) => {
    if (init.method !== "GET") return Promise.resolve(reply({ id: "saved" }));
    return Promise.resolve(
      reply(
        path.endsWith("/auth/me")
          ? { user: { uid }, profile: null }
          : path.endsWith("/equipes")
            ? [team]
            : team,
      ),
    );
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}
afterEach(() => {
  vi.unstubAllGlobals();
  setApiToken(null);
  window.localStorage.clear();
});
const writes = (m: ReturnType<typeof setup>) =>
  m.mock.calls.filter((c) => (c[1] as RequestInit).method !== "GET");
describe("captain and administrator API permissions", () => {
  it("does not infer captain permission from profile or email", () => {
    expect(isTeamCaptain(team, "member")).toBe(false);
    expect(isTeamCaptain(team, "captain")).toBe(true);
    expect(isTeamCaptain(null, "captain")).toBe(false);
  });
  it("blocks members adding participants to someone else's team", async () => {
    const m = setup("member");
    await expect(addMember("t1", "new-member")).rejects.toThrow("Somente o capitão");
    expect(writes(m)).toHaveLength(0);
  });
  it("lets the verified captain add a participant using CSRF", async () => {
    const m = setup("captain");
    await addMember("t1", "new-member");
    const write = writes(m)[0];
    expect(write?.[0]).toBe(`${API_BASE}/equipes/t1/integrantes`);
    const init = write?.[1] as RequestInit;
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({ user_id: "new-member" });
    expect(new Headers(init.headers).get("X-CSRF-Token")).toBe("test-csrf");
  });
  it("lets the captain replace an existing noncaptain participant", async () => {
    const m = setup("captain");
    await replaceMember("t1", "member", "new-member");
    expect(writes(m)[0]?.[0]).toBe(`${API_BASE}/equipes/t1/integrantes/member`);
    expect((writes(m)[0]?.[1] as RequestInit).method).toBe("PUT");
  });
  it("does not replace the captain via the member endpoint", async () => {
    const m = setup("captain");
    await expect(replaceMember("t1", "captain", "new-member")).rejects.toThrow("IS_CAPTAIN");
    expect(writes(m)).toHaveLength(0);
  });
  it("does not replace someone who is not in the team", async () => {
    const m = setup("captain");
    await expect(replaceMember("t1", "unknown", "new-member")).rejects.toThrow("não pertence");
    expect(writes(m)).toHaveLength(0);
  });
  it("lets only the verified captain register their team", async () => {
    const m = setup("captain");
    await createRegistration("event1", "t1");
    const write = writes(m)[0];
    expect(write?.[0]).toBe(`${API_BASE}/inscricoes`);
    expect(JSON.parse(String((write?.[1] as RequestInit).body))).toEqual({
      event_id: "event1",
      team_id: "t1",
    });
  });
  it("blocks regular members from creating a team registration", async () => {
    const m = setup("member");
    await expect(createRegistration("event1", "t1")).rejects.toThrow("Somente o capitão");
    expect(writes(m)).toHaveLength(0);
  });
  it("allows the captain to edit only their own team", async () => {
    const m = setup("captain");
    await updateRecord("equipes", "t1", { nome: "Novo nome" });
    expect(writes(m)[0]?.[0]).toBe(`${API_BASE}/equipes/t1`);
  });
  it("blocks other users from editing the team", async () => {
    const m = setup("member");
    await expect(updateRecord("equipes", "t1", { nome: "Novo nome" })).rejects.toThrow(
      "Somente o capitão",
    );
    expect(writes(m)).toHaveLength(0);
  });
  it("blocks captain transfer without verified admin permissions", async () => {
    const m = setup("captain");
    await expect(updateRecord("equipes", "t1", { capitao: "member" })).rejects.toThrow(
      "administrador",
    );
    expect(writes(m)).toHaveLength(0);
  });
  it("blocks admin-only news and starts creation without admin identity", () => {
    const m = setup("captain");
    expect(() => createRecord("noticias", { titulo: "Aviso" })).toThrow("administrador");
    expect(() => createRecord("largadas", { equipe: "t1", rodada: 1 })).toThrow("administrador");
    expect(writes(m)).toHaveLength(0);
  });
  it("does not fetch the private student directory without verified admin permission", () => {
    const m = setup("captain");
    expect(() => catalogQuery("alunos").queryFn?.({} as never)).toThrow("administrador");
    expect(m).not.toHaveBeenCalled();
  });
});
