import { describe, expect, it } from "vitest";
import {
  checkPassword,
  getLoginErrorMessage,
  isPasswordValid,
  translateAuthError as tr,
  validateEmail,
} from "./auth-validation";

describe("password rules", () => {
  it("requires at least 7 characters", () => {
    expect(checkPassword("abc123").length).toBe(false);
    expect(checkPassword("abcd123").length).toBe(true);
  });

  it("requires at least one letter", () => {
    expect(isPasswordValid("1234567")).toBe(false);
  });

  it("requires at least one number", () => {
    expect(isPasswordValid("abcdefg")).toBe(false);
  });

  it("does not require special characters", () => {
    expect(isPasswordValid("corrida1")).toBe(true);
  });
});

describe("email validation", () => {
  it("rejects a malformed address", () => {
    expect(validateEmail("piloto@")).not.toBeNull();
  });

  it("accepts a valid address", () => {
    expect(validateEmail("piloto@exemplo.com")).toBeNull();
  });
});


describe("API login errors", () => {
  it.each(["api-login-400", "api-login-401"])("reports invalid credentials for %s", (code) => {
    expect(getLoginErrorMessage(new Error(code))).toBe("E-mail ou senha incorretos.");
  });

  it("does not blame credentials when the API rejects the request origin", () => {
    expect(getLoginErrorMessage(new Error("api-login-403"))).toBe(
      "Não foi possível entrar agora. Tente novamente.",
    );
  });
});

describe("Firebase auth errors", () => {
  it("translates wrong credentials", () => {
    expect(tr(new Error("Firebase: Error (auth/invalid-credential)."))).toBe("E-mail ou senha incorretos.");
  });
  it("translates duplicate e-mail", () => {
    expect(tr(new Error("Firebase: Error (auth/email-already-in-use)."))).toBe("Já existe uma conta com este e-mail.");
  });
});
