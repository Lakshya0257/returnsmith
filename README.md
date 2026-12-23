# Returnsmith

Builds a Shopify store's returns portal from a conversation.

## Layout

```
apps/
  api/      backend: TypeORM + Postgres
  web/      frontend (merchant chat + shopper portal at /s/<store>)
packages/
  shared/   types shared by api and web
```

## Getting started

Needs Node 20+, pnpm and a local Postgres.

```bash
pnpm install
createdb returnsmith
cp .env.example apps/api/.env   # then set DATABASE_URL
pnpm typecheck
```
