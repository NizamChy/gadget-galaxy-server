import { Router } from "express";
import { z } from "zod";
import { parse } from "../../lib/http";
import { currentUser, type Guards } from "../../middleware/auth";
import { MINUTE, type Limit } from "../../middleware/rateLimit";
import { MAX_QUANTITY, type CartService } from "./cart.service";

const message = `Quantity must be 1 to ${MAX_QUANTITY}`;
const quantitySchema = z.object({
  quantity: z.number(message).int(message).min(1, message).max(MAX_QUANTITY, message),
});

export function cartRoutes(cart: CartService, { auth }: Guards, limit: Limit) {
  const router = Router();
  const write = [auth, limit("cart", 120, MINUTE)];

  router.get("/", auth, async (req, res) => {
    res.send(await cart.list(currentUser(req).uid));
  });
  router.put("/:productId", ...write, async (req, res) => {
    const { quantity } = parse(quantitySchema, req.body);
    res.send(await cart.set(currentUser(req).uid, String(req.params.productId), quantity));
  });
  router.delete("/:productId", ...write, async (req, res) => {
    res.send(await cart.remove(currentUser(req).uid, String(req.params.productId)));
  });
  return router;
}
