import { useParams } from "wouter";
import { AdminLayout } from "@/components/admin/layout";
import { useGetBarbershop, useListBarbershopBranches, useCreateBranch, getListBarbershopBranchesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, ArrowRight, Loader2, MapPin, ExternalLink } from "lucide-react";
import { Link } from "wouter";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Switch } from "@/components/ui/switch";

const branchSchema = z.object({
  name: z.string().min(1, "Name is required"),
  address: z.string().min(1, "Address is required"),
  city: z.string().min(1, "City is required"),
  phone: z.string().optional(),
  openTime: z.string().default("09:00"),
  closeTime: z.string().default("18:00"),
  slotDurationMinutes: z.coerce.number().min(15).max(120).default(30),
  isActive: z.boolean().default(true),
});

export default function AdminBarbershopDetail() {
  const { id } = useParams();
  const shopId = Number(id);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  const { data: shop, isLoading: loadingShop } = useGetBarbershop(shopId, { query: { enabled: !!shopId } });
  const { data: branches, isLoading: loadingBranches } = useListBarbershopBranches(shopId, { query: { enabled: !!shopId } });
  const createBranch = useCreateBranch();

  const form = useForm<z.infer<typeof branchSchema>>({
    resolver: zodResolver(branchSchema),
    defaultValues: {
      name: "",
      address: "",
      city: "",
      phone: "",
      openTime: "09:00",
      closeTime: "18:00",
      slotDurationMinutes: 30,
      isActive: true,
    }
  });

  function onSubmit(values: z.infer<typeof branchSchema>) {
    createBranch.mutate({
      data: {
        barbershopId: shopId,
        ...values,
        phone: values.phone || null
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListBarbershopBranchesQueryKey(shopId) });
        setOpen(false);
        form.reset();
        toast({ title: "Branch added successfully" });
      },
      onError: () => {
        toast({ title: "Failed to add branch", variant: "destructive" });
      }
    });
  }

  if (loadingShop || !shop) {
    return (
      <AdminLayout>
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="mb-8">
        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
          <Link href="/admin/barbershops" className="hover:text-foreground transition-colors">Barbershops</Link>
          <span>/</span>
          <span className="text-foreground">{shop.name}</span>
        </div>
        
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl bg-card border flex items-center justify-center overflow-hidden">
              {shop.logoUrl ? (
                <img src={shop.logoUrl} alt={shop.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-2xl font-serif text-primary font-bold">{shop.name.charAt(0)}</span>
              )}
            </div>
            <div>
              <h1 className="text-3xl font-serif font-bold">{shop.name}</h1>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-muted-foreground">/{shop.slug}</span>
                <Button variant="link" size="sm" className="h-auto p-0 text-primary" asChild>
                  <Link href={`/book/${shop.slug}`} target="_blank"><ExternalLink className="w-3 h-3 ml-1" /> View Booking Page</Link>
                </Button>
              </div>
            </div>
          </div>
          
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-2" /> Add Branch</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Add Location</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem><FormLabel>Branch Name</FormLabel><FormControl><Input placeholder="Downtown..." {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="address" render={({ field }) => (
                      <FormItem><FormLabel>Address</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="city" render={({ field }) => (
                      <FormItem><FormLabel>City</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="openTime" render={({ field }) => (
                      <FormItem><FormLabel>Open Time</FormLabel><FormControl><Input type="time" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="closeTime" render={({ field }) => (
                      <FormItem><FormLabel>Close Time</FormLabel><FormControl><Input type="time" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </div>
                  <FormField control={form.control} name="slotDurationMinutes" render={({ field }) => (
                    <FormItem><FormLabel>Slot Duration (min)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="isActive" render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                      <div className="space-y-0.5"><FormLabel>Active</FormLabel></div>
                      <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                    </FormItem>
                  )} />
                  <Button type="submit" className="w-full" disabled={createBranch.isPending}>
                    {createBranch.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Save
                  </Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <h2 className="text-xl font-bold mb-4">Locations</h2>
      
      {loadingBranches ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : branches?.length === 0 ? (
        <div className="text-center py-12 bg-card border border-dashed rounded-xl">
          <p className="text-muted-foreground mb-4">No locations added yet.</p>
          <Button variant="outline" onClick={() => setOpen(true)}>Add First Branch</Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {branches?.map(branch => (
            <Card key={branch.id} className={`transition-shadow ${!branch.isActive && 'opacity-60'}`}>
              <CardContent className="p-6 flex flex-col h-full">
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-bold text-lg">{branch.name}</h3>
                    {!branch.isActive && <span className="text-xs bg-muted px-2 py-1 rounded">Inactive</span>}
                  </div>
                  <p className="text-muted-foreground flex items-center gap-1.5 text-sm mb-4">
                    <MapPin size={14} /> {branch.address}, {branch.city}
                  </p>
                  <div className="text-sm border-t pt-4 grid grid-cols-2 gap-2">
                    <div>
                      <span className="text-muted-foreground block text-xs">Hours</span>
                      {branch.openTime.substring(0,5)} - {branch.closeTime.substring(0,5)}
                    </div>
                    <div>
                      <span className="text-muted-foreground block text-xs">Slot Duration</span>
                      {branch.slotDurationMinutes} min
                    </div>
                  </div>
                </div>
                <div className="mt-6 pt-4 border-t flex justify-end">
                  <Button variant="ghost" size="sm" asChild>
                    <Link href={`/admin/branches/${branch.id}`}>Manage Services <ArrowRight className="w-4 h-4 ml-2" /></Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </AdminLayout>
  );
}
