import { Router } from "express";
import { db, productsTable, transactionsTable, transactionItemsTable } from "@workspace/db";
import { eq, desc, sql, gte, inArray } from "drizzle-orm";
import {
  CreateTransactionBody,
  GetTransactionParams,
  ListTransactionsQueryParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/transactions", async (req, res) => {
  const parsed = ListTransactionsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { limit = 50, offset = 0 } = parsed.data;
  const transactions = await db
    .select()
    .from(transactionsTable)
    .orderBy(desc(transactionsTable.createdAt))
    .limit(limit)
    .offset(offset);
  res.json(transactions.map(serializeTransaction));
});

router.post("/transactions", async (req, res) => {
  const parsed = CreateTransactionBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { paymentMethod, items } = parsed.data;

  const productIds = items.map((i) => i.productId);
  const products = await db.select().from(productsTable).where(
    inArray(productsTable.id, productIds)
  );
  const productMap = new Map(products.map((p) => [p.id, p]));

  let totalAmount = 0;
  let totalProfit = 0;
  const itemDetails: Array<{
    productId: number;
    productName: string;
    quantity: number;
    price: number;
    cost: number;
    subtotal: number;
    profit: number;
  }> = [];

  for (const item of items) {
    const product = productMap.get(item.productId);
    if (!product) {
      res.status(400).json({ error: `Product ${item.productId} not found` });
      return;
    }
    if (product.stock < item.quantity) {
      res.status(400).json({ error: `Insufficient stock for ${product.name}` });
      return;
    }
    const price = parseFloat(product.price);
    const cost = parseFloat(product.cost);
    const subtotal = price * item.quantity;
    const itemProfit = (price - cost) * item.quantity;
    totalAmount += subtotal;
    totalProfit += itemProfit;
    itemDetails.push({
      productId: product.id,
      productName: product.name,
      quantity: item.quantity,
      price,
      cost,
      subtotal,
      profit: itemProfit,
    });
  }

  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);

  const [transaction] = await db.insert(transactionsTable).values({
    total: String(totalAmount),
    profit: String(totalProfit),
    paymentMethod,
    itemCount,
  }).returning();

  await db.insert(transactionItemsTable).values(
    itemDetails.map((item) => ({
      transactionId: transaction.id,
      productId: item.productId,
      productName: item.productName,
      quantity: item.quantity,
      price: String(item.price),
      cost: String(item.cost),
      subtotal: String(item.subtotal),
      profit: String(item.profit),
    }))
  );

  for (const item of items) {
    await db.update(productsTable)
      .set({ stock: sql`${productsTable.stock} - ${item.quantity}` })
      .where(eq(productsTable.id, item.productId));
  }

  res.status(201).json(serializeTransaction(transaction));
});

router.get("/transactions/:id", async (req, res) => {
  const parsed = GetTransactionParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [transaction] = await db.select().from(transactionsTable).where(eq(transactionsTable.id, parsed.data.id));
  if (!transaction) {
    res.status(404).json({ error: "Transaction not found" });
    return;
  }
  const items = await db.select().from(transactionItemsTable).where(eq(transactionItemsTable.transactionId, transaction.id));
  res.json({
    ...serializeTransaction(transaction),
    items: items.map(serializeTransactionItem),
  });
});

router.put("/transactions/:id", async (req, res) => {
  const idParsed = GetTransactionParams.safeParse(req.params);
  if (!idParsed.success) {
    res.status(400).json({ error: idParsed.error.message });
    return;
  }
  const txId = idParsed.data.id;

  const [existing] = await db.select().from(transactionsTable).where(eq(transactionsTable.id, txId));
  if (!existing) {
    res.status(404).json({ error: "Transaction not found" });
    return;
  }

  const { paymentMethod, note, items } = req.body as {
    paymentMethod?: string;
    note?: string | null;
    items?: Array<{ productId: number; quantity: number }>;
  };

  const updateData: Record<string, unknown> = {
    isEdited: 1,
    editedAt: new Date(),
  };
  if (paymentMethod !== undefined) updateData.paymentMethod = paymentMethod;
  if (note !== undefined) updateData.note = note;

  if (items && items.length > 0) {
    const oldItems = await db.select().from(transactionItemsTable).where(eq(transactionItemsTable.transactionId, txId));

    // Restore old stock
    for (const oldItem of oldItems) {
      await db.update(productsTable)
        .set({ stock: sql`${productsTable.stock} + ${oldItem.quantity}` })
        .where(eq(productsTable.id, oldItem.productId));
    }

    // Fetch products for new items
    const productIds = items.map((i) => i.productId);
    const products = await db.select().from(productsTable).where(inArray(productsTable.id, productIds));
    const productMap = new Map(products.map((p) => [p.id, p]));

    let totalAmount = 0;
    let totalProfit = 0;
    const itemDetails: Array<{
      productId: number;
      productName: string;
      quantity: number;
      price: number;
      cost: number;
      subtotal: number;
      profit: number;
    }> = [];

    for (const item of items) {
      const product = productMap.get(item.productId);
      if (!product) {
        res.status(400).json({ error: `Product ${item.productId} not found` });
        return;
      }
      if (product.stock < item.quantity) {
        res.status(400).json({ error: `Insufficient stock for ${product.name}` });
        return;
      }
      const price = parseFloat(product.price);
      const cost = parseFloat(product.cost);
      const subtotal = price * item.quantity;
      const itemProfit = (price - cost) * item.quantity;
      totalAmount += subtotal;
      totalProfit += itemProfit;
      itemDetails.push({ productId: product.id, productName: product.name, quantity: item.quantity, price, cost, subtotal, profit: itemProfit });
    }

    const itemCount = items.reduce((s, i) => s + i.quantity, 0);
    updateData.total = String(totalAmount);
    updateData.profit = String(totalProfit);
    updateData.itemCount = itemCount;

    // Delete old items and insert new ones
    await db.delete(transactionItemsTable).where(eq(transactionItemsTable.transactionId, txId));
    await db.insert(transactionItemsTable).values(
      itemDetails.map((item) => ({
        transactionId: txId,
        productId: item.productId,
        productName: item.productName,
        quantity: item.quantity,
        price: String(item.price),
        cost: String(item.cost),
        subtotal: String(item.subtotal),
        profit: String(item.profit),
      }))
    );

    // Apply new stock deductions
    for (const item of items) {
      await db.update(productsTable)
        .set({ stock: sql`${productsTable.stock} - ${item.quantity}` })
        .where(eq(productsTable.id, item.productId));
    }
  }

  const [updated] = await db.update(transactionsTable).set(updateData).where(eq(transactionsTable.id, txId)).returning();
  const newItems = await db.select().from(transactionItemsTable).where(eq(transactionItemsTable.transactionId, txId));

  res.json({ ...serializeTransaction(updated), items: newItems.map(serializeTransactionItem) });
});

function serializeTransaction(t: typeof transactionsTable.$inferSelect) {
  return {
    id: t.id,
    total: parseFloat(t.total),
    profit: parseFloat(t.profit),
    paymentMethod: t.paymentMethod,
    itemCount: t.itemCount,
    isEdited: t.isEdited === 1,
    editedAt: t.editedAt ? t.editedAt.toISOString() : null,
    note: t.note ?? null,
    createdAt: t.createdAt.toISOString(),
  };
}

function serializeTransactionItem(i: typeof transactionItemsTable.$inferSelect) {
  return {
    productId: i.productId,
    productName: i.productName,
    quantity: i.quantity,
    price: parseFloat(i.price),
    cost: parseFloat(i.cost),
    subtotal: parseFloat(i.subtotal),
    profit: parseFloat(i.profit),
  };
}

export default router;
