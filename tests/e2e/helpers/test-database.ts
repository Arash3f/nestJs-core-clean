import { execFile } from "node:child_process"
import { randomUUID } from "node:crypto"
import { createRequire } from "node:module"
import { promisify } from "node:util"
import type { PrismaService } from "@infrastructure/orm/prisma/prisma.service"
import { Client, escapeIdentifier } from "pg"

const execFileAsync = promisify(execFile)
const require = createRequire(import.meta.url)

/** Validate the maintenance target before opening a connection or issuing DDL. */
export function parseTestDatabaseUrl(raw: string | undefined, nodeEnv: string | undefined): URL {
  if (nodeEnv !== "test" || !raw) {
    throw new Error("E2E requires NODE_ENV=test and TEST_DATABASE_CONNECTION_URL")
  }
  const url = URL.parse(raw)
  if (
    !url ||
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !url.hostname ||
    !/^\/[a-z][a-z0-9_]*_test$/.test(url.pathname) ||
    [...url.searchParams.keys()].some((key) => key !== "sslmode")
  ) {
    throw new Error("TEST_DATABASE_CONNECTION_URL must target a dedicated *_test database")
  }
  return url
}

export async function createTestDatabase() {
  const base = parseTestDatabaseUrl(process.env.TEST_DATABASE_CONNECTION_URL, process.env.NODE_ENV)
  const database = `nest_e2e_${randomUUID().replaceAll("-", "")}`
  const identifier = escapeIdentifier(database)
  const url = new URL(base)
  url.pathname = `/${database}`
  const admin = new Client({ connectionString: base.href, connectionTimeoutMillis: 5_000 })
  let created = false

  async function close() {
    try {
      if (created) await admin.query(`DROP DATABASE ${identifier} WITH (FORCE)`)
    } finally {
      await admin.end()
    }
  }

  try {
    await admin.connect()
    const result = await admin.query<{ name: string }>("SELECT current_database() AS name")
    if (result.rows[0]?.name !== base.pathname.slice(1)) {
      throw new Error("PostgreSQL connected to a different maintenance database")
    }
    await admin.query(`CREATE DATABASE ${identifier} TEMPLATE template0`)
    created = true
    await execFileAsync(
      process.execPath,
      [require.resolve("prisma/build/index.js"), "migrate", "deploy"],
      { env: { ...process.env, DATABASE_CONNECTION_URL: url.href }, timeout: 60_000 },
    )
  } catch (error) {
    try {
      await close()
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], "E2E database setup and cleanup failed", {
        cause: cleanupError,
      })
    }
    throw error
  }

  return {
    url,
    close,
    async reset(prisma: PrismaService) {
      await prisma.$transaction(async (tx) => {
        const [target] = await tx.$queryRaw<{ name: string }[]>`SELECT current_database() AS name`
        if (target?.name !== database) {
          throw new Error("Refusing to reset a database not created by this E2E suite")
        }
        await tx.user.deleteMany()
      })
    },
  }
}
