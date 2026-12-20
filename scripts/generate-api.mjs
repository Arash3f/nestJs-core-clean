import { resolve } from "node:path"
import { generateApi } from "swagger-typescript-api"

async function generateSwagger() {
  const { SERVER_ADDRESS, SERVER_PORT, SWAGGER_DOCS_PATH } = process.env
  if (!SERVER_ADDRESS || !SERVER_PORT || !SWAGGER_DOCS_PATH) {
    throw new Error(
      "Set SERVER_ADDRESS, SERVER_PORT and SWAGGER_DOCS_PATH to generate the REST client",
    )
  }

  const url = new URL(
    SWAGGER_DOCS_PATH.replace(/^\/+/, ""),
    `http://${SERVER_ADDRESS}:${SERVER_PORT}/`,
  )

  await generateApi({
    url: url.href,
    output: resolve("swagger"),
    httpClientType: "axios",
  })
}

void generateSwagger()
