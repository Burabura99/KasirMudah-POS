import { Router } from "express";
import { db, productsTable } from "@workspace/db";
import { eq, ilike } from "drizzle-orm";
import {
  CreateProductBody,
  UpdateProductBody,
  GetProductParams,
  UpdateProductParams,
  DeleteProductParams,
  ListProductsQueryParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/products", async (req, res) => {
  const parsed = ListProductsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { search } = parsed.data;
  let products;
  if (search) {
    products = await db.select().from(productsTable).where(ilike(productsTable.name, `%${search}%`));
  } else {
    products = await db.select().from(productsTable);
  }
  res.json(products.map(serializeProduct));
});

router.post("/products", async (req, res) => {
  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [product] = await db.insert(productsTable).values({
    name: parsed.data.name,
    price: String(parsed.data.price),
    cost: String(parsed.data.cost),
    stock: parsed.data.stock,
  }).returning();
  res.status(201).json(serializeProduct(product));
});

router.get("/products/:id", async (req, res) => {
  const parsed = GetProductParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, parsed.data.id));
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  res.json(serializeProduct(product));
});

router.put("/products/:id", async (req, res) => {
  const paramsParsed = UpdateProductParams.safeParse(req.params);
  if (!paramsParsed.success) {
    res.status(400).json({ error: paramsParsed.error.message });
    return;
  }
  const bodyParsed = UpdateProductBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.message });
    return;
  }
  const updateData: Record<string, unknown> = {};
  if (bodyParsed.data.name !== undefined) updateData.name = bodyParsed.data.name;
  if (bodyParsed.data.price !== undefined) updateData.price = String(bodyParsed.data.price);
  if (bodyParsed.data.cost !== undefined) updateData.cost = String(bodyParsed.data.cost);
  if (bodyParsed.data.stock !== undefined) updateData.stock = bodyParsed.data.stock;

  const [product] = await db.update(productsTable).set(updateData).where(eq(productsTable.id, paramsParsed.data.id)).returning();
  if (!product) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  res.json(serializeProduct(product));
});

router.delete("/products/:id", async (req, res) => {
  const parsed = DeleteProductParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [deleted] = await db.delete(productsTable).where(eq(productsTable.id, parsed.data.id)).returning();
  if (!deleted) {
    res.status(404).json({ error: "Product not found" });
    return;
  }
  res.json({ success: true });
});

function serializeProduct(p: typeof productsTable.$inferSelect) {
  return {
    id: p.id,
    name: p.name,
    price: parseFloat(p.price),
    cost: parseFloat(p.cost),
    stock: p.stock,
    createdAt: p.createdAt.toISOString(),
  };
}

export default router;
