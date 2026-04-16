import { useParams, Link } from "wouter";
import { ManageLayout } from "@/components/manage/layout";
import {
  useListBarbershops,
  useGetDashboardStats,
  useGetUpcomingAppointments,
  useUpdateAppointment,
  getListAppointmentsQueryKey,
  getGetDashboardStatsQueryKey,
  getGetUpcomingAppointmentsQueryKey,
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Loader2, CalendarDays, Clock, User, Phone, CheckCircle, XCircle, TrendingUp, AlertCircle } from "lucide-react";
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

export default function ManageDashboard() {
  const { slug } = useParams<{ slug: string }>();
  const { data: shops, isLoading: loadingShops } = useListBarbershops();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const shop = shops?.find((s) => s.slug === slug);

  const { data: stats, isLoading: loadingStats } = useGetDashboardStats(
    { barbershopId: shop?.id ?? 0 },
    { query: { enabled: !!shop } }
  );

  const { data: upcoming, isLoading: loadingUpcoming } = useGetUpcomingAppointments(
    { barbershopId: shop?.id ?? 0, limit: 10 },
    { query: { enabled: !!shop } }
  );

  const updateStatus = useUpdateAppointment();

  const handleStatusUpdate = (id: number, status: "confirmed" | "cancelled" | "completed") => {
    updateStatus.mutate(
      { id, data: { status } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey() });
          if (shop) {
            queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey({ barbershopId: shop.id }) });
            queryClient.invalidateQueries({ queryKey: getGetUpcomingAppointmentsQueryKey({ barbershopId: shop.id, limit: 10 }) });
          }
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
          <p className="text-muted-foreground">No existe ninguna peluquería con el identificador <code className="bg-muted px-1.5 py-0.5 rounded">{slug}</code>.</p>
        </div>
      </ManageLayout>
    );
  }

  const todayStr = new Date().toLocaleDateString("es-AR", { weekday: "long", day: "numeric", month: "long" });

  return (
    <ManageLayout barbershopSlug={slug} barbershopName={shop.name}>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <p className="text-sm text-muted-foreground capitalize mb-1">{todayStr}</p>
          <h1 className="text-3xl font-serif font-bold">Bienvenido</h1>
          <p className="text-muted-foreground">Este es el panel de gestión de {shop.name}.</p>
        </div>

        {/* Stats */}
        {loadingStats ? (
          <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
        ) : stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm text-muted-foreground">Hoy</p>
                  <CalendarDays className="w-4 h-4 text-primary" />
                </div>
                <p className="text-3xl font-serif font-bold">{stats.totalAppointmentsToday}</p>
                <p className="text-xs text-muted-foreground mt-1">turnos</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm text-muted-foreground">Pendientes</p>
                  <Clock className="w-4 h-4 text-amber-500" />
                </div>
                <p className="text-3xl font-serif font-bold">{stats.pendingAppointments}</p>
                <p className="text-xs text-muted-foreground mt-1">por confirmar</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm text-muted-foreground">Esta semana</p>
                  <TrendingUp className="w-4 h-4 text-primary" />
                </div>
                <p className="text-3xl font-serif font-bold">{stats.totalAppointmentsThisWeek}</p>
                <p className="text-xs text-muted-foreground mt-1">turnos</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm text-muted-foreground">Ingresos</p>
                  <span className="text-xs font-medium text-muted-foreground">$</span>
                </div>
                <p className="text-3xl font-serif font-bold">${stats.totalRevenue.toFixed(0)}</p>
                <p className="text-xs text-muted-foreground mt-1">completados</p>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Upcoming Appointments */}
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold font-serif">Próximos turnos</h2>
            <Button variant="outline" size="sm" asChild>
              <Link href={`/manage/${slug}/appointments`}>Ver todos</Link>
            </Button>
          </div>

          {loadingUpcoming ? (
            <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
          ) : !upcoming || upcoming.length === 0 ? (
            <div className="text-center py-12 bg-card border border-dashed rounded-xl">
              <CalendarDays className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No hay turnos próximos.</p>
              <p className="text-sm text-muted-foreground mt-1">Compartí tu link de reservas para empezar a recibir clientes.</p>
              <Button variant="outline" size="sm" className="mt-4" asChild>
                <Link href={`/book/${slug}`}>Ver página de reservas</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {upcoming.map((apt) => (
                <Card key={apt.id} className="overflow-hidden">
                  <CardContent className="p-0 flex flex-col sm:flex-row">
                    {/* Date column */}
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
                      <div>
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <h3 className="font-semibold">{apt.service?.name}</h3>
                          <Badge variant="outline" className={`text-xs ${statusClass(apt.status)}`}>{statusLabel(apt.status)}</Badge>
                        </div>
                        <p className="text-sm text-muted-foreground flex items-center gap-1"><User size={12} /> {apt.clientName}</p>
                        {apt.clientPhone && <p className="text-sm text-muted-foreground flex items-center gap-1 mt-0.5"><Phone size={12} /> {apt.clientPhone}</p>}
                        {apt.branch && shop.branches && shop.branches.length > 1 && (
                          <p className="text-xs text-muted-foreground mt-1">{apt.branch.name}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {apt.status === "pending" && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/20"
                              onClick={() => handleStatusUpdate(apt.id, "cancelled")}
                              disabled={updateStatus.isPending}
                            >
                              <XCircle className="w-3.5 h-3.5 mr-1" />
                              Rechazar
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleStatusUpdate(apt.id, "confirmed")}
                              disabled={updateStatus.isPending}
                            >
                              <CheckCircle className="w-3.5 h-3.5 mr-1" />
                              Confirmar
                            </Button>
                          </>
                        )}
                        {apt.status === "confirmed" && (
                          <Button size="sm" variant="outline" onClick={() => handleStatusUpdate(apt.id, "completed")} disabled={updateStatus.isPending}>
                            Marcar completado
                          </Button>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Quick link */}
        <div className="bg-card border rounded-xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-semibold mb-1">Link de reservas</h3>
            <p className="text-sm text-muted-foreground">Compartí este link con tus clientes para que puedan reservar online.</p>
            <code className="text-xs bg-muted px-2 py-1 rounded mt-2 inline-block">/book/{slug}</code>
          </div>
          <Button variant="outline" asChild className="shrink-0">
            <Link href={`/book/${slug}`}>Abrir</Link>
          </Button>
        </div>
      </div>
    </ManageLayout>
  );
}
