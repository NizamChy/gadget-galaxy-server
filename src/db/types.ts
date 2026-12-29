import type { ObjectId } from "mongodb";

export interface ProductDoc {
  _id?: ObjectId;
  name: string;
  image: string;
  brand: string;
  type: string;
  // The first products were saved with text here, new ones with numbers.
  price: number | string;
  rating: number | string;
  description: string;
}

export interface CartDoc {
  // "<uid>:<productId>", so one person has one line per product.
  // Items from before carts were personal have a plain product id and no owner.
  _id: string;
  ownerUid?: string;
  productId?: string;
  quantity?: number;
  addedAt?: Date;
}

export interface UserDoc {
  _id?: ObjectId;
  email: string;
  uid?: string;
  createdAt: Date | string;
}

export interface LimitDoc {
  _id: string;
  count: number;
  expiresAt: Date;
}
