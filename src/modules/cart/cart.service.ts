import type { Collections } from "../../db/collections";
import type { ProductsService } from "../products/products.service";

export const MAX_QUANTITY = 10;

export function cartService(cart: Collections["cart"], products: ProductsService) {
  // Name, picture and price come from the product itself, so they are never out of date.
  const list = async (uid: string) => {
    const lines = await cart.find({ ownerUid: uid }).sort({ addedAt: 1 }).toArray();
    const found = await products.findMany(lines.map((line) => line.productId!));
    const byId = new Map(found.map((product) => [product._id, product]));
    return lines.flatMap(({ productId, quantity }) => {
      const product = byId.get(productId!);
      return product ? [{ product, quantity: quantity ?? 1 }] : [];
    });
  };

  return {
    list,

    // Sets the amount, so sending the same request twice changes nothing.
    set: async (uid: string, productId: string, quantity: number) => {
      const product = await products.find(productId);
      await cart.updateOne(
        { _id: `${uid}:${product._id}` },
        { $set: { ownerUid: uid, productId: product._id, quantity }, $setOnInsert: { addedAt: new Date() } },
        { upsert: true },
      );
      return list(uid);
    },

    remove: async (uid: string, productId: string) => {
      await cart.deleteOne({ _id: `${uid}:${productId}` });
      return list(uid);
    },
  };
}

export type CartService = ReturnType<typeof cartService>;
