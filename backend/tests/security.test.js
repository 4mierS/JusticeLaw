import { describe, it, expect, vi } from "vitest";
import request from "supertest";

const users = {
  client: { id: "c1", role: "CLIENT", email: "c@example.com" },
  lawyer: { id: "l1", role: "LAWYER", email: "l@example.com" },
  admin: { id: "a1", role: "ADMIN", email: "a@example.com" },
};
vi.mock("../src/services/sessionService.js", () => ({
  SESSION_TTL_MS: 1000,
  getSessionUser: vi.fn(async (t) => (users[t] ? { user: users[t], sessionId: `sid-${t}` } : null)),
  createSession: vi.fn(async () => "a".repeat(64)),
  destroySession: vi.fn(), destroyAllSessions: vi.fn(),
}));
vi.mock("../src/services/adminService.js", () => ({ stats: vi.fn(async () => ({ clients: 1 })) }));
vi.mock("../src/services/authService.js", () => ({
  login: vi.fn(async () => users.client), register: vi.fn(), changePassword: vi.fn(async () => {}),
}));
vi.mock("../src/services/auditService.js", () => ({ audit: vi.fn() }));
vi.mock("../src/services/caseService.js", async (orig) => {
  const { HttpError } = await import("../src/utils/asyncHandler.js");
  return { ...(await orig()), getCaseFor: vi.fn(async () => { throw new HttpError(404, "Case not found."); }) };
});

const { createApp } = await import("../src/app.js");
const { csrfFor } = await import("../src/utils/tokens.js");
const { canAccessCase, canWriteCase } = await import("../src/services/caseService.js");
const app = createApp();
const as = (r, who) => r.set("Cookie", `jl_sid=${who}`);

describe("role-based access (server-side)", () => {
  it("anonymous -> 401 on admin and cases", async () => {
    expect((await request(app).get("/api/admin/stats")).status).toBe(401);
    expect((await request(app).get("/api/cases")).status).toBe(401);
  });
  it("client and lawyer -> 403 on admin", async () => {
    expect((await as(request(app).get("/api/admin/stats"), "client")).status).toBe(403);
    expect((await as(request(app).get("/api/admin/stats"), "lawyer")).status).toBe(403);
  });
  it("admin -> 200 on admin", async () => {
    expect((await as(request(app).get("/api/admin/stats"), "admin")).status).toBe(200);
  });
  it("another client's case returns 404, not data", async () => {
    expect((await as(request(app).get("/api/cases/someone-elses"), "client")).status).toBe(404);
  });
  it("clients cannot post case updates (403 before any lookup)", async () => {
    const res = await as(request(app).post("/api/cases/x/updates").set("X-CSRF-Token", csrfFor("sid-client")), "client").send({ message: "hi" });
    expect(res.status).toBe(403);
  });
});

describe("object-level case rules", () => {
  const c = { clientId: "c1", lawyer: { userId: "l1" } };
  it("client owner, assigned lawyer and admin can access", () => {
    expect(canAccessCase(users.client, c)).toBe(true);
    expect(canAccessCase(users.lawyer, c)).toBe(true);
    expect(canAccessCase(users.admin, c)).toBe(true);
  });
  it("other users cannot", () => {
    expect(canAccessCase({ id: "c2", role: "CLIENT" }, c)).toBe(false);
    expect(canAccessCase({ id: "l2", role: "LAWYER" }, c)).toBe(false);
    expect(canAccessCase(null, c)).toBe(false);
  });
  it("clients can never write", () => expect(canWriteCase(users.client, c)).toBe(false));
});

describe("CSRF and origin protection", () => {
  const body = { currentPassword: "oldpassword123", newPassword: "newpassword1234" };
  it("logged-in mutation without CSRF token -> 403", async () => {
    expect((await as(request(app).post("/api/auth/change-password"), "client").send(body)).status).toBe(403);
  });
  it("wrong CSRF token -> 403", async () => {
    expect((await as(request(app).post("/api/auth/change-password").set("X-CSRF-Token", "bad"), "client").send(body)).status).toBe(403);
  });
  it("valid CSRF token -> 200", async () => {
    const res = await as(request(app).post("/api/auth/change-password").set("X-CSRF-Token", csrfFor("sid-client")), "client").send(body);
    expect(res.status).toBe(200);
  });
  it("cross-site Origin on login -> 403", async () => {
    const res = await request(app).post("/api/auth/login").set("Origin", "https://evil.example").send({ email: "c@example.com", password: "x" });
    expect(res.status).toBe(403);
  });
});

describe("auth endpoints", () => {
  it("login sets an HttpOnly, SameSite cookie and returns a CSRF token", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "c@example.com", password: "whatever" });
    expect(res.status).toBe(200);
    const cookie = res.headers["set-cookie"][0];
    expect(cookie).toMatch(/jl_sid=/); expect(cookie).toMatch(/HttpOnly/); expect(cookie).toMatch(/SameSite=Lax/);
    expect(res.body.csrfToken).toHaveLength(64);
    expect(res.body.user.passwordHash).toBeUndefined();
  });
  it("registration rejects short passwords and cannot set a role", async () => {
    const weak = await request(app).post("/api/auth/register").send({ email: "n@example.com", password: "short", firstName: "A", lastName: "B" });
    expect(weak.status).toBe(400);
    const { register } = await import("../src/services/authService.js");
    await request(app).post("/api/auth/register").send({ email: "n@example.com", password: "a-long-password-1", firstName: "A", lastName: "B", role: "ADMIN" });
    expect(register.mock.calls.at(-1)[0].role).toBeUndefined();
  });
});
