import mongoose from "mongoose";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

async function loadDatabaseConnector() {
  vi.resetModules();
  return import("./connectToDatabase");
}

describe("connectToDatabase", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "test");
    vi.stubEnv("MONGODB_URI", "mongodb+srv://test-user:test-password@cluster.example.net/apl-season-3");
    vi.stubGlobal("aplDatabaseConnectionCache", { connection: null, promise: null });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("reports a clear error when MONGODB_URI is missing", async () => {
    vi.stubEnv("MONGODB_URI", "");
    const { connectToDatabase } = await loadDatabaseConnector();

    await expect(connectToDatabase()).rejects.toThrow(
      "MONGODB_URI is missing. Add your MongoDB Atlas URI to .env.local.",
    );
  });

  it("rejects a malformed MongoDB connection string before connecting", async () => {
    vi.stubEnv("MONGODB_URI", "not-a-mongodb-uri");
    const connectSpy = vi.spyOn(mongoose, "connect");
    const { connectToDatabase } = await loadDatabaseConnector();

    await expect(connectToDatabase()).rejects.toThrow("MONGODB_URI is invalid.");
    expect(connectSpy).not.toHaveBeenCalled();
  });

  it("shares one in-flight connection between concurrent callers", async () => {
    let resolveConnection!: (connection: typeof mongoose) => void;
    const pendingConnection = new Promise<typeof mongoose>((resolve) => {
      resolveConnection = resolve;
    });
    const connectSpy = vi.spyOn(mongoose, "connect").mockReturnValue(pendingConnection);
    const { connectToDatabase } = await loadDatabaseConnector();

    const firstConnection = connectToDatabase();
    const secondConnection = connectToDatabase();

    expect(connectSpy).toHaveBeenCalledTimes(1);
    resolveConnection(mongoose);

    const [firstResult, secondResult] = await Promise.all([firstConnection, secondConnection]);
    expect(firstResult).toBe(mongoose.connection);
    expect(secondResult).toBe(firstResult);
  });

  it("converts authentication failures to a credential-safe message", async () => {
    const authenticationError = Object.assign(new Error("Authentication failed for test-user"), { code: 18 });
    vi.spyOn(mongoose, "connect").mockRejectedValue(authenticationError);
    const { connectToDatabase } = await loadDatabaseConnector();

    await expect(connectToDatabase()).rejects.toThrow(
      "MongoDB authentication failed. Check the Atlas database username and password.",
    );
  });

  it.each([
    ["connection timeouts", new Error("Server selection timed out"), "MongoDB connection timed out."],
    ["network failures", new Error("connect ECONNREFUSED"), "Could not reach MongoDB Atlas."],
  ])("converts %s to a clear message", async (_failureType, connectionError, expectedMessage) => {
    vi.spyOn(mongoose, "connect").mockRejectedValue(connectionError);
    const { connectToDatabase } = await loadDatabaseConnector();

    await expect(connectToDatabase()).rejects.toThrow(expectedMessage);
  });
});
