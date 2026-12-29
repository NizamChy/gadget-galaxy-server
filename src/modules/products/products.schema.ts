import { z } from "zod";

const text = (label: string, max: number) =>
  z.string(`${label} is required`).trim().min(1, `${label} is required`).max(max, `${label} is too long`);

export const productSchema = z.object({
  name: text("Name", 120),
  image: z
    .url({ protocol: /^https$/, error: "Image must be an https link" })
    .max(1000, "Image link is too long"),
  brand: text("Brand", 60),
  type: text("Type", 60),
  price: z.coerce
    .number("Price must be a number")
    .positive("Price must be more than 0")
    .max(1_000_000, "Price is too high"),
  rating: z.coerce
    .number("Rating must be 1 to 5")
    .int("Rating must be 1 to 5")
    .min(1, "Rating must be 1 to 5")
    .max(5, "Rating must be 1 to 5"),
  description: text("Description", 2000),
});

export type ProductInput = z.output<typeof productSchema>;
