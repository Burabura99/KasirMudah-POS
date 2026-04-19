import { useState } from "react";
import { Layout } from "@/components/layout";
import {
  useListTransactions,
  getListTransactionsQueryKey,
  useGetTransaction,
  getGetTransactionQueryKey,
  useUpdateTransaction,
} from "@workspace/api-client-react";
import { formatRupiah } from "@/lib/format";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import {
  Clock,
  Pencil,
  Search,
  Receipt,
  TrendingUp,
  CalendarDays,
  CheckCircle2,
  Plus,
  Minus,
} from "lucide-react";
import { format, isToday, isThisWeek } from "date-fns";
import { id as localeId } from "date-fns/locale";
import { cn } from "@/lib/utils";

type PaymentMethod = "cash" | "transfer" | "ewallet";

const PAYMENT_LABELS: Record<string, string> = {
  cash: "Cash",
  transfer: "Transfer",
  ewallet: "E-Wallet",
};

const PAYMENT_COLORS: Record<string, string> = {
  cash: "bg-emerald-50 text-emerald-700 border-emerald-200",
  transfer: "bg-blue-50 text-blue-700 border-blue-200",
  ewallet: "bg-purple-50 text-purple-700 border-purple-200",
};

type FilterPeriod = "all" | "today" | "week";

export default function HistoryPage() {
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState<FilterPeriod>("all");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [editMode, setEditMode] = useState(false);
  const [editPayment, setEditPayment] = useState<PaymentMethod>("cash");
  const [editNote, setEditNote] = useState("");
  const [editItems, setEditItems] = useState<
    Array<{ productId: number; productName: string; quantity: number; price: number; cost: number }>
  >([]);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: transactions = [], isLoading } = useListTransactions(
    { limit: 200 },
    { query: { queryKey: getListTransactionsQueryKey({ limit: 200 }) } }
  );

  const { data: detail, isLoading: isDetailLoading } = useGetTransaction(
    selectedId!,
    { query: { queryKey: getGetTransactionQueryKey(selectedId!), enabled: selectedId !== null } }
  );

  const updateTx = useUpdateTransaction({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListTransactionsQueryKey({ limit: 200 }) });
        if (selectedId) queryClient.invalidateQueries({ queryKey: getGetTransactionQueryKey(selectedId) });
        toast({ title: "Transaction updated", description: "Changes saved successfully." });
        setEditMode(false);
      },
      onError: (err: unknown) => {
        const message = err instanceof Error ? err.message : "Something went wrong.";
        toast({ title: "Update failed", description: message, variant: "destructive" });
      },
    },
  });

  const filteredTransactions = transactions.filter((tx) => {
    const date = new Date(tx.createdAt);
    if (period === "today" && !isToday(date)) return false;
    if (period === "week" && !isThisWeek(date, { weekStartsOn: 1 })) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        String(tx.id).includes(q) ||
        tx.paymentMethod.toLowerCase().includes(q) ||
        formatRupiah(tx.total).toLowerCase().includes(q)
      );
    }
    return true;
  });

  const totalRevenue = filteredTransactions.reduce((s, tx) => s + tx.total, 0);
  const totalProfit = filteredTransactions.reduce((s, tx) => s + tx.profit, 0);

  const openDetail = (id: number) => {
    setSelectedId(id);
    setEditMode(false);
  };

  const startEdit = () => {
    if (!detail) return;
    setEditPayment(detail.paymentMethod as PaymentMethod);
    setEditNote(detail.note ?? "");
    setEditItems(
      detail.items.map((it) => ({
        productId: it.productId,
        productName: it.productName,
        quantity: it.quantity,
        price: it.price,
        cost: it.cost,
      }))
    );
    setEditMode(true);
  };

  const handleSave = () => {
    if (!selectedId) return;
    updateTx.mutate({
      id: selectedId,
      data: {
        paymentMethod: editPayment,
        note: editNote || null,
        items: editItems.map((it) => ({ productId: it.productId, quantity: it.quantity })),
      },
    });
  };

  const updateItemQty = (productId: number, delta: number) => {
    setEditItems((prev) =>
      prev.map((it) => {
        if (it.productId === productId) {
          const newQty = Math.max(1, it.quantity + delta);
          return { ...it, quantity: newQty };
        }
        return it;
      })
    );
  };

  const editSubtotal = editItems.reduce((s, it) => s + it.price * it.quantity, 0);

  return (
    <Layout>
      <div className="flex-1 overflow-y-auto bg-background">
        <div className="max-w-5xl mx-auto p-8">
          {/* Header */}
          <div className="mb-8 flex items-start justify-between">
            <div>
              <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase mb-1">Transaction Records</p>
              <h1 className="text-4xl font-bold tracking-tight text-foreground">History</h1>
            </div>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <Card className="rounded-2xl border-none shadow-[0_2px_12px_rgb(0,0,0,0.04)] bg-card">
              <CardContent className="p-5">
                <div className="flex items-center gap-2 mb-2">
                  <Receipt className="w-4 h-4 text-muted-foreground" />
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Transactions</span>
                </div>
                <p className="text-3xl font-bold text-foreground">{filteredTransactions.length}</p>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border-none shadow-[0_2px_12px_rgb(0,0,0,0.04)] bg-card">
              <CardContent className="p-5">
                <div className="flex items-center gap-2 mb-2">
                  <CalendarDays className="w-4 h-4 text-muted-foreground" />
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Revenue</span>
                </div>
                <p className="text-2xl font-bold text-foreground">{formatRupiah(totalRevenue)}</p>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border-none shadow-[0_2px_12px_rgb(0,0,0,0.04)] bg-card">
              <CardContent className="p-5">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="w-4 h-4 text-emerald-500" />
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Profit</span>
                </div>
                <p className="text-2xl font-bold text-emerald-600">{formatRupiah(totalProfit)}</p>
              </CardContent>
            </Card>
          </div>

          {/* Filters */}
          <div className="flex items-center gap-3 mb-6">
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search transactions..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 rounded-xl border-border bg-card text-sm h-10"
              />
            </div>
            <div className="flex items-center gap-2">
              {(["all", "today", "week"] as FilterPeriod[]).map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={cn(
                    "px-4 py-2 rounded-full text-sm font-semibold transition-all",
                    period === p
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "bg-card text-muted-foreground hover:bg-muted border border-border"
                  )}
                >
                  {p === "all" ? "All Time" : p === "today" ? "Today" : "This Week"}
                </button>
              ))}
            </div>
          </div>

          {/* Transaction List */}
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 rounded-2xl bg-muted animate-pulse" />
              ))}
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="text-center py-20">
              <Receipt className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-muted-foreground font-medium">No transactions found</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredTransactions.map((tx) => {
                const date = new Date(tx.createdAt);
                return (
                  <button
                    key={tx.id}
                    onClick={() => openDetail(tx.id)}
                    className="w-full text-left"
                  >
                    <Card className="rounded-2xl border-none shadow-[0_2px_12px_rgb(0,0,0,0.04)] bg-card hover:shadow-[0_4px_20px_rgb(0,0,0,0.08)] transition-all duration-200 cursor-pointer">
                      <CardContent className="p-5">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                              <Receipt className="w-5 h-5 text-primary" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-foreground text-sm">
                                  Transaction #{tx.id}
                                </span>
                                {tx.isEdited && (
                                  <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
                                    <Pencil className="w-3 h-3" />
                                    Edited
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-3 mt-0.5">
                                <span className="text-xs text-muted-foreground flex items-center gap-1">
                                  <Clock className="w-3 h-3" />
                                  {format(date, "d MMM yyyy, HH:mm", { locale: localeId })}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {tx.itemCount} item{tx.itemCount !== 1 ? "s" : ""}
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className={cn(
                              "text-xs font-semibold px-2.5 py-1 rounded-full border",
                              PAYMENT_COLORS[tx.paymentMethod] ?? "bg-gray-50 text-gray-700 border-gray-200"
                            )}>
                              {PAYMENT_LABELS[tx.paymentMethod] ?? tx.paymentMethod}
                            </span>
                            <div className="text-right">
                              <p className="font-bold text-foreground text-base">{formatRupiah(tx.total)}</p>
                              <p className="text-xs text-emerald-600 font-semibold">{formatRupiah(tx.profit)} profit</p>
                            </div>
                          </div>
                        </div>
                        {tx.note && (
                          <p className="mt-2 text-xs text-muted-foreground bg-muted rounded-lg px-3 py-2 italic">
                            "{tx.note}"
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Detail / Edit Dialog */}
      <Dialog
        open={selectedId !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedId(null);
            setEditMode(false);
          }
        }}
      >
        <DialogContent className="max-w-lg rounded-3xl border-none shadow-2xl p-0 overflow-hidden">
          {isDetailLoading || !detail ? (
            <div className="p-8 flex items-center justify-center">
              <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
            </div>
          ) : editMode ? (
            <>
              <DialogHeader className="px-6 pt-6 pb-4 bg-card">
                <DialogTitle className="text-lg font-bold flex items-center gap-2">
                  <Pencil className="w-5 h-5 text-primary" />
                  Edit Transaction #{detail.id}
                </DialogTitle>
              </DialogHeader>
              <div className="px-6 pb-4 space-y-5 max-h-[60vh] overflow-y-auto">
                {/* Payment Method */}
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wide block mb-2">
                    Payment Method
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(["cash", "transfer", "ewallet"] as PaymentMethod[]).map((pm) => (
                      <button
                        key={pm}
                        onClick={() => setEditPayment(pm)}
                        className={cn(
                          "py-2.5 rounded-xl text-sm font-semibold border transition-all",
                          editPayment === pm
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-card text-muted-foreground border-border hover:bg-muted"
                        )}
                      >
                        {PAYMENT_LABELS[pm]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Items */}
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wide block mb-2">
                    Items
                  </label>
                  <div className="space-y-2">
                    {editItems.map((item) => (
                      <div key={item.productId} className="flex items-center justify-between bg-muted rounded-xl px-4 py-3">
                        <div>
                          <p className="text-sm font-semibold text-foreground">{item.productName}</p>
                          <p className="text-xs text-muted-foreground">{formatRupiah(item.price)} each</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => updateItemQty(item.productId, -1)}
                            className="w-7 h-7 rounded-full bg-card border border-border flex items-center justify-center hover:bg-muted transition-colors"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-6 text-center text-sm font-bold">{item.quantity}</span>
                          <button
                            onClick={() => updateItemQty(item.productId, 1)}
                            className="w-7 h-7 rounded-full bg-card border border-border flex items-center justify-center hover:bg-muted transition-colors"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 flex justify-between text-sm font-semibold text-foreground bg-muted rounded-xl px-4 py-3">
                    <span>New Total</span>
                    <span>{formatRupiah(editSubtotal)}</span>
                  </div>
                </div>

                {/* Note */}
                <div>
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wide block mb-2">
                    Note (optional)
                  </label>
                  <Textarea
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    placeholder="Add a note about this edit..."
                    className="rounded-xl border-border text-sm resize-none h-20"
                  />
                </div>
              </div>
              <DialogFooter className="px-6 pb-6 flex gap-2">
                <Button variant="outline" onClick={() => setEditMode(false)} className="flex-1 rounded-xl">
                  Cancel
                </Button>
                <Button
                  onClick={handleSave}
                  disabled={updateTx.isPending}
                  className="flex-1 rounded-xl bg-primary text-primary-foreground font-bold"
                >
                  {updateTx.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader className="px-6 pt-6 pb-4 bg-card">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground font-semibold uppercase tracking-wide">TICKET #</p>
                    <DialogTitle className="text-2xl font-bold text-foreground mt-0.5">
                      {detail.id.toString().padStart(4, "0")}
                    </DialogTitle>
                  </div>
                  <div className="flex items-center gap-2">
                    {detail.isEdited && (
                      <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
                        <Pencil className="w-3 h-3" />
                        Edited
                        {detail.editedAt && (
                          <span className="font-normal opacity-70">
                            {" "}· {format(new Date(detail.editedAt), "d MMM, HH:mm")}
                          </span>
                        )}
                      </span>
                    )}
                    <Button
                      size="sm"
                      onClick={startEdit}
                      className="rounded-xl bg-primary text-primary-foreground h-8 px-3 text-xs font-bold"
                    >
                      <Pencil className="w-3 h-3 mr-1" />
                      Edit
                    </Button>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {format(new Date(detail.createdAt), "EEEE, d MMMM yyyy — HH:mm", { locale: localeId })}
                </p>
              </DialogHeader>
              <div className="px-6 pb-6 space-y-4 max-h-[60vh] overflow-y-auto">
                {/* Items */}
                <div className="space-y-2">
                  {detail.items.map((item, i) => (
                    <div key={i} className="flex items-center justify-between py-2">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{item.productName}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.quantity}x · {formatRupiah(item.price)}
                        </p>
                      </div>
                      <p className="text-sm font-bold text-foreground">{formatRupiah(item.subtotal)}</p>
                    </div>
                  ))}
                </div>

                <Separator />

                <div className="space-y-2">
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>Subtotal</span>
                    <span>{formatRupiah(detail.total)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold text-foreground">
                    <span>Total</span>
                    <span className="text-primary text-base">{formatRupiah(detail.total)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-muted-foreground">Est. Profit</span>
                    <span className="text-emerald-600 font-semibold">{formatRupiah(detail.profit)}</span>
                  </div>
                </div>

                <Separator />

                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-muted-foreground uppercase tracking-wide">Payment</span>
                  <span className={cn(
                    "text-xs font-semibold px-3 py-1 rounded-full border",
                    PAYMENT_COLORS[detail.paymentMethod] ?? "bg-gray-50 text-gray-700 border-gray-200"
                  )}>
                    {PAYMENT_LABELS[detail.paymentMethod] ?? detail.paymentMethod}
                  </span>
                </div>

                {detail.note && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
                    <p className="text-xs font-bold text-amber-700 mb-1">Note</p>
                    <p className="text-xs text-amber-800 italic">"{detail.note}"</p>
                  </div>
                )}

                <div className="flex items-center justify-center gap-2 mt-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <span className="text-xs text-muted-foreground font-medium">Transaction completed</span>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
