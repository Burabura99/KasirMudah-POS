import { Router } from "express";
import { db, productsTable, transactionsTable, transactionItemsTable } from "@workspace/db";
import { sql, desc, gte, lte, and, lt } from "drizzle-orm";

const router = Router();

const LOW_STOCK_THRESHOLD = 5;

router.get("/dashboard/summary", async (_req, res) => {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekStart = new Date(todayStart);
  weekStart.setDate(weekStart.getDate() - 6);

  const [todayStats] = await db
    .select({
      revenue: sql<string>`COALESCE(SUM(${transactionsTable.total}), 0)`,
      profit: sql<string>`COALESCE(SUM(${transactionsTable.profit}), 0)`,
      transactions: sql<string>`COUNT(*)`,
    })
    .from(transactionsTable)
    .where(gte(transactionsTable.createdAt, todayStart));

  const [weekStats] = await db
    .select({
      revenue: sql<string>`COALESCE(SUM(${transactionsTable.total}), 0)`,
      profit: sql<string>`COALESCE(SUM(${transactionsTable.profit}), 0)`,
      transactions: sql<string>`COUNT(*)`,
    })
    .from(transactionsTable)
    .where(gte(transactionsTable.createdAt, weekStart));

  const [productCounts] = await db
    .select({
      total: sql<string>`COUNT(*)`,
      lowStock: sql<string>`COUNT(*) FILTER (WHERE ${productsTable.stock} <= ${LOW_STOCK_THRESHOLD} AND ${productsTable.stock} > 0)`,
    })
    .from(productsTable);

  res.json({
    todayRevenue: parseFloat(todayStats.revenue),
    todayProfit: parseFloat(todayStats.profit),
    todayTransactions: parseInt(todayStats.transactions),
    weekRevenue: parseFloat(weekStats.revenue),
    weekProfit: parseFloat(weekStats.profit),
    weekTransactions: parseInt(weekStats.transactions),
    totalProducts: parseInt(productCounts.total),
    lowStockCount: parseInt(productCounts.lowStock),
  });
});

router.get("/dashboard/top-products", async (req, res) => {
  const limit = req.query.limit ? parseInt(String(req.query.limit)) : 5;
  const period = req.query.period as string | undefined;

  let dateFilter: Date | undefined;
  const now = new Date();
  if (period === "today") {
    dateFilter = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (period === "week") {
    dateFilter = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
  } else if (period === "month") {
    dateFilter = new Date(now.getFullYear(), now.getMonth(), 1);
  }

  let query = db
    .select({
      productId: transactionItemsTable.productId,
      productName: transactionItemsTable.productName,
      totalQuantity: sql<string>`SUM(${transactionItemsTable.quantity})`,
      totalRevenue: sql<string>`SUM(${transactionItemsTable.subtotal})`,
      totalProfit: sql<string>`SUM(${transactionItemsTable.profit})`,
    })
    .from(transactionItemsTable)
    .$dynamic();

  if (dateFilter) {
    query = query.leftJoin(transactionsTable, sql`${transactionItemsTable.transactionId} = ${transactionsTable.id}`)
      .where(gte(transactionsTable.createdAt, dateFilter));
  }

  const results = await query
    .groupBy(transactionItemsTable.productId, transactionItemsTable.productName)
    .orderBy(desc(sql`SUM(${transactionItemsTable.quantity})`))
    .limit(limit);

  res.json(results.map((r) => ({
    productId: r.productId,
    productName: r.productName,
    totalQuantity: parseInt(r.totalQuantity),
    totalRevenue: parseFloat(r.totalRevenue),
    totalProfit: parseFloat(r.totalProfit),
  })));
});

router.get("/dashboard/revenue-trend", async (_req, res) => {
  const days = 7;
  const now = new Date();
  const startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1));

  const results = await db
    .select({
      date: sql<string>`DATE(${transactionsTable.createdAt})`,
      revenue: sql<string>`COALESCE(SUM(${transactionsTable.total}), 0)`,
      profit: sql<string>`COALESCE(SUM(${transactionsTable.profit}), 0)`,
      transactions: sql<string>`COUNT(*)`,
    })
    .from(transactionsTable)
    .where(gte(transactionsTable.createdAt, startDate))
    .groupBy(sql`DATE(${transactionsTable.createdAt})`)
    .orderBy(sql`DATE(${transactionsTable.createdAt})`);

  const dateMap = new Map(results.map((r) => [r.date, r]));
  const trend = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(startDate);
    d.setDate(d.getDate() + i);
    const dateStr = d.toISOString().split("T")[0];
    const row = dateMap.get(dateStr);
    trend.push({
      date: dateStr,
      revenue: row ? parseFloat(row.revenue) : 0,
      profit: row ? parseFloat(row.profit) : 0,
      transactions: row ? parseInt(row.transactions) : 0,
    });
  }

  res.json(trend);
});

router.get("/dashboard/low-stock", async (_req, res) => {
  const products = await db
    .select()
    .from(productsTable)
    .where(
      sql`${productsTable.stock} <= ${LOW_STOCK_THRESHOLD}`
    )
    .orderBy(productsTable.stock);

  res.json(products.map((p) => ({
    id: p.id,
    name: p.name,
    price: parseFloat(p.price),
    cost: parseFloat(p.cost),
    stock: p.stock,
    createdAt: p.createdAt.toISOString(),
  })));
});

export default router;
