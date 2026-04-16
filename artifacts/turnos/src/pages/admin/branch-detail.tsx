import { useParams } from "wouter";
import { AdminLayout } from "@/components/admin/layout";
import { useGetBranch, useListBranchServices, useCreateService, getListBranchServicesQueryKey, useUpdateService, useDeleteService } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Plus, Loader2, Scissors, Trash2, Edit2 } from "lucide-react";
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

const serviceSchema = z.object({
  name: z.string().min(1, "Name is required"),
  description: z.string().optional(),
  durationMinutes: z.coerce.number().min(5).max(480).default(30),
  price: z.coerce.number().min(0).default(0),
  isActive: z.boolean().default(true),
});

export default function AdminBranchDetail() {
  const { id } = useParams();
  const branchId = Number(id);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editingServiceId, setEditingServiceId] = useState<number | null>(null);

  const { data: branch, isLoading: loadingBranch } = useGetBranch(branchId, { query: { enabled: !!branchId } });
  const { data: services, isLoading: loadingServices } = useListBranchServices(branchId, { query: { enabled: !!branchId } });
  
  const createService = useCreateService();
  const updateService = useUpdateService();
  const deleteService = useDeleteService();

  const form = useForm<z.infer<typeof serviceSchema>>({
    resolver: zodResolver(serviceSchema),
    defaultValues: {
      name: "",
      description: "",
      durationMinutes: 30,
      price: 0,
      isActive: true,
    }
  });

  const handleEdit = (service: any) => {
    form.reset({
      name: service.name,
      description: service.description || "",
      durationMinutes: service.durationMinutes,
      price: service.price,
      isActive: service.isActive
    });
    setEditingServiceId(service.id);
    setOpen(true);
  };

  const handleCreateNew = () => {
    form.reset({
      name: "",
      description: "",
      durationMinutes: 30,
      price: 0,
      isActive: true,
    });
    setEditingServiceId(null);
    setOpen(true);
  };

  function onSubmit(values: z.infer<typeof serviceSchema>) {
    if (editingServiceId) {
      updateService.mutate({
        id: editingServiceId,
        data: {
          branchId,
          ...values,
          description: values.description || null
        }
      }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListBranchServicesQueryKey(branchId) });
          setOpen(false);
          toast({ title: "Service updated successfully" });
        }
      });
    } else {
      createService.mutate({
        data: {
          branchId,
          ...values,
          description: values.description || null
        }
      }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListBranchServicesQueryKey(branchId) });
          setOpen(false);
          toast({ title: "Service added successfully" });
        }
      });
    }
  }

  const handleDelete = (serviceId: number) => {
    if (confirm("Are you sure you want to delete this service?")) {
      deleteService.mutate({ id: serviceId }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListBranchServicesQueryKey(branchId) });
          toast({ title: "Service deleted" });
        }
      });
    }
  };

  if (loadingBranch || !branch) {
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
          <Link href={`/admin/barbershops/${branch.barbershopId}`} className="hover:text-foreground transition-colors">Barbershop</Link>
          <span>/</span>
          <span className="text-foreground">{branch.name}</span>
        </div>
        
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold">{branch.name}</h1>
            <p className="text-muted-foreground">{branch.address}, {branch.city}</p>
          </div>
          
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button onClick={handleCreateNew}><Plus className="w-4 h-4 mr-2" /> Add Service</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>{editingServiceId ? 'Edit Service' : 'Add Service'}</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem><FormLabel>Service Name</FormLabel><FormControl><Input placeholder="Haircut..." {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <FormField control={form.control} name="description" render={({ field }) => (
                    <FormItem><FormLabel>Description</FormLabel><FormControl><Input placeholder="Includes wash..." {...field} /></FormControl><FormMessage /></FormItem>
                  )} />
                  <div className="grid grid-cols-2 gap-4">
                    <FormField control={form.control} name="durationMinutes" render={({ field }) => (
                      <FormItem><FormLabel>Duration (min)</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <FormField control={form.control} name="price" render={({ field }) => (
                      <FormItem><FormLabel>Price ($)</FormLabel><FormControl><Input type="number" step="0.01" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </div>
                  <FormField control={form.control} name="isActive" render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                      <div className="space-y-0.5"><FormLabel>Active</FormLabel></div>
                      <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
                    </FormItem>
                  )} />
                  <Button type="submit" className="w-full" disabled={createService.isPending || updateService.isPending}>
                    {(createService.isPending || updateService.isPending) && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Save
                  </Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid gap-6">
        <h2 className="text-xl font-bold">Services</h2>
        
        {loadingServices ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : services?.length === 0 ? (
          <div className="text-center py-12 bg-card border border-dashed rounded-xl">
            <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
              <Scissors className="text-muted-foreground" size={24} />
            </div>
            <p className="text-muted-foreground mb-4">No services added yet.</p>
            <Button variant="outline" onClick={handleCreateNew}>Add First Service</Button>
          </div>
        ) : (
          <div className="grid gap-3">
            {services?.map(service => (
              <Card key={service.id} className={!service.isActive ? 'opacity-60' : ''}>
                <CardContent className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <Scissors size={20} />
                    </div>
                    <div>
                      <h3 className="font-bold flex items-center gap-2">
                        {service.name}
                        {!service.isActive && <span className="text-[10px] uppercase bg-muted px-1.5 py-0.5 rounded">Inactive</span>}
                      </h3>
                      <p className="text-sm text-muted-foreground line-clamp-1">{service.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6 w-full sm:w-auto justify-between sm:justify-end">
                    <div className="text-sm text-right">
                      <div className="font-medium">${service.price.toFixed(2)}</div>
                      <div className="text-muted-foreground">{service.durationMinutes} min</div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(service)}>
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => handleDelete(service.id)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
