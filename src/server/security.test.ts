import { describe, expect, it } from "vitest";
import { sessionCookie } from "./http";
import { hashPassword, verifyPassword } from "./password";
import { escapeLike } from "./products";

describe("passwords", () => {
  it("accepts only the right password", async () => {
    const stored = await hashPassword("correct horse");
    expect(await verifyPassword("correct horse", stored)).toBe(true);
    expect(await verifyPassword("Correct horse", stored)).toBe(false);
    expect(await verifyPassword("", stored)).toBe(false);
  });

  it("never stores the password, and salts each hash", async () => {
    const [first, second] = await Promise.all([hashPassword("secret"), hashPassword("secret")]);
    expect(first).not.toContain("secret");
    expect(first).not.toBe(second);
  });

  it("rejects a damaged hash instead of crashing", async () => {
    expect(await verifyPassword("secret", "")).toBe(false);
  });
});

describe("session cookie", () => {
  const cookieFor = (headers: HeadersInit) => sessionCookie(new Request("http://localhost/", { headers }), "abc", 60);

  it("cannot be read by scripts and is sent only over HTTPS when the site uses it", () => {
    expect(cookieFor({ "x-forwarded-proto": "https" })).toBe("session=abc; Path=/; HttpOnly; SameSite=Lax; Max-Age=60; Secure");
    expect(cookieFor({})).not.toContain("Secure");
  });
});

it("searches for % and _ as normal characters", () => {
  expect(escapeLike(String.raw`50%_off\now`)).toBe(String.raw`50\%\_off\\now`);
});
