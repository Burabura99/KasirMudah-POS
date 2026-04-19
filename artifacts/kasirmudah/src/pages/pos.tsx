import { useState, useMemo } from "react";
import { Layout } from "@/components/layout";
import { useListProducts, getListProductsQueryKey, useCreateTransaction, CreateTransactionBodyPaymentMethod } from "@workspace/api-client-react";
import { formatRupiah } from "@/lib/format";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Plus, Minus, Trash2, CheckCircle2, ChevronRight } from "lucide-react";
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
  const [category, setCategory] = useState("All Items");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<CreateTransactionBodyPaymentMethod>("cash");
  const [amountReceived, setAmountReceived] = useState<string>("");
  const [receiptTx, setReceiptTx] = useState<any>(null);
  
  const { toast } = useToast();
  const createTx = useCreateTransaction();

  const { data: products = [], isLoading } = useListProducts(
    { search: search || undefined },
    { query: { queryKey: getListProductsQueryKey({ search: search || undefined }) } }
  );

  const categories = ["All Items", "Food", "Beverages", "Snacks"];

  const addToCart = (product: any) => {
    if (product.stock <= 0) return;
    
    setCart(prev => {
      const existing = prev.find(item => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          toast({ title: "Insufficient stock", variant: "destructive" });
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
            toast({ title: "Insufficient stock", variant: "destructive" });
            return item;
          }
          return { ...item, quantity: Math.max(0, newQ) };
        }
        return item;
      }).filter(item => item.quantity > 0);
    });
  };

  const getProductImage = (name: string) => {
    const fileName = name.toLowerCase().replace(/ /g, '_') + '.png';
    return `/products/${fileName}`;
  };

  const subtotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  }, [cart]);

  const estProfit = useMemo(() => {
    return cart.reduce((sum, item) => {
      const profitPerItem = item.product.price - item.product.cost;
      return sum + (profitPerItem * item.quantity);
    }, 0);
  }, [cart]);

  const tax = subtotal * 0.1;
  const total = subtotal + tax;
  const receivedNum = amountReceived ? parseInt(amountReceived.replace(/\D/g, '')) || 0 : 0;
  const change = Math.max(0, receivedNum - total);

  const handleCheckout = () => {
    if (cart.length === 0) return;
    if (paymentMethod === "cash" && receivedNum < total) {
      toast({ title: "Amount received is less than total", variant: "destructive" });
      return;
    }

    createTx.mutate({
      data: {
        paymentMethod,
        items: cart.map(i => ({ productId: i.product.id, quantity: i.quantity }))
      }
    }, {
      onSuccess: (data) => {
        setReceiptTx(data);
        setCart([]);
        setAmountReceived("");
        toast({ title: "Transaction Successful" });
      },
      onError: () => {
        toast({ title: "Checkout failed", variant: "destructive" });
      }
    });
  };

  const now = new Date();
  const timeString = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

  return (
    <Layout>
      <div className="flex flex-col lg:flex-row h-full">
        {/* Left: Products Grid */}
        <div className="flex-1 flex flex-col h-full bg-background border-r border-border p-6 overflow-hidden">
          <div className="mb-6">
            <h1 className="text-3xl font-bold tracking-tight text-foreground">Select Items</h1>
          </div>
          
          <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2 scrollbar-hide">
            {categories.map(cat => (
              <Button
                key={cat}
                variant={category === cat ? "default" : "outline"}
                className={`rounded-full px-6 whitespace-nowrap ${category === cat ? 'bg-primary text-primary-foreground font-bold shadow-md' : 'text-muted-foreground font-medium bg-background border-border hover:bg-muted'}`}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </Button>
            ))}
          </div>

          <div className="relative mb-6">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground w-5 h-5" />
            <Input
              placeholder="Search products..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-12 h-14 rounded-xl border-border bg-background shadow-sm text-lg"
            />
          </div>
          
          <ScrollArea className="flex-1 -mx-2 px-2">
            {isLoading ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
                {[1,2,3,4,5,6,7,8].map(i => <Card key={i} className="h-48 animate-pulse bg-muted rounded-2xl" />)}
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6 pb-20 lg:pb-6">
                {products.map(product => {
                  const outOfStock = product.stock <= 0;
                  const selectedQty = cart.find(i => i.product.id === product.id)?.quantity || 0;
                  const isSelected = selectedQty > 0;
                  
                  return (
                    <Card 
                      key={product.id} 
                      className={`cursor-pointer transition-all duration-200 overflow-hidden border-2 bg-card group ${
                        outOfStock 
                          ? 'opacity-50 grayscale border-transparent' 
                          : isSelected 
                            ? 'border-primary shadow-md scale-[0.98]' 
                            : 'border-transparent shadow-sm hover:shadow-md hover:border-primary/20'
                      }`}
                      onClick={() => addToCart(product)}
                    >
                      <div className="relative aspect-square bg-muted">
                        <img 
                          src={getProductImage(product.name)} 
                          alt={product.name}
                          className="w-full h-full object-cover object-center"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><rect fill="%23f0f0f0" width="100" height="100"/><text fill="%23999" font-family="sans-serif" font-size="14" x="50" y="50" text-anchor="middle" dominant-baseline="middle">No Image</text></svg>';
                          }}
                        />
                        {isSelected && (
                          <div className="absolute top-3 right-3 bg-primary text-primary-foreground rounded-full p-1 shadow-md">
                            <CheckCircle2 className="w-5 h-5" />
                          </div>
                        )}
                        {isSelected && (
                          <div className="absolute bottom-3 right-3 bg-background/90 backdrop-blur text-foreground font-bold px-3 py-1 rounded-full text-sm shadow-sm border border-border/50">
                            x{selectedQty}
                          </div>
                        )}
                      </div>
                      <CardContent className="p-4">
                        <h3 className="font-bold text-sm lg:text-base leading-tight line-clamp-1 mb-1 group-hover:text-primary transition-colors">{product.name}</h3>
                        <div className="font-semibold text-muted-foreground text-sm">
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

        {/* Right: Ticket */}
        <div className="w-full lg:w-[440px] flex flex-col h-full bg-card border-l border-border z-20 shadow-[-10px_0_30px_-15px_rgba(0,0,0,0.05)]">
          <div className="p-6 pb-2 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold tracking-widest text-muted-foreground mb-1 uppercase">Ticket #</p>
              <h2 className="font-bold text-2xl tracking-tight leading-none">New Order</h2>
            </div>
            <div className="text-right">
              <p className="text-sm font-semibold text-foreground">TODAY, {timeString}</p>
              {cart.length > 0 && (
                <Button variant="link" size="sm" onClick={() => setCart([])} className="text-destructive h-auto p-0 mt-1 font-semibold hover:no-underline">
                  Clear
                </Button>
              )}
            </div>
          </div>

          <ScrollArea className="flex-1 px-6">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground py-20 opacity-50">
                <div className="w-20 h-20 border-4 border-dashed border-muted-foreground rounded-full mb-6 flex items-center justify-center">
                  <span className="text-3xl">+</span>
                </div>
                <p className="font-medium">No items selected</p>
              </div>
            ) : (
              <div className="py-4 space-y-5">
                {cart.map(item => (
                  <div key={item.product.id} className="flex gap-4">
                    <div className="flex-1">
                      <div className="flex justify-between items-start mb-2">
                        <p className="font-bold text-foreground leading-tight pr-4">{item.product.name}</p>
                        <p className="font-bold text-foreground whitespace-nowrap">{formatRupiah(item.product.price * item.quantity)}</p>
                      </div>
                      <div className="flex justify-between items-center">
                        <p className="text-sm font-medium text-muted-foreground">{formatRupiah(item.product.price)} each</p>
                        <div className="flex items-center gap-3 bg-background border border-border rounded-full p-1 shadow-sm">
                          <button 
                            className="w-6 h-6 rounded-full flex items-center justify-center text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                            onClick={() => updateQuantity(item.product.id, -1)}
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-4 text-center font-bold text-sm">{item.quantity}</span>
                          <button 
                            className="w-6 h-6 rounded-full flex items-center justify-center bg-primary text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors"
                            onClick={() => updateQuantity(item.product.id, 1)}
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          <div className="p-6 bg-card border-t border-border">
            <div className="mb-6">
              <p className="text-xs font-bold tracking-widest text-muted-foreground mb-3 uppercase">Payment Method</p>
              <div className="flex bg-background border border-border rounded-xl p-1 shadow-sm">
                {(['cash', 'transfer', 'ewallet'] as const).map(method => (
                  <button
                    key={method}
                    className={`flex-1 py-2 text-sm font-bold capitalize rounded-lg transition-all ${
                      paymentMethod === method 
                        ? 'bg-card shadow-sm text-primary' 
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                    onClick={() => setPaymentMethod(method)}
                  >
                    {method}
                  </button>
                ))}
              </div>
            </div>

            {paymentMethod === 'cash' && (
              <div className="flex justify-between items-center mb-6">
                <span className="text-sm font-bold text-muted-foreground uppercase tracking-wider">Amount Received</span>
                <div className="relative w-40">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-bold">Rp</span>
                  <Input 
                    type="text"
                    value={amountReceived}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '');
                      setAmountReceived(val ? parseInt(val).toLocaleString('id-ID') : '');
                    }}
                    placeholder="0"
                    className="h-10 text-right font-bold bg-background border-border pl-10"
                  />
                </div>
              </div>
            )}

            <Separator className="my-5 border-dashed bg-transparent border-t-2" />

            <div className="space-y-2 mb-4">
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground font-medium">Subtotal</span>
                <span className="font-semibold">{formatRupiah(subtotal)}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-muted-foreground font-medium">Tax (10%)</span>
                <span className="font-semibold">{formatRupiah(tax)}</span>
              </div>
            </div>

            <div className="flex justify-between items-end mb-4">
              <span className="text-xl font-bold text-foreground">Total</span>
              <span className="text-4xl font-black text-primary tracking-tight">{formatRupiah(total)}</span>
            </div>

            {paymentMethod === 'cash' && receivedNum > 0 && (
              <div className="flex justify-between items-center mb-4 text-sm text-muted-foreground">
                <span className="font-medium">Change</span>
                <span className="font-bold">{formatRupiah(change)}</span>
              </div>
            )}

            {cart.length > 0 && (
              <div className="flex justify-center mb-6">
                <div className="bg-green-100 text-green-800 text-xs font-bold px-3 py-1 rounded-full flex items-center shadow-sm">
                  <span className="mr-1">↗</span> EST PROFIT: {formatRupiah(estProfit)}
                </div>
              </div>
            )}

            <Button 
              className="w-full h-14 text-lg font-bold rounded-2xl shadow-[0_8px_20px_-8px_hsl(var(--primary))] bg-primary hover:bg-primary/90 text-primary-foreground"
              disabled={cart.length === 0 || createTx.isPending || (paymentMethod === 'cash' && receivedNum < total)}
              onClick={handleCheckout}
            >
              {createTx.isPending ? "Processing..." : (
                <span className="flex items-center justify-center w-full relative">
                  Complete Transaction
                  <CheckCircle2 className="w-6 h-6 absolute right-2" />
                </span>
              )}
            </Button>
          </div>
        </div>
      </div>

      <Dialog open={!!receiptTx} onOpenChange={(open) => !open && setReceiptTx(null)}>
        <DialogContent className="sm:max-w-[400px] p-0 overflow-hidden bg-card border-none shadow-2xl rounded-2xl">
          <div className="bg-primary p-6 text-primary-foreground text-center">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <DialogTitle className="text-2xl font-bold mb-1 tracking-tight">Payment Successful</DialogTitle>
            <p className="text-primary-foreground/80 text-sm font-medium">Transaction has been recorded</p>
          </div>
          
          <div className="p-6">
            {receiptTx && (
              <div className="space-y-4 text-sm">
                <div className="flex justify-between items-center pb-4 border-b border-dashed border-border/60">
                  <span className="text-muted-foreground font-medium">Receipt No.</span>
                  <span className="font-bold">#TRX-{receiptTx.id.toString().padStart(5, '0')}</span>
                </div>
                <div className="flex justify-between items-center pb-4 border-b border-dashed border-border/60">
                  <span className="text-muted-foreground font-medium">Method</span>
                  <span className="font-bold uppercase text-primary bg-accent px-2 py-0.5 rounded-md">{receiptTx.paymentMethod}</span>
                </div>
                <div className="flex justify-between items-center pt-2">
                  <span className="font-bold text-base">Total Amount</span>
                  <span className="font-black text-xl text-primary">{formatRupiah(receiptTx.total)}</span>
                </div>
              </div>
            )}

            <Button size="lg" className="w-full mt-8 rounded-xl h-12 font-bold" onClick={() => setReceiptTx(null)}>
              Start New Order
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
