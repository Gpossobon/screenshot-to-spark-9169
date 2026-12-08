import { describe, expect, it } from "vitest";
import { createRelayHeaders, getUpstreamOrigin } from "@/routes/api/mt/$";

describe("API relay headers", () => {
  it("uses the published API when no upstream is configured", () => {
    expect(getUpstreamOrigin("")).toBe("https://apimousetrap.enki.dev.br");
  });

  it("uses the configured upstream without trailing slashes", () => {
    expect(getUpstreamOrigin("https://api.example.test/")).toBe("https://api.example.test");
  });

  it("does not forward the browser Origin on the server-to-server login request", () => {
    const request = new Request("http://localhost:8080/api/mt/auth/login", {
      method: "POST",
      headers: {
        Origin: "https://f2371322-56ed-4836-bb06-f07ee034471c.lovableproject.com",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email: "piloto@example.test", password: "senha123" }),
    });

    const headers = createRelayHeaders(request);

    expect(headers.has("Origin")).toBe(false);
    expect(headers.get("Content-Type")).toBe("application/json");
  });

  it("still forwards the API session as the upstream cookie", () => {
    const request = new Request("http://localhost:8080/api/mt/equipes", {
      headers: { "X-MT-Session": "session=test-session", "X-CSRF-Token": "test-csrf" },
    });

    const headers = createRelayHeaders(request);

    expect(headers.get("Cookie")).toBe("session=test-session");
    expect(headers.get("X-CSRF-Token")).toBe("test-csrf");
  });
});
