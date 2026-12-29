import cors from "cors";
import express from "express";
import { ALLOWED_ORIGINS } from "./config/env";
import type { Collections } from "./db/collections";
import type { VerifyToken } from "./lib/auth";
import { authMiddleware } from "./middleware/auth";
import { errorHandler, notFound } from "./middleware/errors";
import { rateLimiter } from "./middleware/rateLimit";
import { cartRoutes } from "./modules/cart/cart.routes";
import { cartService } from "./modules/cart/cart.service";
import { healthRoutes } from "./modules/health/health.routes";
import { productsRoutes } from "./modules/products/products.routes";
import { productsService } from "./modules/products/products.service";
import { usersRoutes } from "./modules/users/users.routes";

export interface Dependencies extends Collections {
  ping: () => Promise<unknown>;
  verifyToken: VerifyToken;
  adminEmails: string[];
}

export function createApp(deps: Dependencies) {
  const guards = authMiddleware(deps.verifyToken, deps.adminEmails);
  const limit = rateLimiter(deps.limits);
  const products = productsService(deps);

  const app = express();
  app.use(cors({ origin: ALLOWED_ORIGINS }));
  app.use(express.json({ limit: "100kb" }));

  app.use(healthRoutes(deps.ping));
  // Two addresses, because the first version of the site used both.
  app.use(["/product", "/products"], productsRoutes(products, guards, limit));
  app.use("/mycart", cartRoutes(cartService(deps.cart, products), guards, limit));
  app.use(usersRoutes(deps.users, guards));

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
