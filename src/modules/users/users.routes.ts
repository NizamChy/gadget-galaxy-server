import { Router } from "express";
import type { Collections } from "../../db/collections";
import { currentUser, type Guards } from "../../middleware/auth";

export function usersRoutes(users: Collections["users"], { auth, admin, isAdmin }: Guards) {
  const router = Router();

  // Called after signing in; the first call records the account.
  router.get("/me", auth, async (req, res) => {
    const user = currentUser(req);
    await users.updateOne(
      { email: user.email },
      { $set: { uid: user.uid }, $setOnInsert: { createdAt: new Date() } },
      { upsert: true },
    );
    res.send({ email: user.email, isAdmin: isAdmin(user) });
  });

  router.get("/users", auth, admin, async (_req, res) => {
    const list = await users.find().sort({ _id: -1 }).toArray();
    res.send(list.map(({ _id, email, createdAt }) => ({ _id, email, createdAt })));
  });
  return router;
}
