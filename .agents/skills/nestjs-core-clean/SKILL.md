---
name: nestjs-core-clean
description: Work on NestJS Core Clean, including code changes, schema generation, Prisma migrations, testing, and deployment.
---

# NestJS Core Clean

Read the repository README for setup and API contracts. Use pnpm 10.33.0 and Node 22.13+ or 24.

Keep domain rules independent from NestJS and Prisma. Put orchestration in application use cases, adapters in infrastructure, and HTTP and GraphQL mapping under presentation. Preserve both transports when changing a shared use case.

Run `pnpm run prisma:generate:test` after schema changes. Use a dedicated `*_test` database and leave suite database lifecycle to the E2E helpers. Run `pnpm run typecheck`, `pnpm run lint:check`, `pnpm run format:check`, `pnpm run build`, and `pnpm run test:cov` before marking changes complete. For GraphQL changes, regenerate `schema.gql` through app startup and run `pnpm run api` to update the committed Zeus client.
