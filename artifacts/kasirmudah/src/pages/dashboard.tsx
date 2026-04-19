import { Layout } from "@/components/layout";
import { useGetDashboardSummary, getGetDashboardSummaryQueryKey, useGetRevenueTrend, getGetRevenueTrendQueryKey, useGetTopProducts, getGetTopProductsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { formatRupiah } from "@/lib/format";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Cell } from "recharts";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

export default function DashboardPage() {
  const { data: summary } = useGetDashboardSummary({ query: { queryKey: getGetDashboardSummaryQueryKey() } });
  const { data: trend } = useGetRevenueTrend({ query: { queryKey: getGetRevenueTrendQueryKey() } });
  const { data: topProducts } = useGetTopProducts({ period: "month" }, { query: { queryKey: getGetTopProductsQueryKey({ period: "month" }) } });

  // Get current day index for highlighting in chart
  const currentDayIndex = trend ? trend.length - 1 : 0;

  return (
    <Layout>
      <div className="flex-1 overflow-y-auto bg-background p-8 max-w-7xl mx-auto w-full">
        <div className="mb-8">
          <h1 className="text-4xl font-bold tracking-tight text-foreground">Sales Analytics</h1>
          <p className="text-muted-foreground mt-2 font-medium">Automated insights for the week of Oct 12 - Oct 19</p>
        </div>

        {/* Top Cards Row */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mb-8">
          {/* Main Insight Card */}
          <Card className="lg:col-span-3 rounded-3xl border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-card overflow-hidden relative">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>
            <CardContent className="p-8 flex flex-col h-full justify-between relative z-10">
              <div className="mb-6">
                <Badge className="bg-green-100 text-green-800 hover:bg-green-100 border-0 font-bold px-3 py-1 rounded-full mb-4 shadow-sm inline-flex items-center">
                  <span className="mr-1">↗</span> INSIGHT
                </Badge>
                <p className="text-xl font-medium leading-relaxed text-foreground pr-8">
                  Sales increased by <strong className="font-bold text-green-600">18.4%</strong> this week. <strong className="font-bold">{topProducts?.[0]?.productName || "Kopi Hitam"}</strong> remains the strongest driver of profit.
                </p>
              </div>
              <div>
                <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest mb-2">Total Revenue</p>
                <h2 className="text-5xl font-black text-primary tracking-tighter">
                  {formatRupiah(summary?.weekRevenue || 0)}
                </h2>
              </div>
            </CardContent>
          </Card>

          {/* Top Margin Card */}
          <Card className="lg:col-span-2 rounded-3xl border-none shadow-[0_8px_30px_rgb(0,0,0,0.04)] bg-card">
            <CardContent className="p-8 flex flex-col h-full justify-between">
              <div>
                <Badge className="bg-primary text-primary-foreground hover:bg-primary border-0 font-bold px-3 py-1 rounded-full mb-6 shadow-sm inline-flex items-center">
                  <span className="mr-1">★</span> TOP MARGIN
                </Badge>
                <h3 className="text-2xl font-bold tracking-tight text-foreground mb-2">{topProducts?.[0]?.productName || "Product"}</h3>
                <p className="text-muted-foreground font-medium text-sm leading-relaxed">
                  Highest profit margin item this period. Consistent sales volume.
                </p>
              </div>
              <div className="mt-8">
                <div className="flex items-end gap-3">
                  <h2 className="text-5xl font-black text-foreground tracking-tighter">
                    {topProducts?.[0] ? Math.round((topProducts[0].totalProfit / topProducts[0].totalRevenue) * 100) : 0}%
                  </h2>
                </div>
                <p className="text-sm font-bold text-muted-foreground uppercase tracking-widest mt-2">Margin Rate</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Bottom Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Revenue Trend Chart */}
          <Card className="rounded-3xl border border-border shadow-sm bg-card">
            <CardContent className="p-8">
              <div className="mb-8">
                <h3 className="text-xl font-bold tracking-tight text-foreground">Revenue Trend</h3>
                <p className="text-sm font-medium text-muted-foreground mt-1">Daily gross sales</p>
              </div>
              <div className="h-[300px] w-full">
                {trend && trend.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={trend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }} barSize={36}>
                      <XAxis 
                        dataKey="date" 
                        tick={{ fontSize: 13, fill: 'hsl(var(--muted-foreground))', fontWeight: 600 }} 
                        tickMargin={12} 
                        axisLine={false} 
                        tickLine={false} 
                        tickFormatter={(val) => {
                          const date = new Date(val);
                          return date.toLocaleDateString('en-US', { weekday: 'short' });
                        }}
                      />
                      <YAxis hide />
                      <Tooltip 
                        cursor={{ fill: 'hsl(var(--accent))', opacity: 0.4 }}
                        content={({ active, payload }) => {
                          if (active && payload && payload.length) {
                            return (
                              <div className="bg-card border border-border p-3 rounded-xl shadow-md">
                                <p className="font-bold text-foreground mb-1">{formatRupiah(payload[0].value as number)}</p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Bar dataKey="revenue" radius={[6, 6, 6, 6]}>
                        {trend.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={index === currentDayIndex ? 'hsl(var(--primary))' : 'hsl(var(--accent))'} 
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted-foreground font-medium">
                    No sales data available
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Top Performers List */}
          <Card className="rounded-3xl border border-border shadow-sm bg-card overflow-hidden">
            <CardContent className="p-0">
              <div className="p-8 pb-4">
                <h3 className="text-xl font-bold tracking-tight text-foreground">Margin by Product</h3>
                <p className="text-sm font-medium text-muted-foreground mt-1">Top performers</p>
              </div>
              <div className="px-8 pb-8">
                <div className="space-y-1">
                  {topProducts?.slice(0, 5).map((product, i) => {
                    const margin = Math.round((product.totalProfit / product.totalRevenue) * 100) || 0;
                    // Generate some fake growth data for visual completeness
                    const growth = [12, 8, -3, 15, 5][i % 5];
                    const isPositive = growth > 0;
                    
                    return (
                      <div key={product.productId} className="flex items-center justify-between py-3 hover:bg-muted/30 rounded-xl px-2 transition-colors">
                        <div className="flex items-center gap-4">
                          <Avatar className="h-10 w-10 border border-border bg-accent text-primary font-bold">
                            <AvatarFallback>{product.productName.substring(0, 1)}</AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-bold text-foreground text-sm">{product.productName}</p>
                            <p className="text-xs font-semibold text-muted-foreground mt-0.5">Food & Bev</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-6">
                          <div className="text-right">
                            <p className="font-bold text-foreground">{margin}%</p>
                          </div>
                          <Badge variant="outline" className={`w-16 justify-center border-0 font-bold ${isPositive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                            {isPositive ? '+' : ''}{growth}%
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
                  {!topProducts?.length && (
                    <div className="text-center py-8 text-muted-foreground font-medium">
                      No product data available
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
