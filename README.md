# Gadget Galaxy API

[![CI](https://github.com/NizamChy/gadget-galaxy-server/actions/workflows/ci.yml/badge.svg)](https://github.com/NizamChy/gadget-galaxy-server/actions/workflows/ci.yml)

REST API for [Gadget Galaxy](https://gadgetgalaxy.web.app), an online electronics shop. It serves the product catalogue, keeps a cart for each customer and lets admins manage products.

**[Live site](https://gadgetgalaxy.web.app)** · **[API](https://gadget-galaxy-api.vercel.app/product)** · **[Client repository](https://github.com/NizamChy/gadget-galaxy-client)**

## Features

- **Verified sign-in:** Firebase ID tokens are checked on the server for every private request.
- **Admin access:** only verified emails on the admin list can change products or see users.
- **Personal carts:** each customer can only read and change their own cart.
- **Input validation:** Zod checks every request body and returns readable error messages.
- **Rate limiting:** write requests are limited per user. Counts are kept in MongoDB, so they hold across serverless instances.
- **Restricted origins:** browsers may call the API only from the shop's own site and local development.

## Tech stack

| Area       | Tools                              |
| ---------- | ---------------------------------- |
| Runtime    | Node.js 22, TypeScript             |
| Framework  | Express 5                          |
| Database   | MongoDB Atlas, official driver     |
| Auth       | Firebase Authentication, `jose`    |
| Validation | Zod                                |
| Quality    | Node test runner, ESLint, Prettier |
| Hosting    | Vercel                             |

## Getting started

You need Node.js 22 and a MongoDB database.

```bash
git clone https://github.com/NizamChy/gadget-galaxy-server.git
cd gadget-galaxy-server
npm install
cp .env.example .env
npm run dev
```

Fill in `.env` before starting. The API runs at `http://localhost:5000`.

### Environment variables

| Variable              | Required                 | Description                                                                    |
| --------------------- | ------------------------ | ------------------------------------------------------------------------------ |
| `MONGODB_URI`         | Yes                      | MongoDB connection string                                                      |
| `DB_NAME`             | No                       | Database name. When unset, the app uses `productDB` and `cartItemDB`.          |
| `DB_USER`, `DB_PASS`  | Instead of `MONGODB_URI` | Login for the project's original cluster                                       |
| `ADMIN_EMAILS`        | No                       | Comma-separated admin emails. When empty, nobody can manage products.          |
| `FIREBASE_PROJECT_ID` | No                       | Firebase project that issues the sign-in tokens. Defaults to the live project. |
| `PORT`                | No                       | Local port, `5000` by default                                                  |

## API reference

Private requests need a Firebase ID token in the header: `Authorization: Bearer <token>`.

| Method   | Path                 | Access    | Description                                   |
| -------- | -------------------- | --------- | --------------------------------------------- |
| `GET`    | `/product`           | Public    | List products. Filter with `?brand=Google`.   |
| `GET`    | `/product/:id`       | Public    | Get one product                               |
| `POST`   | `/product`           | Admin     | Add a product                                 |
| `PUT`    | `/product/:id`       | Admin     | Update a product                              |
| `DELETE` | `/product/:id`       | Admin     | Delete a product and remove it from all carts |
| `GET`    | `/mycart`            | Signed in | Get your cart                                 |
| `PUT`    | `/mycart/:productId` | Signed in | Set a quantity from 1 to 10                   |
| `DELETE` | `/mycart/:productId` | Signed in | Remove a product from your cart               |
| `GET`    | `/me`                | Signed in | Get your email and whether you are an admin   |
| `GET`    | `/users`             | Admin     | List registered users                         |
| `GET`    | `/health`            | Public    | Check the API and its database                |

`/products` works as another name for `/product`.

<details>
<summary>Example: add a product</summary>

```http
POST /product
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Pixel Watch 2",
  "image": "https://example.com/pixel-watch-2.webp",
  "brand": "Google",
  "type": "Watch",
  "price": 349,
  "rating": 5,
  "description": "A smartwatch with heart rate tracking."
}
```

</details>

Errors return a matching status code and a message, for example `401` with `{ "message": "Please sign in" }`.

## Project structure

```text
src/
├── config/      Environment settings
├── db/          Database connection and types
├── lib/         Token verification and HTTP helpers
├── middleware/  Access checks, rate limits and error handling
├── modules/     Products, cart, users and health
├── app.ts       Builds the Express app
└── index.ts     Entry point
test/            API tests with an in-memory database
```

## Scripts

| Command                | Description                    |
| ---------------------- | ------------------------------ |
| `npm run dev`          | Start with automatic restarts  |
| `npm start`            | Start the server               |
| `npm test`             | Run the tests                  |
| `npm run typecheck`    | Check types                    |
| `npm run lint`         | Check code with ESLint         |
| `npm run format:check` | Check formatting with Prettier |

## Deployment

Merging to `main` deploys to Vercel. GitHub Actions runs linting, formatting, type checks and tests on every pull request.

## Author

**Nizam Chowdhury** · [GitHub](https://github.com/NizamChy) · [Email](mailto:nizam.chy.cs@gmail.com)
