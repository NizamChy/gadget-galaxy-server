# Gadget Galaxy - Server

REST API for [Gadget Galaxy](https://brand-shop-10-b5fbc.web.app), a small electronics shop.
Client: [gadget-galaxy-client](https://github.com/NizamChy/gadget-galaxy-client).

Node 22, TypeScript, Express 5, Zod, MongoDB. Hosted on Vercel.

## Run it

```bash
npm install
cp .env.example .env   # then fill it in
npm run dev            # http://localhost:5000
```

| Variable             | What it is                                                                         |
| -------------------- | ---------------------------------------------------------------------------------- |
| `MONGODB_URI`        | Full database address. Use with `DB_NAME`.                                         |
| `DB_USER`, `DB_PASS` | Login for the original cluster, used when `MONGODB_URI` is empty.                  |
| `ADMIN_EMAILS`       | Comma-separated emails that may add, edit and delete products. Empty means nobody. |

## Endpoints

Signed-in requests send a Firebase ID token: `Authorization: Bearer <token>`.

| Request                                      | Who       |
| -------------------------------------------- | --------- |
| `GET /product`, `GET /product/:id`           | Everyone  |
| `GET /products?brand=Google`                 | Everyone  |
| `POST /product`, `PUT`/`DELETE /product/:id` | Admins    |
| `GET /mycart`                                | Signed in |
| `PUT /mycart/:productId` `{ "quantity": 2 }` | Signed in |
| `DELETE /mycart/:productId`                  | Signed in |
| `GET /me`                                    | Signed in |
| `GET /users`                                 | Admins    |
| `GET /health`                                | Everyone  |

## Checks

`npm run typecheck`, `npm run lint`, `npm run format:check`, `npm test`
