import { Layout } from "@/components/layout";
import { useListTransactions, getListTransactionsQueryKey } from "@workspace/api-client-react";
import { formatRupiah } from "@/lib/format";
import { Card, CardContent } from "@/components/ui/card";
import { format } from "date-fns";
import { Receipt, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function HistoryPage() {
  const [dateStr, setDateStr] = useState("");
  const [selectedTx, setSelectedTx] = useState<any>(null);

  const { data: transactions = [], isLoading } = useListTransactions(
    { date: dateStr || undefined },
    { query: { queryKey: getListTransactionsQueryKey({ date: dateStr || undefined }) } }
  );

  return (
    <Layout>
      <div className="flex-1 overflow-y-auto p-4 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Riwayat Transaksi</h2>
            <p className="text-muted-foreground">Lihat detail transaksi yang sudah terjadi.</p>
          </div>
          <div className="flex items-center gap-2">
            <Input 
              type="date" 
              value={dateStr}
              onChange={(e) => setDateStr(e.target.value)}
              className="w-auto h-12"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => <Card key={i} className="h-24 animate-pulse bg-muted" />)}
          </div>
        ) : transactions.length === 0 ? (
          <div className="text-center py-20">
            <Receipt className="w-16 h-16 mx-auto text-muted-foreground mb-4 opacity-20" />
            <h3 className="text-lg font-semibold">Belum ada transaksi</h3>
            <p className="text-muted-foreground">Transaksi yang berhasil akan muncul di sini.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {transactions.map(tx => (
              <Card 
                key={tx.id} 
                className="cursor-pointer hover:border-primary transition-colors"
                onClick={() => setSelectedTx(tx)}
              >
                <CardContent className="p-5 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                      <Receipt className="w-6 h-6" />
                    </div>
                    <div>
                      <p className="font-semibold text-lg">TRX-{tx.id.toString().padStart(4, '0')}</p>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(tx.createdAt), "dd MMM yyyy HH:mm")} • {tx.itemCount} item • {tx.paymentMethod.toUpperCase()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-lg">{formatRupiah(tx.total)}</p>
                    <p className="text-sm text-primary font-medium">Untung: {formatRupiah(tx.profit)}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <Dialog open={!!selectedTx} onOpenChange={(open) => !open && setSelectedTx(null)}>
        <DialogContent className="sm:max-w-[450px]">
          <DialogHeader>
            <DialogTitle>Detail Transaksi TRX-{selectedTx?.id.toString().padStart(4, '0')}</DialogTitle>
          </DialogHeader>
          {selectedTx && (
            <div className="pt-4">
              <div className="space-y-4 mb-6">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Tanggal</span>
                  <span className="font-medium">{format(new Date(selectedTx.createdAt), "dd MMM yyyy HH:mm")}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Metode Bayar</span>
                  <span className="font-medium uppercase">{selectedTx.paymentMethod}</span>
                </div>
              </div>
              
              <div className="border-t border-b border-border py-4 my-4 space-y-3">
                {/* Note: since the list endpoint returns basic transaction, ideally we fetch detail. 
                    But the instructions say "click to expand detail", wait, the type `TransactionDetail` has `items`. 
                    If we need items, we might need a separate component or use useGetTransaction. */}
                <TransactionDetailItems id={selectedTx.id} />
              </div>

              <div className="space-y-2 text-lg">
                <div className="flex justify-between font-bold">
                  <span>Total Bayar</span>
                  <span>{formatRupiah(selectedTx.total)}</span>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Layout>
  );
}

import { useGetTransaction, getGetTransactionQueryKey } from "@workspace/api-client-react";

function TransactionDetailItems({ id }: { id: number }) {
  const { data, isLoading } = useGetTransaction(id, { query: { queryKey: getGetTransactionQueryKey(id) } });

  if (isLoading) return <div className="text-center text-sm text-muted-foreground py-4">Memuat detail...</div>;
  if (!data?.items) return null;

  return (
    <>
      {data.items.map((item, idx) => (
        <div key={idx} className="flex justify-between items-start text-sm">
          <div>
            <p className="font-medium">{item.productName}</p>
            <p className="text-muted-foreground">{item.quantity} x {formatRupiah(item.price)}</p>
          </div>
          <p className="font-semibold">{formatRupiah(item.subtotal)}</p>
        </div>
      ))}
    </>
  );
}
