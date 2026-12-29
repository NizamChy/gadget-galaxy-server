import { Router } from "express";
import { parse } from "../../lib/http";
import type { Guards } from "../../middleware/auth";
import { MINUTE, type Limit } from "../../middleware/rateLimit";
import { productSchema } from "./products.schema";
import type { ProductsService } from "./products.service";

export function productsRoutes(products: ProductsService, { auth, admin }: Guards, limit: Limit) {
  const router = Router();
  const write = [auth, admin, limit("products", 60, MINUTE)];

  router.get("/", async (req, res) => {
    const { brand } = req.query;
    res.send(await products.list(typeof brand === "string" ? brand : undefined));
  });
  router.get("/:id", async (req, res) => {
    res.send(await products.find(req.params.id));
  });
  router.post("/", ...write, async (req, res) => {
    res.status(201).send(await products.create(parse(productSchema, req.body)));
  });
  router.put("/:id", ...write, async (req, res) => {
    res.send(await products.update(String(req.params.id), parse(productSchema, req.body)));
  });
  router.delete("/:id", ...write, async (req, res) => {
    await products.remove(String(req.params.id));
    res.status(204).end();
  });
  return router;
}
