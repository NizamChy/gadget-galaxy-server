import type { Collection, Document, MongoClient } from "mongodb";
import type { CartDoc, LimitDoc, ProductDoc, UserDoc } from "./types";

export interface Collections {
  products: Collection<ProductDoc>;
  cart: Collection<CartDoc>;
  users: Collection<UserDoc>;
  limits: Collection<LimitDoc>;
}

type Env = Record<string, string | undefined>;

// Where the data lives, decided by environment variables.
export function connectionUri(env: Env): string {
  if (env.MONGODB_URI) return env.MONGODB_URI;
  if (!env.DB_USER || !env.DB_PASS) throw new Error("Set MONGODB_URI, or DB_USER and DB_PASS");
  return `mongodb+srv://${encodeURIComponent(env.DB_USER)}:${encodeURIComponent(env.DB_PASS)}@cluster0.9s9fb7y.mongodb.net/?retryWrites=true&w=majority`;
}

// DB_NAME set: one database for the whole app. Unset: the original two.
export function collections(client: MongoClient, env: Env): Collections {
  const name = env.DB_NAME;
  const at = <T extends Document>(db: string, collection: string) => client.db(db).collection<T>(collection);
  return {
    products: name ? at(name, "products") : at("productDB", "product"),
    cart: name ? at(name, "cart") : at("cartItemDB", "mycart"),
    users: name ? at(name, "users") : at("productDB", "user"),
    limits: name ? at(name, "ratelimits") : at("productDB", "ratelimits"),
  };
}
