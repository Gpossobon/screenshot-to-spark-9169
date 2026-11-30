import { afterEach, describe, expect, it, vi } from "vitest";
import { API_BASE, apiFetch, apiLogin, getApiToken, setApiToken } from "./api-client";
import { getCurrentUser, requireCurrentUser, signOutUser } from "./firebase-auth";

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("API-only authentication", () => {
  it("logs in with POST email/password and stores data.csrfToken after HTTP 200", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ data: { csrfToken: "test-csrf" } }), { status: 200 }),
      );
    vi.stubGlobal("fetch", fetchMock);
    await expect(apiLogin("piloto@example.test", "senha123")).resolves.toBe("test-csrf");
    expect(fetchMock).toHaveBeenCalledExactlyOnceWith(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ email: "piloto@example.test", password: "senha123" }),
    });
    expect(getApiToken()).toBe("test-csrf");
  });

  it("sends the token only as X-CSRF-Token on later calls", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    setApiToken("test-csrf");
    await apiFetch("/test");
    const options = fetchMock.mock.calls[0]?.[1] as RequestInit | undefined;
    const headers = new Headers(options?.headers);
    expect(headers.get("X-CSRF-Token")).toBe("test-csrf");
    expect(headers.has("Authorization")).toBe(false);
  });

  it("does not grant private-data access based on a stored CSRF token", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockImplementation(() =>
          Promise.resolve(
            new Response(
              JSON.stringify({ error: { code: "UNAUTHENTICATED", message: "Sessão ausente" } }),
              { status: 401 },
            ),
          ),
        ),
    );
    setApiToken("test-csrf");
    expect(await getCurrentUser()).toBeNull();
    await expect(requireCurrentUser()).rejects.toThrow("NOT_AUTHENTICATED");
  });

  it("clears local API credentials without Firebase on sign out", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    setApiToken("test-csrf");
    await signOutUser();
    expect(fetchMock.mock.calls[0]?.[0]).toBe(`${API_BASE}/auth/logout`);
    expect(getApiToken()).toBeNull();
  });

  it("does not store a token after a rejected login", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 401 })));
    await expect(apiLogin("piloto@example.test", "senha123")).rejects.toThrow("api-login-401");
    expect(getApiToken()).toBeNull();
  });
});
