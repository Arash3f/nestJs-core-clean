import process from "node:process"
import type { NestExpressApplication } from "@nestjs/platform-express"
import { NestFactory } from "@nestjs/core"
import { configureApp } from "@src/app.setup"
import { PrismaService } from "@infrastructure/orm/prisma/prisma.service"
import { createTestDatabase } from "./test-database"

export async function createE2eApp() {
  const database = await createTestDatabase()
  const previousUrl = process.env.DATABASE_CONNECTION_URL
  process.env.DATABASE_CONNECTION_URL = database.url.href
  let app: NestExpressApplication | undefined

  const close = async () => {
    try {
      await app?.close()
    } finally {
      try {
        await database.close()
      } finally {
        if (previousUrl === undefined) delete process.env.DATABASE_CONNECTION_URL
        else process.env.DATABASE_CONNECTION_URL = previousUrl
      }
    }
  }

  try {
    const { AppModule } = await import("@src/app.module")
    app = await NestFactory.create<NestExpressApplication>(AppModule, {
      logger: false,
      abortOnError: false,
    })
    const apiConfig = configureApp(app)
    const prisma = app.get(PrismaService)
    await app.listen(0, "127.0.0.1")
    const baseUrl = await app.getUrl()
    return { apiConfig, prisma, baseUrl, close, reset: () => database.reset(prisma) }
  } catch (error) {
    try {
      await close()
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], "E2E app setup and cleanup failed", {
        cause: cleanupError,
      })
    }
    throw error
  }
}
