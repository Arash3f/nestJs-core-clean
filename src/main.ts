import { NestFactory } from "@nestjs/core"
import type { NestExpressApplication } from "@nestjs/platform-express"
import { AppModule } from "@src/app.module"
import { configureApp } from "@src/app.setup"

declare const module: {
  hot?: { accept(): void; dispose(callback: () => Promise<void>): void }
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule)
  const config = configureApp(app)
  app.enableShutdownHooks()
  await app.listen(config.serverPort, config.serverAddress)

  if (module.hot) {
    module.hot.accept()
    module.hot.dispose(() => app.close())
  }
}

void bootstrap()
