# Returnsmith

Builds a Shopify store's returns portal from a conversation.

## Layout

```
apps/
  api/            backend: Express, TypeORM + Postgres, Vercel AI SDK
  web/            frontend (merchant chat + shopper portal at /s/<store>)
packages/
  shared/types/   types shared by api and web (imported as @shared/types)
```

## Getting started

Needs Node 20+, pnpm and a local Postgres.

```bash
pnpm install
createdb returnsmith
cp .env.example apps/api/.env   # then set DATABASE_URL and QUBRID_API_KEY
pnpm dev
```
