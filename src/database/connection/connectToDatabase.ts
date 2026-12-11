import "server-only";
import mongoose, { type Connection } from "mongoose";

const DATABASE_NAME = "apl-season-3";
const SERVER_SELECTION_TIMEOUT_MS = 10_000;

interface DatabaseConnectionCache {
  connection: Connection | null;
  promise: Promise<Connection> | null;
}

declare global {
  // Reuse the cache across Next.js development hot reloads.
  var aplDatabaseConnectionCache: DatabaseConnectionCache | undefined;
}

const connectionCache = globalThis.aplDatabaseConnectionCache ?? {
  connection: null,
  promise: null,
};

globalThis.aplDatabaseConnectionCache = connectionCache;

function getConnectionString(): string {
  const connectionString = process.env.MONGODB_URI?.trim();

  if (!connectionString) {
    throw new Error("MONGODB_URI is missing. Add your MongoDB Atlas URI to .env.local.");
  }

  try {
    const parsedConnectionString = new URL(connectionString);
    const supportedProtocols = ["mongodb:", "mongodb+srv:"];

    if (!supportedProtocols.includes(parsedConnectionString.protocol) || !parsedConnectionString.hostname) {
      throw new Error("Unsupported MongoDB connection string format.");
    }
  } catch {
    throw new Error("MONGODB_URI is invalid. Check the MongoDB Atlas connection string in .env.local.");
  }

  return connectionString;
}

function getConnectionErrorMessage(error: unknown): string {
  if (error instanceof Error && error.name === "MongoParseError") {
    return "MONGODB_URI is invalid. Check the MongoDB Atlas connection string in .env.local.";
  }

  if (typeof error === "object" && error !== null && "code" in error && error.code === 18) {
    return "MongoDB authentication failed. Check the Atlas database username and password.";
  }

  const errorMessage = error instanceof Error ? error.message : "";

  if (/authentication failed|bad auth/i.test(errorMessage)) {
    return "MongoDB authentication failed. Check the Atlas database username and password.";
  }

  if (/timed out|timeout|server selection/i.test(errorMessage)) {
    return "MongoDB connection timed out. Check Atlas network access and cluster availability.";
  }

  if (/ENOTFOUND|ECONNREFUSED|ECONNRESET|network/i.test(errorMessage)) {
    return "Could not reach MongoDB Atlas. Check Atlas network access and cluster availability.";
  }

  return "Could not connect to MongoDB Atlas. Check the connection string and cluster status.";
}

/** Connect to the configured Atlas cluster and return the active database connection. */
export async function connectToDatabase(): Promise<Connection> {
  const connectionString = getConnectionString();

  if (connectionCache.connection?.readyState === 1) {
    return connectionCache.connection;
  }

  if (connectionCache.promise) {
    return connectionCache.promise;
  }

  const connectionPromise = mongoose
    .connect(connectionString, {
      dbName: DATABASE_NAME,
      serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS,
    })
    .then(() => {
      const activeConnection = mongoose.connection;
      connectionCache.connection = activeConnection;

      if (process.env.NODE_ENV === "development") {
        console.info(`[database] Connected to MongoDB database ${DATABASE_NAME}.`);
      }

      return activeConnection;
    })
    .catch((error: unknown) => {
      connectionCache.connection = null;
      const message = getConnectionErrorMessage(error);

      if (process.env.NODE_ENV === "development") {
        console.error(`[database] ${message}`);
      }

      throw new Error(message);
    })
    .finally(() => {
      connectionCache.promise = null;
    });

  connectionCache.promise = connectionPromise;
  return connectionPromise;
}
