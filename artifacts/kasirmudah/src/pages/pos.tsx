import { useState, useMemo } from "react";
import { Layout } from "@/components/layout";
import { useListProducts, getListProductsQueryKey, useCreateTransaction, CreateTransactionBodyPaymentMethod } from "@workspace/api-client-react";
import { formatRupiah } from "@/lib/format";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Plus, Minus, ShoppingCart, Trash2, CheckCircle2 } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

interface CartItem {
  product: any;
  quantity: number;
}

export default function POSPage() {
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<CreateTransactionBodyPaymentMethod>("cash");
  const [receiptTx, setReceiptTx] = useState<any>(null);
  
  const { toast } = useToast();
  const createTx = useCreateTransaction();

  const { data: products = [], isLoading } = useListProducts(
    { search: search || undefined },
    { query: { queryKey: getListProductsQueryKey({ search: search || undefined }) } }
  );

  const addToCart = (product: any) => {
    if (product.stock <= 0) return;
    
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          toast({ title: "Stok tidak cukup", variant: "destructive" });
          return prev;
        }
        return prev.map(item => 
          item.product.id === product.id 
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: number, delta: number) => {
    setCart(prev => {
      return prev.map(item => {
        if (item.product.id === productId) {
          const newQ = item.quantity + delta;
          if (newQ > item.product.stock) {
            toast({ title: "Stok tidak cukup", variant: "destructive" });
            return item;
          }
          return { ...item, quantity: Math.max(0, newQ) };
        }
        return item;
      }).filter(item => item.quantity > 0);
    });
  };

  const clearCart = () => setCart([]);

  const total = useMemo(() => {
    return cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  }, [cart]);

  const handleCheckout = () => {
    if (cart.length === 0) return;

    createTx.mutate({
      data: {
        paymentMethod,
        items: cart.map(i => ({ productId: i.product.id, quantity: i.quantity }))
      }
    }, {
      onSuccess: (data) => {
        setReceiptTx(data);
        clearCart();
        toast({ title: "Transaksi Berhasil!" });
      },
      onError: () => {
        toast({ title: "Gagal checkout", variant: "destructive" });
      }
    });
  };

  return (
    <Layout>
      <div className="flex flex-col md:flex-row h-full">
        {/* Left: Products Grid */}
        <div className="flex-1 flex flex-col h-full border-r border-border bg-muted/10">
          <div className="p-4 bg-background border-b z-10 shadow-sm">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5" />
              <Input
                placeholder="Cari produk..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10 h-12 text-lg w-full bg-background"
              />
            </div>
          </div>
          
          <ScrollArea className="flex-1 p-4">
            {isLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4">
                {[1,2,3,4,5,6].map(i => <Card key={i} className="h-32 animate-pulse bg-muted" />)}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-4 pb-20 md:pb-0">
                {products.map(product => {
                  const outOfStock = product.stock <= 0;
                  return (
                    <Card 
                      key={product.id} 
                      className={`cursor-pointer transition-all active:scale-95 select-none ${outOfStock ? 'opacity-50 grayscale' : 'hover:border-primary hover:shadow-md'}`}
                      onClick={() => addToCart(product)}
                    >
                      <CardContent className="p-4 flex flex-col h-full justify-between gap-4">
                        <div>
                          <h3 className="font-bold text-sm md:text-base leading-tight line-clamp-2">{product.name}</h3>
                          <p className="text-xs text-muted-foreground mt-1">Stok: {product.stock}</p>
                        </div>
                        <div className="font-bold text-primary text-base md:text-lg">
                          {formatRupiah(product.price)}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </ScrollArea>
        </div>

        {/* Right: Cart */}
        <div className="w-full md:w-[400px] flex flex-col h-[50vh] md:h-full bg-background border-t md:border-t-0 z-20">
          <div className="p-4 border-b flex items-center justify-between bg-background">
            <h2 className="font-bold text-xl flex items-center gap-2">
              <ShoppingCart className="w-5 h-5" />
              Keranjang
            </h2>
            {cart.length > 0 && (
              <Button variant="ghost" size="sm" onClick={clearCart} className="text-destructive hover:text-destructive">
                <Trash2 className="w-4 h-4 mr-2" /> Kosongkan
              </Button>
            )}
          </div>

          <ScrollArea className="flex-1 p-4 bg-muted/10">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground py-10">
                <ShoppingCart className="w-12 h-12 mb-4 opacity-20" />
                <p>Belum ada produk</p>
              </div>
            ) : (
              <div className="space-y-3">
                {cart.map(item => (
                  <Card key={item.product.id} className="shadow-sm">
                    <CardContent className="p-3 flex items-center gap-3">
                      <div className="flex-1">
                        <p className="font-semibold text-sm leading-tight line-clamp-1">{item.product.name}</p>
                        <p className="text-primary font-bold mt-1 text-sm">{formatRupiah(item.product.price)}</p>
                      </div>
                      <div className="flex items-center gap-2 bg-muted rounded-lg p-1">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 rounded-md bg-background shadow-sm hover:bg-background hover:text-primary"
                          onClick={() => updateQuantity(item.product.id, -1)}
                        >
                          <Minus className="w-4 h-4" />
                        </Button>
                        <span className="w-6 text-center font-bold text-sm">{item.quantity}</span>
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 rounded-md bg-background shadow-sm hover:bg-background hover:text-primary"
                          onClick={() => updateQuantity(item.product.id, 1)}
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </ScrollArea>

          <div className="p-4 bg-background border-t shadow-[0_-4px_6px_-1px_rgb(0,0,0,0.05)]">
            <div className="flex justify-between items-center mb-4">
              <span className="text-muted-foreground font-medium">Total Tagihan</span>
              <span className="text-3xl font-bold text-foreground">{formatRupiah(total)}</span>
            </div>
            
            <div className="grid grid-cols-3 gap-2 mb-4">
              {(['cash', 'transfer', 'ewallet'] as const).map(method => (
                <Button
                  key={method}
                  variant={paymentMethod === method ? 'default' : 'outline'}
                  className="w-full uppercase text-xs"
                  onClick={() => setPaymentMethod(method)}
                >
                  {method}
                </Button>
              ))}
            </div>

            <Button 
              size="lg" 
              className="w-full h-14 text-lg font-bold shadow-md"
              disabled={cart.length === 0 || createTx.isPending}
              onClick={handleCheckout}
            >
              {createTx.isPending ? "Memproses..." : "Bayar Sekarang"}
            </Button>
          </div>
        </div>
      </div>

      <Dialog open={!!receiptTx} onOpenChange={(open) => !open && setReceiptTx(null)}>
        <DialogContent className="sm:max-w-[400px]">
          <div className="text-center pb-4">
            <div className="w-16 h-16 bg-primary/20 text-primary rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <DialogTitle className="text-2xl font-bold mb-1">Pembayaran Sukses</DialogTitle>
            <p className="text-muted-foreground">Terima kasih atas transaksinya</p>
          </div>
          
          {receiptTx && (
            <div className="bg-muted p-4 rounded-lg font-mono text-sm space-y-3">
              <div className="text-center font-bold border-b border-border/50 pb-3 mb-3">
                KASIRMUDAH
              </div>
              <div className="flex justify-between">
                <span>No. TRX</span>
                <span>{receiptTx.id}</span>
              </div>
              <div className="flex justify-between">
                <span>Metode</span>
                <span className="uppercase">{receiptTx.paymentMethod}</span>
              </div>
              <div className="border-t border-border/50 border-dashed my-3 py-3 space-y-2">
                <div className="flex justify-between font-bold">
                  <span>TOTAL</span>
                  <span>{formatRupiah(receiptTx.total)}</span>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="mt-4 sm:justify-center">
            <Button size="lg" className="w-full" onClick={() => setReceiptTx(null)}>
              Transaksi Baru
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
