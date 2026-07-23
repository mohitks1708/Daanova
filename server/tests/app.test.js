import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import app from "../src/app.js";
import prisma from "../src/lib/prisma.js";

describe("Daanova API foundation", () => {
  it("returns the API health response", async () => {
    const response = await request(app).get("/health");

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      status: "success",
      message: "Daanova API is healthy",
    });
  });

  it("returns a JSON 404 response for an unknown API route", async () => {
    const response = await request(app).get("/does-not-exist");

    expect(response.status).toBe(404);
    expect(response.body).toEqual({
      status: "error",
      message: "API route not found",
    });
  });
});

afterAll(async () => {
  await prisma.$disconnect();
});
