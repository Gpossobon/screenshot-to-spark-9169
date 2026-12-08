import { afterEach, describe, expect, it, vi } from "vitest";
import { API_BASE, apiFetch, apiLogin, getApiToken, setApiToken } from "./api-client";
import { getCurrentUser, requireCurrentUser, signIn, signOutUser } from "./firebase-auth";

afterEach(() => {
  vi.unstubAllGlobals();
  setApiToken(null);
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

  it("logs in through the API and refreshes the CSRF token without Firebase lookups", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: { csrfToken: "test-csrf" } }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: { csrfToken: "fresh-csrf" } }), { status: 200 }),
      );
    vi.stubGlobal("fetch", fetchMock);

    await signIn("admin@example.test", "senha123");

    expect(fetchMock.mock.calls.map((call) => call[0])).toEqual([
      `${API_BASE}/auth/login`,
      `${API_BASE}/auth/csrf`,
    ]);
  });

  it("preserves the API session across relay responses", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: { csrfToken: "test-csrf" } }), {
          status: 200,
          headers: { "X-MT-Session": "session=session-value" },
        }),
      )
      .mockResolvedValueOnce(
        new Response(null, { status: 200, headers: { "X-MT-Session": "csrf=csrf-value" } }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    await apiLogin("admin@example.test", "senha123");
    await apiFetch("/auth/csrf");
    await apiFetch("/equipes");

    const headers = new Headers((fetchMock.mock.calls[2]?.[1] as RequestInit).headers);
    expect(headers.get("X-MT-Session")).toContain("session=session-value");
    expect(headers.get("X-MT-Session")).toContain("csrf=csrf-value");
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

  it("restores the API user and refreshes CSRF after a browser reload", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: {
              user: { uid: "user-1", email: "pilot@example.test", emailVerified: true },
              profile: null,
            },
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: { csrfToken: "fresh-csrf" } }), { status: 200 }),
      );
    vi.stubGlobal("fetch", fetchMock);

    await expect(getCurrentUser()).resolves.toMatchObject({
      id: "user-1",
      email: "pilot@example.test",
      emailVerified: true,
    });
    expect(fetchMock.mock.calls.map((call) => call[0])).toEqual([
      `${API_BASE}/auth/me`,
      `${API_BASE}/auth/csrf`,
    ]);
    expect(getApiToken()).toBe("fresh-csrf");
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
