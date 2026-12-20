import { EnvSchema } from "@infrastructure/config/env.schema"
import { EnvConfigService } from "@infrastructure/config/env-config.service"
import { Logger } from "@nestjs/common"
import { plainToInstance } from "class-transformer"
import { validateSync } from "class-validator"

export function validateEnv(config: Record<string, unknown>): EnvSchema {
  const logger = new Logger(EnvConfigService.name)

  const seedOnBoot = config.SEED_ON_BOOT
  if (typeof seedOnBoot !== "boolean" && seedOnBoot !== "true" && seedOnBoot !== "false") {
    throw new Error("SEED_ON_BOOT must be true or false")
  }

  const validatedConfig = plainToInstance(
    EnvSchema,
    {
      ...config,
      SEED_ON_BOOT: seedOnBoot === true || seedOnBoot === "true",
      JWT_ACCESS_EXPIRE:
        config.JWT_ACCESS_EXPIRE ?? config.jwtAccessExpire ?? config.JWTACCESSEXPIRE,
      JWT_REFRESH_EXPIRE:
        config.JWT_REFRESH_EXPIRE ?? config.jwtRefreshExpire ?? config.JWTREFRESHEXPIRE,
    },
    { enableImplicitConversion: true },
  )
  const validationErrors = validateSync(validatedConfig, {
    skipMissingProperties: false,
  })

  if (validationErrors.length > 0) {
    validationErrors.forEach((err) => {
      if (err.constraints) {
        const errorMessage = Object.values(err.constraints)
        errorMessage.forEach((error) => logger.error(error))
      } else {
        logger.error(`Validation error in property: ${err.property}`)
      }
    })

    process.exit(1)
  }
  return validatedConfig
}
