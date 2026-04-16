import { AdminLayout } from "@/components/admin/layout";
import { useListBarbershops, useCreateBarbershop, getListBarbershopsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Scissors, MapPin, Building, ArrowRight, Loader2 } from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const formSchema = z.object({
  name: z.string().min(1, "Name is required"),
  slug: z.string().min(1, "Slug is required").regex(/^[a-z0-9-]+$/, "Slug must contain only lowercase letters, numbers, and hyphens"),
  description: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal("")),
  ownerPin: z.string().optional(),
  paymentEnabled: z.boolean().default(false),
  requirePaymentToBook: z.boolean().default(false),
  mpLink: z.string().url().optional().or(z.literal("")),
  whatsappAlias: z.string().optional(),
  whatsappPhone: z.string().optional(),
});

export default function AdminBarbershops() {
  const { data: shops, isLoading } = useListBarbershops();
  const createShop = useCreateBarbershop();
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      slug: "",
      description: "",
      phone: "",
      email: "",
      ownerPin: "",
      paymentEnabled: false,
      requirePaymentToBook: false,
      mpLink: "",
      whatsappAlias: "",
      whatsappPhone: "",
    }
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    createShop.mutate({
      data: {
        ...values,
        description: values.description || null,
        phone: values.phone || null,
        email: values.email || null,
        ownerPin: values.ownerPin || null,
        mpLink: values.mpLink || null,
        whatsappAlias: values.whatsappAlias || null,
        whatsappPhone: values.whatsappPhone || null,
        logoUrl: null,
        paymentProvider: null,
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListBarbershopsQueryKey() });
        setOpen(false);
        form.reset();
        toast({ title: "Shop created successfully" });
      },
      onError: () => {
        toast({ title: "Failed to create shop", variant: "destructive" });
      }
    });
  }

  return (
    <AdminLayout>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-serif font-bold">Barbershops</h1>
          <p className="text-muted-foreground">Manage your barbershops and locations.</p>
        </div>

        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2" /> New Shop</Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Create Barbershop</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem><FormLabel>Name</FormLabel><FormControl><Input placeholder="Acme Salon" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="slug" render={({ field }) => (
                  <FormItem><FormLabel>URL Slug</FormLabel><FormControl><Input placeholder="acme-salon" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="description" render={({ field }) => (
                  <FormItem><FormLabel>Description</FormLabel><FormControl><Input placeholder="Premium grooming..." {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="phone" render={({ field }) => (
                    <FormItem><FormLabel>Phone</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="email" render={({ field }) => (
                    <FormItem><FormLabel>Email</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                </div>
                <FormField control={form.control} name="ownerPin" render={({ field }) => (
                  <FormItem><FormLabel>Owner PIN</FormLabel><FormControl><Input type="password" placeholder="e.g. 1234" {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <FormField control={form.control} name="paymentEnabled" render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                    <div className="space-y-0.5">
                      <FormLabel>Payment Enabled</FormLabel>
                      <p className="text-xs text-muted-foreground">Show payment options on booking.</p>
                    </div>
                    <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                  </FormItem>
                )} />
                <FormField control={form.control} name="requirePaymentToBook" render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                    <div className="space-y-0.5">
                      <FormLabel>Require payment to book</FormLabel>
                      <p className="text-xs text-muted-foreground">Client must pay/send proof before booking is saved.</p>
                    </div>
                    <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                  </FormItem>
                )} />
                <FormField control={form.control} name="mpLink" render={({ field }) => (
                  <FormItem><FormLabel>Mercado Pago Link</FormLabel><FormControl><Input placeholder="https://link.mercadopago.com.ar/..." {...field} /></FormControl><FormMessage /></FormItem>
                )} />
                <div className="grid grid-cols-2 gap-4">
                  <FormField control={form.control} name="whatsappAlias" render={({ field }) => (
                    <FormItem><FormLabel>WhatsApp Alias</FormLabel><FormControl><Input placeholder="mi.negocio" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="whatsappPhone" render={({ field }) => (
                    <FormItem><FormLabel>WhatsApp Phone</FormLabel><FormControl><Input placeholder="5491112345678" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                </div>
                <Button type="submit" className="w-full" disabled={createShop.isPending}>
                  {createShop.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Create Shop
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : shops?.length === 0 ? (
        <div className="text-center py-20 bg-card border border-dashed rounded-xl">
          <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
            <Building className="text-muted-foreground" size={32} />
          </div>
          <h2 className="text-xl font-bold mb-2">No barbershops found</h2>
          <p className="text-muted-foreground mb-6 max-w-sm mx-auto">Create your first barbershop to start accepting appointments.</p>
          <Button onClick={() => setOpen(true)}>Create Barbershop</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {shops?.map(shop => (
            <Card key={shop.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-xl bg-muted flex items-center justify-center border overflow-hidden">
                      {shop.logoUrl ? (
                        <img src={shop.logoUrl} alt={shop.name} className="w-full h-full object-cover" />
                      ) : (
                        <Scissors className="text-muted-foreground opacity-50" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-xl mb-1">{shop.name}</h3>
                      <p className="text-sm text-muted-foreground">/{shop.slug}</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" asChild>
                    <Link href={`/admin/barbershops/${shop.id}`}><ArrowRight className="w-4 h-4" /></Link>
                  </Button>
                </div>
                
                <div className="mt-6 pt-6 border-t grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Locations</p>
                    <p className="font-medium flex items-center gap-1 mt-1">
                      <MapPin size={14} className="text-primary" /> {shop.branches?.length || 0}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Payments</p>
                    <p className="font-medium mt-1">
                      {shop.paymentEnabled ? (
                        <span className="text-green-600 bg-green-50 px-2 py-0.5 rounded text-xs">Enabled</span>
                      ) : (
                        <span className="text-muted-foreground bg-muted px-2 py-0.5 rounded text-xs">Disabled</span>
                      )}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
