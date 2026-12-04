import { describe, it, expect, vi, beforeEach } from "vitest";
import request from "supertest";

vi.mock("../src/services/contactService.js", () => ({ createContactRequest: vi.fn().mockResolvedValue({}) }));
const { createContactRequest } = await import("../src/services/contactService.js");
const { createApp } = await import("../src/app.js");

const valid = { name: "Test User", email: "test@example.com", subject: "Question", message: "I would like to know more about your services." };

describe("POST /api/contact", () => {
  beforeEach(() => createContactRequest.mockClear());

  it("stores a valid request", async () => {
    const res = await request(createApp()).post("/api/contact").send(valid);
    expect(res.status).toBe(201);
    expect(createContactRequest).toHaveBeenCalledOnce();
  });
  it("rejects invalid input with field errors", async () => {
    const res = await request(createApp()).post("/api/contact").send({ ...valid, email: "nope" });
    expect(res.status).toBe(400);
    expect(res.body.fields.email).toBeDefined();
    expect(createContactRequest).not.toHaveBeenCalled();
  });
  it("silently drops honeypot submissions", async () => {
    const res = await request(createApp()).post("/api/contact").send({ ...valid, website: "spam.com" });
    expect(res.status).toBe(201);
    expect(createContactRequest).not.toHaveBeenCalled();
  });
  it("treats script tags as plain data (stored as text, escaped by React on render)", async () => {
    const res = await request(createApp()).post("/api/contact").send({ ...valid, message: "<script>alert(1)</script> hello there" });
    expect(res.status).toBe(201);
  });
});
