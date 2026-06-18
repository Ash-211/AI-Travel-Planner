import { neon } from "@neondatabase/serverless"
import { drizzle } from "drizzle-orm/neon-http"
import * as schema from "./schema"

/**
 * Neon serverless Postgres client.
 *
 * Uses HTTP transport — optimized for serverless/edge environments.
 * The connection string comes from DATABASE_URL in .env.local.
 *
 * If DATABASE_URL is not set, we log a warning and export a null db.
 * This allows the app to boot and run pipeline logic with stubbed data
 * while the user is still setting up their Neon project.
 */

const databaseUrl = process.env.DATABASE_URL

if (!databaseUrl) {
  console.warn(
    "[db] DATABASE_URL is not set. Database operations will fail. " +
      "Create a Neon project at https://neon.tech and add the connection string to .env.local"
  )
}

const sql = databaseUrl ? neon(databaseUrl) : null

export const db = sql ? drizzle(sql, { schema }) : null

/**
 * Helper that throws a clear error if db is not configured.
 * Use this in query helpers that require a live connection.
 */
export function getDb() {
  if (!db) {
    throw new Error(
      "Database not configured. Set DATABASE_URL in .env.local to your Neon connection string."
    )
  }
  return db
}
