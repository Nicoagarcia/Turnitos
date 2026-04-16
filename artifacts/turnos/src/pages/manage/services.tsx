import { useParams } from "wouter";
import { ManageLayout } from "@/components/manage/layout";
import {
  useListBarbershops,
  useListBarbershopBranches,
  useListBranchServices,
  useCreateService,
  useUpdateService,
  useDeleteService,
  getListBranchServicesQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Loader2, Scissors, Plus, Edit2, Trash2, AlertCircle, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

const serviceSchema = z.object({
  name: z.string().min(1, "Nombre requerido"),
  description: z.string().optional(),
  durationMinutes: z.coerce.number().min(5).max(480).default(30),
  price: z.coerce.number().min(0).default(0),
  isActive: z.boolean().default(true),
});

type ServiceFormValues = z.infer<typeof serviceSchema>;

function BranchServiceSection({ branchId, branchName, showBranchName }: { branchId: number; branchName: string; showBranchName: boolean }) {
  const { data: services, isLoading } = useListBranchServices(branchId, { query: { enabled: !!branchId } });
  const createService = useCreateService();
  const updateService = useUpdateService();
  const deleteService = useDeleteService();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [collapsed, setCollapsed] = useState(false);

  const form = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceSchema),
    defaultValues: { name: "", description: "", durationMinutes: 30, price: 0, isActive: true },
  });

  const handleCreateNew = () => {
    form.reset({ name: "", description: "", durationMinutes: 30, price: 0, isActive: true });
    setEditingId(null);
    setOpen(true);
  };

  const handleEdit = (svc: any) => {
    form.reset({
      name: svc.name,
      description: svc.description || "",
      durationMinutes: svc.durationMinutes,
      price: Number(svc.price),
      isActive: svc.isActive,
    });
    setEditingId(svc.id);
    setOpen(true);
  };

  const onSubmit = (values: ServiceFormValues) => {
    if (editingId) {
      updateService.mutate(
        { id: editingId, data: { branchId, ...values, description: values.description || null } },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListBranchServicesQueryKey(branchId) });
            setOpen(false);
            toast({ title: "Servicio actualizado" });
          },
        }
      );
    } else {
      createService.mutate(
        { data: { branchId, ...values, description: values.description || null } },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListBranchServicesQueryKey(branchId) });
            setOpen(false);
            toast({ title: "Servicio agregado" });
          },
        }
      );
    }
  };

  const handleDelete = (id: number) => {
    if (confirm("¿Eliminar este servicio?")) {
      deleteService.mutate(
        { id },
        {
          onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: getListBranchServicesQueryKey(branchId) });
            toast({ title: "Servicio eliminado" });
          },
        }
      );
    }
  };

  return (
    <div className="space-y-3">
      {showBranchName && (
        <div className="flex items-center justify-between">
          <button
            className="flex items-center gap-2 font-semibold text-lg hover:text-primary transition-colors"
            onClick={() => setCollapsed((c) => !c)}
          >
            {branchName}
            {collapsed ? <ChevronDown size={18} /> : <ChevronUp size={18} />}
          </button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm" onClick={handleCreateNew}><Plus size={16} className="mr-1" />Agregar</Button>
            </DialogTrigger>
            <ServiceDialog form={form} onSubmit={onSubmit} editingId={editingId} isPending={createService.isPending || updateService.isPending} />
          </Dialog>
        </div>
      )}

      {!showBranchName && (
        <div className="flex justify-end">
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button onClick={handleCreateNew}><Plus size={16} className="mr-2" />Agregar servicio</Button>
            </DialogTrigger>
            <ServiceDialog form={form} onSubmit={onSubmit} editingId={editingId} isPending={createService.isPending || updateService.isPending} />
          </Dialog>
        </div>
      )}

      {!collapsed && (
        isLoading ? (
          <div className="flex justify-center py-6"><Loader2 className="w-5 h-5 animate-spin text-primary" /></div>
        ) : services?.length === 0 ? (
          <div className="text-center py-8 bg-card border border-dashed rounded-xl">
            <Scissors className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">Sin servicios aún.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {services?.map((svc) => (
              <Card key={svc.id} className={!svc.isActive ? "opacity-60" : ""}>
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="w-9 h-9 rounded bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Scissors size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-sm">{svc.name}</h3>
                      {!svc.isActive && <span className="text-[10px] uppercase bg-muted px-1.5 py-0.5 rounded text-muted-foreground">Inactivo</span>}
                    </div>
                    {svc.description && <p className="text-xs text-muted-foreground truncate">{svc.description}</p>}
                  </div>
                  <div className="text-right text-sm shrink-0">
                    <div className="font-semibold">${Number(svc.price).toFixed(0)}</div>
                    <div className="text-xs text-muted-foreground">{svc.durationMinutes} min</div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleEdit(svc)}>
                      <Edit2 size={14} />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => handleDelete(svc.id)}>
                      <Trash2 size={14} />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )
      )}
    </div>
  );
}

function ServiceDialog({ form, onSubmit, editingId, isPending }: { form: any; onSubmit: any; editingId: number | null; isPending: boolean }) {
  return (
    <DialogContent className="sm:max-w-[420px]">
      <DialogHeader>
        <DialogTitle>{editingId ? "Editar servicio" : "Nuevo servicio"}</DialogTitle>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField control={form.control} name="name" render={({ field }) => (
            <FormItem>
              <FormLabel>Nombre</FormLabel>
              <FormControl><Input placeholder="Corte de cabello..." {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <FormField control={form.control} name="description" render={({ field }) => (
            <FormItem>
              <FormLabel>Descripción <span className="text-muted-foreground">(opcional)</span></FormLabel>
              <FormControl><Input placeholder="Incluye lavado..." {...field} /></FormControl>
              <FormMessage />
            </FormItem>
          )} />
          <div className="grid grid-cols-2 gap-4">
            <FormField control={form.control} name="durationMinutes" render={({ field }) => (
              <FormItem>
                <FormLabel>Duración (min)</FormLabel>
                <FormControl><Input type="number" min={5} {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
            <FormField control={form.control} name="price" render={({ field }) => (
              <FormItem>
                <FormLabel>Precio ($)</FormLabel>
                <FormControl><Input type="number" step="1" min={0} {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )} />
          </div>
          <FormField control={form.control} name="isActive" render={({ field }) => (
            <FormItem className="flex items-center justify-between rounded-lg border p-3">
              <FormLabel className="mb-0">Servicio activo</FormLabel>
              <FormControl><Switch checked={field.value} onCheckedChange={field.onChange} /></FormControl>
            </FormItem>
          )} />
          <Button type="submit" className="w-full" disabled={isPending}>
            {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Guardar
          </Button>
        </form>
      </Form>
    </DialogContent>
  );
}

export default function ManageServices() {
  const { slug } = useParams<{ slug: string }>();
  const { data: shops, isLoading: loadingShops } = useListBarbershops();

  const shop = shops?.find((s) => s.slug === slug);

  const { data: branches, isLoading: loadingBranches } = useListBarbershopBranches(shop?.id ?? 0, {
    query: { enabled: !!shop }
  });

  if (loadingShops || loadingBranches) {
    return (
      <ManageLayout barbershopSlug={slug}>
        <div className="flex justify-center py-24"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      </ManageLayout>
    );
  }

  if (!shop) {
    return (
      <ManageLayout barbershopSlug={slug}>
        <div className="text-center py-24">
          <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">Peluquería no encontrada</h1>
        </div>
      </ManageLayout>
    );
  }

  const showBranchName = (branches?.length ?? 0) > 1;

  return (
    <ManageLayout barbershopSlug={slug} barbershopName={shop.name}>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-serif font-bold">Servicios</h1>
          <p className="text-muted-foreground">Gestioná los servicios y precios de {shop.name}.</p>
        </div>

        {!branches || branches.length === 0 ? (
          <div className="text-center py-12 bg-card border border-dashed rounded-xl">
            <Scissors className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">No hay sucursales configuradas.</p>
          </div>
        ) : (
          <div className="space-y-8">
            {branches.map((branch) => (
              <BranchServiceSection
                key={branch.id}
                branchId={branch.id}
                branchName={branch.name}
                showBranchName={showBranchName}
              />
            ))}
          </div>
        )}
      </div>
    </ManageLayout>
  );
}
