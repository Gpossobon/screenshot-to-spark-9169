import { afterEach, describe, expect, it, vi } from "vitest";
import { API_BASE, setApiToken } from "./api-client";
import { confirmEmailVerification } from "./email-verification";

afterEach(() => {
  vi.unstubAllGlobals();
  setApiToken(null);
  window.localStorage.clear();
});

describe("email verification", () => {
  it("sends the one-time code to the API", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ data: { message: "E-mail confirmado com sucesso." } }), {
        status: 200,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await confirmEmailVerification("verification-code");

    expect(fetchMock.mock.calls[0]?.[0]).toBe(`${API_BASE}/auth/verification-email/confirm`);
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({
      oobCode: "verification-code",
    });
  });

  it("does not call the API without an action code", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    await expect(confirmEmailVerification("")).rejects.toThrow("novo link");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
