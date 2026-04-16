import { useParams } from "wouter";
import { ManageLayout } from "@/components/manage/layout";
import {
  useListBarbershops,
  useListBarbershopBranches,
  useListAppointments,
  useUpdateAppointment,
  getListAppointmentsQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, CalendarDays, Clock, User, Phone, CheckCircle, XCircle, AlertCircle } from "lucide-react";
import { useState } from "react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

function statusLabel(status: string) {
  switch (status) {
    case "pending": return "Pendiente";
    case "confirmed": return "Confirmado";
    case "cancelled": return "Cancelado";
    case "completed": return "Completado";
    default: return status;
  }
}

function statusClass(status: string) {
  switch (status) {
    case "confirmed": return "bg-primary/10 text-primary border-primary/20";
    case "pending": return "bg-amber-100 text-amber-800 border-amber-200";
    case "cancelled": return "bg-destructive/10 text-destructive border-destructive/20";
    case "completed": return "bg-muted text-muted-foreground border-border";
    default: return "bg-muted text-muted-foreground";
  }
}

export default function ManageAppointments() {
  const { slug } = useParams<{ slug: string }>();
  const { data: shops, isLoading: loadingShops } = useListBarbershops();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [branchFilter, setBranchFilter] = useState<string>("all");

  const shop = shops?.find((s) => s.slug === slug);

  const { data: branches } = useListBarbershopBranches(shop?.id ?? 0, {
    query: { enabled: !!shop }
  });

  const { data: appointments, isLoading: loadingApts } = useListAppointments(
    {
      branchId: branchFilter !== "all" ? Number(branchFilter) : undefined,
      status: statusFilter !== "all" ? statusFilter : undefined,
    },
    { query: { enabled: !!shop } }
  );

  const updateStatus = useUpdateAppointment();

  // Filter to only this barbershop's branches
  const branchIds = new Set(branches?.map((b) => b.id) ?? []);
  const filtered = appointments?.filter((a) => branchIds.has(a.branchId)) ?? [];

  const handleStatusUpdate = (id: number, status: "confirmed" | "cancelled" | "completed") => {
    updateStatus.mutate(
      { id, data: { status } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey() });
          const labels: Record<string, string> = { confirmed: "confirmado", cancelled: "cancelado", completed: "completado" };
          toast({ title: `Turno ${labels[status]}` });
        },
      }
    );
  };

  if (loadingShops) {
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

  return (
    <ManageLayout barbershopSlug={slug} barbershopName={shop.name}>
      <div className="space-y-6">
        {/* Header + filters */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold">Turnos</h1>
            <p className="text-muted-foreground">Todos los turnos de {shop.name}.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {branches && branches.length > 1 && (
              <Select value={branchFilter} onValueChange={setBranchFilter}>
                <SelectTrigger className="w-[160px]">
                  <SelectValue placeholder="Sucursal" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las sucursales</SelectItem>
                  {branches.map((b) => (
                    <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los estados</SelectItem>
                <SelectItem value="pending">Pendiente</SelectItem>
                <SelectItem value="confirmed">Confirmado</SelectItem>
                <SelectItem value="completed">Completado</SelectItem>
                <SelectItem value="cancelled">Cancelado</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* List */}
        {loadingApts ? (
          <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 bg-card border border-dashed rounded-xl">
            <CalendarDays className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h2 className="text-xl font-bold mb-2">Sin turnos</h2>
            <p className="text-muted-foreground">No hay turnos con los filtros seleccionados.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((apt) => (
              <Card key={apt.id} className="overflow-hidden">
                <CardContent className="p-0 flex flex-col sm:flex-row">
                  {/* Date */}
                  <div className="bg-muted/40 px-5 py-4 flex flex-row sm:flex-col items-center sm:justify-center gap-4 sm:gap-1 sm:w-28 sm:border-r border-b sm:border-b-0 shrink-0">
                    <div className="text-center">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{format(new Date(apt.date + "T12:00:00"), "MMM")}</p>
                      <p className="text-2xl font-serif font-bold">{format(new Date(apt.date + "T12:00:00"), "dd")}</p>
                    </div>
                    <div className="flex items-center gap-1 text-primary font-medium text-sm bg-background px-2.5 py-1 rounded-full shadow-sm">
                      <Clock size={12} />
                      {apt.time}
                    </div>
                  </div>

                  {/* Info */}
                  <div className="p-4 flex-1 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h3 className="font-semibold">{apt.service?.name}</h3>
                        <Badge variant="outline" className={`text-xs ${statusClass(apt.status)}`}>{statusLabel(apt.status)}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground flex items-center gap-1"><User size={12} /> {apt.clientName}</p>
                      {apt.clientPhone && <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5"><Phone size={12} /> {apt.clientPhone}</p>}
                      {apt.branch && branches && branches.length > 1 && (
                        <p className="text-xs text-muted-foreground mt-1">{apt.branch.name}</p>
                      )}
                      {apt.notes && <p className="text-xs italic text-muted-foreground mt-1">"{apt.notes}"</p>}
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {apt.service && (
                        <div className="text-right text-sm">
                          <div className="font-semibold">${Number(apt.service.price).toFixed(0)}</div>
                          <div className="text-muted-foreground">{apt.service.durationMinutes} min</div>
                        </div>
                      )}
                      <div className="flex gap-2">
                        {apt.status === "pending" && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/20"
                              onClick={() => handleStatusUpdate(apt.id, "cancelled")}
                              disabled={updateStatus.isPending}
                            >
                              <XCircle className="w-3.5 h-3.5 sm:mr-1" />
                              <span className="hidden sm:inline">Rechazar</span>
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleStatusUpdate(apt.id, "confirmed")}
                              disabled={updateStatus.isPending}
                            >
                              <CheckCircle className="w-3.5 h-3.5 sm:mr-1" />
                              <span className="hidden sm:inline">Confirmar</span>
                            </Button>
                          </>
                        )}
                        {apt.status === "confirmed" && (
                          <Button size="sm" variant="outline" onClick={() => handleStatusUpdate(apt.id, "completed")} disabled={updateStatus.isPending}>
                            Completado
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </ManageLayout>
  );
}
