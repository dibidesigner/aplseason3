import { NextResponse } from "next/server";
import { connectToDatabase } from "@/database/connection/connectToDatabase";

const DATABASE_NAME = "apl-season-3";

export async function GET() {
  try {
    const connection = await connectToDatabase();

    if (!connection.db) {
      throw new Error("Database connection is not ready.");
    }

    const pingResult = await connection.db.admin().ping();

    if (pingResult.ok !== 1) {
      throw new Error("Database ping did not succeed.");
    }

    return NextResponse.json({
      success: true,
      message: "MongoDB Atlas connected successfully",
      database: DATABASE_NAME,
      status: "connected",
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        message: "MongoDB Atlas is unavailable. Check the server database configuration and try again.",
        database: DATABASE_NAME,
        status: "disconnected",
      },
      { status: 503 },
    );
  }
}
