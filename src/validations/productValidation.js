import { z } from "zod";

export const createProductSchema = z.object({
    name: z.string().min(2, "Product name must be at least 2 characters"),
    description: z.string().min(5, "Description must be at least 5 characters"),
    price: z.coerce.number().positive("Price must be a positive number"),
    stock: z.coerce.number().int().nonnegative("Stock cannot be negative"),
    category: z.string().min(1, "Please select a category"),
    image: z.string().url("Must be a valid image URL").or(z.literal("")).optional(),
});

