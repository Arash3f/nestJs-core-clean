import { readFileSync } from "node:fs"
import { parseEnv } from "node:util"
import { validateEnv } from "@infrastructure/config/validate-env"

describe("environment validation", () => {
  const config = parseEnv(readFileSync(".env.test.sample", "utf8"))

  it.each([
    ["true", true],
    ["false", false],
  ])("reads SEED_ON_BOOT=%s", (value, expected) => {
    expect(validateEnv({ ...config, SEED_ON_BOOT: value }).SEED_ON_BOOT).toBe(expected)
  })

  it("supports existing camelCase JWT expiration settings", () => {
    const { JWT_ACCESS_EXPIRE, JWT_REFRESH_EXPIRE, ...legacy } = config
    const result = validateEnv({
      ...legacy,
      jwtAccessExpire: JWT_ACCESS_EXPIRE,
      jwtRefreshExpire: JWT_REFRESH_EXPIRE,
    })

    expect(result.JWT_ACCESS_EXPIRE).toBe(Number(JWT_ACCESS_EXPIRE))
    expect(result.JWT_REFRESH_EXPIRE).toBe(Number(JWT_REFRESH_EXPIRE))
  })
})
