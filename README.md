# Returnsmith

Builds a Shopify store's returns portal from a conversation.

**Live:** http://3.239.100.200

## Try it

1. On the home page, paste any public Shopify store (for example `allbirds.com`) and describe your returns rules, or pick an example.
2. In the workspace, the agent reads the catalogue, saves the policy, and proves it. It asks a question when your words leave a gap that changes the money.
3. The **Proof** tab shows the test returns an independent verifier wrote from your words, each checked to the cent.
4. Publish when every test passes, then open the returns portal. It uses the store's logo, colours and fonts.
5. In the portal, pick one of the made-up orders, start a return, then use the **Carrier simulator** on the return page to scan the parcel and see the refund released.

Keep talking to the agent to change the policy: every change is a new version with its own proof, and you can publish, keep a draft or roll back.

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
pnpm dev        # api on :3000, web on :5173
```

For production, `pnpm --filter @returnsmith/web build` writes the app to `apps/api/dist/web`, which the api serves.
