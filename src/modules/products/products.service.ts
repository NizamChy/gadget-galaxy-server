import { ObjectId, type WithId } from "mongodb";
import type { Collections } from "../../db/collections";
import type { ProductDoc } from "../../db/types";
import { HttpError, toId } from "../../lib/http";
import type { ProductInput } from "./products.schema";

// The first products have numbers saved as text and stray spaces in names.
const publicProduct = (doc: WithId<ProductDoc>) => ({
  _id: String(doc._id),
  name: doc.name.trim(),
  image: doc.image,
  brand: doc.brand.trim(),
  type: doc.type.trim(),
  price: Number(doc.price) || 0,
  rating: Number(doc.rating) || 0,
  description: doc.description.trim(),
});

export type PublicProduct = ReturnType<typeof publicProduct>;

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function productsService({ products, cart }: Pick<Collections, "products" | "cart">) {
  const find = async (id: string) => {
    const doc = await products.findOne({ _id: toId(id) });
    if (!doc) throw new HttpError(404, "Product not found");
    return publicProduct(doc);
  };

  return {
    find,

    // Newest first. The brand matches whatever its capital letters.
    list: async (brand?: string) => {
      const query = brand ? { brand: { $regex: `^\\s*${escapeRegex(brand)}\\s*$`, $options: "i" } } : {};
      return (await products.find(query).sort({ _id: -1 }).toArray()).map(publicProduct);
    },

    findMany: async (ids: string[]) =>
      (await products.find({ _id: { $in: ids.map((id) => new ObjectId(id)) } }).toArray()).map(publicProduct),

    create: async (input: ProductInput) => {
      const { insertedId } = await products.insertOne({ ...input });
      return find(String(insertedId));
    },

    update: async (id: string, input: ProductInput) => {
      const { matchedCount } = await products.updateOne({ _id: toId(id) }, { $set: input });
      if (!matchedCount) throw new HttpError(404, "Product not found");
      return find(id);
    },

    remove: async (id: string) => {
      const { deletedCount } = await products.deleteOne({ _id: toId(id) });
      if (!deletedCount) throw new HttpError(404, "Product not found");
      await cart.deleteMany({ productId: id });
    },
  };
}

export type ProductsService = ReturnType<typeof productsService>;
