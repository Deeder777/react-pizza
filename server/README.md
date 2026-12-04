# React Pizza API

REST API for the pizza shop: Node.js, Express 5, PostgreSQL.

## Run locally

Requires Node.js 24.2 or newer. PostgreSQL does not need to be installed.

```bash
cd server
npm install
cp .env.example .env      # then fill in JWT_SECRET and ADMIN_PASSWORD
npm run db:local          # terminal 1: starts PostgreSQL on port 5433, leave running
npm run db:migrate        # terminal 2: creates the tables
npm run db:seed           # adds categories, pizzas and the admin account
npm run dev               # starts the API on http://localhost:3000
```

Run the tests with `npm test`. They start their own temporary database.

## Deploy

The API is deployed together with the frontend as one Render web service; see `render.yaml` and the
"Deployment" section of the [main README](../README.md). Environment variables are documented in
`.env.example`.

## API

Endpoints, request/response examples and status codes: [../docs/API.md](../docs/API.md).
