# KasirMudah

## Overview

KasirMudah is a full-stack Point of Sale (POS) web application for small Indonesian businesses (UMKM). It provides fast transaction recording, product management, inventory tracking, and sales analytics.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite + TailwindCSS + shadcn/ui + Recharts

## Artifacts

- `artifacts/kasirmudah` — React+Vite frontend (preview at `/`)
- `artifacts/api-server` — Express API backend (at `/api`)

## Key Features

- **POS System** (`/`): Product grid, cart, checkout with payment method selection
- **Dashboard** (`/dashboard`): Revenue today/week, profit, top products, revenue trend chart, low stock alerts
- **Products** (`/products`): Add, edit, delete products with name, price, cost, stock
- **History** (`/history`): Transaction list with detail view, period filter (Today/Week/All Time), search, edit modal with "Edited" badge, notes, and full item quantity editing with stock reconciliation

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Data Model

- **products** — id, name, price, cost, stock, created_at
- **transactions** — id, total, profit, payment_method, item_count, is_edited (0/1), edited_at, note, created_at
- **transaction_items** — id, transaction_id, product_id, product_name, quantity, price, cost, subtotal, profit

## Business Logic

- Stock auto-decreases on checkout
- Low stock threshold: 5 units
- Profit = (price - cost) × quantity per item
- Currency formatted as Indonesian Rupiah (Rp X.XXX)
- Payment methods: cash, transfer, ewallet
