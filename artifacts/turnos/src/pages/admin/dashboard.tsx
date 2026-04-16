import { AdminLayout } from "@/components/admin/layout";
import { useListBarbershops, useGetDashboardStats, useGetUpcomingAppointments } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { Users, DollarSign, CalendarCheck, Clock, Loader2 } from "lucide-react";
import { format } from "date-fns";

export default function AdminDashboard() {
  const { data: shops, isLoading: loadingShops } = useListBarbershops();
  const [selectedShopId, setSelectedShopId] = useState<string>("");

  const activeShopId = selectedShopId || (shops?.[0]?.id.toString() ?? "");

  const { data: stats, isLoading: loadingStats } = useGetDashboardStats(
    { barbershopId: Number(activeShopId) },
    { query: { enabled: !!activeShopId } }
  );

  const { data: appointments, isLoading: loadingAppointments } = useGetUpcomingAppointments(
    { barbershopId: Number(activeShopId), limit: 5 },
    { query: { enabled: !!activeShopId } }
  );

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold">Dashboard</h1>
            <p className="text-muted-foreground">Overview of your barbershop's performance.</p>
          </div>

          <div className="w-full sm:w-64">
            {shops && shops.length > 0 && (
              <Select value={activeShopId} onValueChange={setSelectedShopId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a shop" />
                </SelectTrigger>
                <SelectContent>
                  {shops.map(shop => (
                    <SelectItem key={shop.id} value={shop.id.toString()}>{shop.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
        </div>

        {loadingStats || loadingShops ? (
          <div className="py-12 flex justify-center">
            <Loader2 className="animate-spin text-primary w-8 h-8" />
          </div>
        ) : stats ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-6 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Today's Appointments</p>
                    <p className="text-3xl font-bold">{stats.totalAppointmentsToday}</p>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center">
                    <CalendarCheck size={24} />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Pending Confirmations</p>
                    <p className="text-3xl font-bold">{stats.pendingAppointments}</p>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-secondary/10 text-secondary flex items-center justify-center">
                    <Clock size={24} />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Revenue (This Week)</p>
                    <p className="text-3xl font-bold">${stats.totalRevenue.toFixed(2)}</p>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-chart-3/10 text-chart-3 flex items-center justify-center">
                    <DollarSign size={24} />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-6 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground mb-1">Total Appointments</p>
                    <p className="text-3xl font-bold">{stats.totalAppointmentsThisWeek}</p>
                  </div>
                  <div className="w-12 h-12 rounded-full bg-chart-4/10 text-chart-4 flex items-center justify-center">
                    <Users size={24} />
                  </div>
                </CardContent>
              </Card>
            </div>

            <h2 className="text-xl font-bold mt-8 mb-4">Upcoming Appointments</h2>
            <Card>
              <div className="divide-y">
                {appointments?.length === 0 && (
                  <div className="p-6 text-center text-muted-foreground">
                    No upcoming appointments found.
                  </div>
                )}
                {appointments?.map(apt => (
                  <div key={apt.id} className="p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-muted flex flex-col items-center justify-center text-sm font-bold">
                        <span className="text-xs font-normal text-muted-foreground uppercase leading-none">{format(new Date(apt.date), 'MMM')}</span>
                        <span className="leading-tight">{format(new Date(apt.date), 'dd')}</span>
                      </div>
                      <div>
                        <p className="font-bold">{apt.clientName}</p>
                        <p className="text-sm text-muted-foreground">{apt.service?.name} • {apt.time}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                        apt.status === 'confirmed' ? 'bg-primary/10 text-primary' : 
                        apt.status === 'pending' ? 'bg-secondary/10 text-secondary' : 'bg-muted text-muted-foreground'
                      }`}>
                        {apt.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </>
        ) : (
          <div className="py-12 text-center text-muted-foreground">
            No stats available. Create a barbershop first.
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
