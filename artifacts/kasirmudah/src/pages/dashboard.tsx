import { Layout } from "@/components/layout";
import { useGetDashboardSummary, getGetDashboardSummaryQueryKey, useGetRevenueTrend, getGetRevenueTrendQueryKey, useGetTopProducts, getGetTopProductsQueryKey, useGetLowStockProducts, getGetLowStockProductsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatRupiah } from "@/lib/format";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertCircle, TrendingUp, Package, ShoppingCart, DollarSign } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

export default function DashboardPage() {
  const { data: summary } = useGetDashboardSummary({ query: { queryKey: getGetDashboardSummaryQueryKey() } });
  const { data: trend } = useGetRevenueTrend({ query: { queryKey: getGetRevenueTrendQueryKey() } });
  const { data: topProducts } = useGetTopProducts({ period: "month" }, { query: { queryKey: getGetTopProductsQueryKey({ period: "month" }) } });
  const { data: lowStock } = useGetLowStockProducts({ query: { queryKey: getGetLowStockProductsQueryKey() } });

  return (
    <Layout>
      <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-muted/30">
        <div className="mb-8">
          <h2 className="text-2xl font-bold tracking-tight">Dashboard</h2>
          <p className="text-muted-foreground">Ringkasan performa bisnis Anda hari ini.</p>
        </div>

        {summary?.lowStockCount ? (
          <Alert variant="destructive" className="mb-8 bg-destructive/10 border-destructive/20 text-destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Perhatian</AlertTitle>
            <AlertDescription>
              Ada {summary.lowStockCount} produk yang stoknya menipis. Cek daftar produk untuk restok.
            </AlertDescription>
          </Alert>
        ) : null}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Pendapatan Hari Ini</p>
                  <h3 className="text-2xl font-bold text-foreground">
                    {formatRupiah(summary?.todayRevenue || 0)}
                  </h3>
                </div>
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center text-primary">
                  <DollarSign className="w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Keuntungan Hari Ini</p>
                  <h3 className="text-2xl font-bold text-primary">
                    {formatRupiah(summary?.todayProfit || 0)}
                  </h3>
                </div>
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center text-primary">
                  <TrendingUp className="w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Transaksi Hari Ini</p>
                  <h3 className="text-2xl font-bold text-foreground">
                    {summary?.todayTransactions || 0}
                  </h3>
                </div>
                <div className="w-12 h-12 bg-blue-500/10 rounded-full flex items-center justify-center text-blue-600">
                  <ShoppingCart className="w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1">Total Produk</p>
                  <h3 className="text-2xl font-bold text-foreground">
                    {summary?.totalProducts || 0}
                  </h3>
                </div>
                <div className="w-12 h-12 bg-orange-500/10 rounded-full flex items-center justify-center text-orange-600">
                  <Package className="w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <Card className="lg:col-span-2">
            <CardHeader>
              <CardTitle>Tren Pendapatan (7 Hari Terakhir)</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full">
                {trend && trend.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="date" tick={{ fontSize: 12 }} tickMargin={10} axisLine={false} tickLine={false} />
                      <YAxis tickFormatter={(value) => `Rp${value / 1000}k`} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip 
                        formatter={(value: number) => formatRupiah(value)}
                        labelClassName="font-bold mb-2"
                      />
                      <Area type="monotone" dataKey="revenue" stroke="hsl(var(--primary))" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                    Belum ada data pendapatan
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Produk Terlaris</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {topProducts?.map((product, i) => (
                  <div key={product.productId} className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-8 h-8 rounded bg-muted flex items-center justify-center font-bold text-muted-foreground text-sm">
                        {i + 1}
                      </div>
                      <div>
                        <p className="font-medium">{product.productName}</p>
                        <p className="text-sm text-muted-foreground">{product.totalQuantity} terjual</p>
                      </div>
                    </div>
                    <div className="font-bold text-primary">
                      {formatRupiah(product.totalRevenue)}
                    </div>
                  </div>
                ))}
                {!topProducts?.length && (
                  <div className="text-center py-8 text-muted-foreground">
                    Belum ada data penjualan
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
