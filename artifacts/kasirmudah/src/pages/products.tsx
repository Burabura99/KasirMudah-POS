import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Plus, Edit2, Trash2, Search, Package, Image as ImageIcon } from "lucide-react";
import {
  useListProducts,
  getListProductsQueryKey,
  useCreateProduct,
  useUpdateProduct,
  useDeleteProduct
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatRupiah } from "@/lib/format";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Link } from "wouter";

const productSchema = z.object({
  name: z.string().min(1, "Name is required"),
  price: z.coerce.number().min(0, "Invalid price"),
  cost: z.coerce.number().min(0, "Invalid cost"),
  stock: z.coerce.number().min(0, "Invalid stock"),
});

type ProductFormValues = z.infer<typeof productSchema>;

export default function ProductsPage() {
  const [search, setSearch] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: products = [], isLoading } = useListProducts(
    { search: search || undefined },
    { query: { queryKey: getListProductsQueryKey({ search: search || undefined }) } }
  );

  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: "",
      price: 0,
      cost: 0,
      stock: 0,
    },
  });

  const openAddForm = () => {
    setEditingId(null);
    form.reset({ name: "", price: 0, cost: 0, stock: 0 });
    setIsFormOpen(true);
  };

  const openEditForm = (product: any) => {
    setEditingId(product.id);
    form.reset({
      name: product.name,
      price: product.price,
      cost: product.cost,
      stock: product.stock,
    });
    setIsFormOpen(true);
  };

  const onSubmit = (values: ProductFormValues) => {
    if (editingId) {
      updateProduct.mutate(
        { id: editingId, data: values },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
            setIsFormOpen(false);
            toast({ title: "Product updated successfully" });
          },
        }
      );
    } else {
      createProduct.mutate(
        { data: values },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
            setIsFormOpen(false);
            toast({ title: "Product added successfully" });
          },
        }
      );
    }
  };

  const confirmDelete = () => {
    if (deletingId) {
      deleteProduct.mutate(
        { id: deletingId },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
            setDeletingId(null);
            toast({ title: "Product deleted" });
          },
        }
      );
    }
  };

  const getProductImage = (name: string) => {
    const fileName = name.toLowerCase().replace(/ /g, '_') + '.png';
    return `/products/${fileName}`;
  };

  const totalValue = products.reduce((sum, p) => sum + (p.price * p.stock), 0);
  const lowStockCount = products.filter(p => p.stock <= 5).length;
  const totalProducts = products.length;

  return (
    <Layout>
      <div className="flex-1 overflow-y-auto bg-background">
        <div className="p-8 max-w-7xl mx-auto">
          {/* Top Bar */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <Link href="/" className="inline-flex">
              <Button variant="outline" className="rounded-full border-border bg-card text-foreground font-semibold shadow-sm hover:border-primary">
                <Plus className="w-4 h-4 mr-2 text-primary" />
                New Transaction
              </Button>
            </Link>
            
            <div className="flex flex-col md:flex-row items-center gap-4">
              <div className="relative w-full md:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input
                  placeholder="Search products..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 h-10 rounded-full border-border bg-card shadow-sm"
                />
              </div>
              <Button onClick={openAddForm} className="w-full md:w-auto rounded-full bg-primary font-bold shadow-sm px-6">
                <Plus className="w-4 h-4 mr-2" />
                Add Product
              </Button>
            </div>
          </div>

          <div className="mb-8">
            <p className="text-xs font-bold tracking-widest text-muted-foreground uppercase mb-2">Inventory Management</p>
            <h1 className="text-4xl font-bold tracking-tight text-foreground">Products</h1>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card className="rounded-2xl border-none shadow-sm bg-card">
              <CardContent className="p-6">
                <p className="text-sm font-semibold text-muted-foreground mb-2">TOTAL INVENTORY VALUE</p>
                <h3 className="text-3xl font-black text-foreground">{formatRupiah(totalValue)}</h3>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border-none shadow-sm bg-card">
              <CardContent className="p-6">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-semibold text-muted-foreground mb-2">LOW STOCK ITEMS</p>
                    <h3 className="text-3xl font-black text-foreground">{lowStockCount}</h3>
                  </div>
                  {lowStockCount > 0 && (
                    <Badge variant="destructive" className="bg-destructive/10 text-destructive border-0 font-bold px-3 py-1">
                      Needs attention
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
            <Card className="rounded-2xl border-none shadow-sm bg-card">
              <CardContent className="p-6">
                <p className="text-sm font-semibold text-muted-foreground mb-2">TOTAL PRODUCTS</p>
                <h3 className="text-3xl font-black text-foreground">{totalProducts}</h3>
              </CardContent>
            </Card>
          </div>

          {/* Table */}
          <Card className="rounded-2xl border border-border shadow-sm overflow-hidden bg-card">
            <Table>
              <TableHeader className="bg-muted/50 border-b border-border">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="font-bold text-xs uppercase tracking-wider text-muted-foreground py-4">Product Name</TableHead>
                  <TableHead className="font-bold text-xs uppercase tracking-wider text-muted-foreground py-4">Selling Price</TableHead>
                  <TableHead className="font-bold text-xs uppercase tracking-wider text-muted-foreground py-4">Cost Price</TableHead>
                  <TableHead className="font-bold text-xs uppercase tracking-wider text-muted-foreground py-4">Stock</TableHead>
                  <TableHead className="font-bold text-xs uppercase tracking-wider text-muted-foreground py-4">Status</TableHead>
                  <TableHead className="text-right py-4"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={6} className="h-16">
                        <div className="animate-pulse bg-muted h-6 w-full rounded"></div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : products.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-32 text-center text-muted-foreground font-medium">
                      No products found
                    </TableCell>
                  </TableRow>
                ) : (
                  products.map((product) => {
                    const status = product.stock === 0 ? "OUT OF STOCK" : product.stock <= 5 ? "LOW STOCK" : "IN STOCK";
                    
                    return (
                      <TableRow key={product.id} className="hover:bg-muted/50 transition-colors border-border">
                        <TableCell className="py-4">
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center overflow-hidden border border-border">
                              <img 
                                src={getProductImage(product.name)} 
                                alt=""
                                className="w-full h-full object-cover"
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  target.style.display = 'none';
                                  target.nextElementSibling?.classList.remove('hidden');
                                }}
                              />
                              <ImageIcon className="w-5 h-5 text-muted-foreground hidden" />
                            </div>
                            <div>
                              <p className="font-bold text-foreground text-sm">{product.name}</p>
                              <p className="text-xs text-muted-foreground mt-0.5">SKU-{product.id.toString().padStart(4, '0')}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="font-bold text-foreground py-4">{formatRupiah(product.price)}</TableCell>
                        <TableCell className="font-medium text-muted-foreground py-4">{formatRupiah(product.cost)}</TableCell>
                        <TableCell className="py-4">
                          <span className={`font-bold ${product.stock <= 5 ? 'text-destructive' : 'text-foreground'}`}>
                            {product.stock}
                          </span>
                        </TableCell>
                        <TableCell className="py-4">
                          {status === "IN STOCK" && <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-0 font-bold px-2 py-0.5 rounded-md">IN STOCK</Badge>}
                          {status === "LOW STOCK" && <Badge variant="outline" className="border-orange-200 text-orange-600 bg-orange-50 hover:bg-orange-50 font-bold px-2 py-0.5 rounded-md">LOW STOCK</Badge>}
                          {status === "OUT OF STOCK" && <Badge variant="destructive" className="bg-destructive/10 text-destructive border-0 hover:bg-destructive/10 font-bold px-2 py-0.5 rounded-md">OUT OF STOCK</Badge>}
                        </TableCell>
                        <TableCell className="text-right py-4">
                          <div className="flex justify-end gap-2">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-muted rounded-full" onClick={() => openEditForm(product)}>
                              <Edit2 className="w-4 h-4" />
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-full" onClick={() => setDeletingId(product.id)}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </Card>
        </div>
      </div>

      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-[425px] rounded-2xl p-6">
          <DialogHeader className="mb-4">
            <DialogTitle className="text-xl font-bold tracking-tight">{editingId ? "Edit Product" : "Add New Product"}</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-bold text-muted-foreground uppercase">Product Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Kopi Hitam" className="bg-background rounded-lg border-border font-medium" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="price"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-bold text-muted-foreground uppercase">Selling Price (Rp)</FormLabel>
                      <FormControl>
                        <Input type="number" className="bg-background rounded-lg border-border font-medium" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="cost"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-bold text-muted-foreground uppercase">Cost Price (Rp)</FormLabel>
                      <FormControl>
                        <Input type="number" className="bg-background rounded-lg border-border font-medium" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="stock"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-xs font-bold text-muted-foreground uppercase">Initial Stock</FormLabel>
                    <FormControl>
                      <Input type="number" className="bg-background rounded-lg border-border font-medium" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="pt-6 flex justify-end gap-3">
                <Button type="button" variant="outline" className="rounded-full font-bold px-6 border-border text-foreground hover:bg-muted" onClick={() => setIsFormOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="rounded-full font-bold px-6 shadow-sm" disabled={createProduct.isPending || updateProduct.isPending}>
                  {editingId ? "Save Changes" : "Add Product"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deletingId} onOpenChange={(open) => !open && setDeletingId(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-bold tracking-tight">Delete Product?</AlertDialogTitle>
            <AlertDialogDescription className="font-medium text-muted-foreground mt-2">
              This action cannot be undone. The product will be permanently removed from inventory.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-6">
            <AlertDialogCancel className="rounded-full font-bold px-6 border-border text-foreground hover:bg-muted">Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="rounded-full font-bold px-6 bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-sm">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
}
