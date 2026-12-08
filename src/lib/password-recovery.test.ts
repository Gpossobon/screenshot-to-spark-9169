import { afterEach, describe, expect, it, vi } from "vitest";
import { requestPasswordChange, confirmPasswordChange } from "./password-recovery";
import { apiJson } from "./mt-api";
import { API_BASE, setApiToken } from "./api-client";
afterEach(() => {
  vi.unstubAllGlobals();
  setApiToken(null);
  window.localStorage.clear();
});
describe("pre-provisioned accounts", () => {
  it("changes an existing account password by email, without account registration", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: { message: "Solicitação recebida" } }), {
        status: 200,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await requestPasswordChange("piloto@example.test");
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0]?.[0]).toBe(`${API_BASE}/auth/password-reset`);
    const options = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(options.method).toBe("POST");
    expect(JSON.parse(String(options.body))).toEqual({ email: "piloto@example.test" });
  });
  it("blocks registration even if it is called accidentally", async () => {
    const mock = vi.fn();
    vi.stubGlobal("fetch", mock);
    await expect(
      apiJson("/auth/register", {
        method: "POST",
        body: { email: "piloto@example.test", password: "Senha123" },
      }),
    ).rejects.toThrow("já estão cadastradas");
    expect(mock).not.toHaveBeenCalled();
  });
  it("confirms the email link using oobCode and newPassword", async () => {
    const mock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ data: null }), { status: 200 }));
    vi.stubGlobal("fetch", mock);
    await confirmPasswordChange("test-code", "Senha123");
    const options = mock.mock.calls[0]?.[1] as RequestInit;
    expect(mock.mock.calls[0]?.[0]).toBe(`${API_BASE}/auth/password-reset/confirm`);
    expect(JSON.parse(String(options.body))).toEqual({
      oobCode: "test-code",
      newPassword: "Senha123",
    });
  });
  it("never confirms a password without an email link code", async () => {
    const mock = vi.fn();
    vi.stubGlobal("fetch", mock);
    await expect(confirmPasswordChange("", "Senha123")).rejects.toThrow("novo link");
    expect(mock).not.toHaveBeenCalled();
  });
});
