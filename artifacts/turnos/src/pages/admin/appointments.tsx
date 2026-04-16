import { AdminLayout } from "@/components/admin/layout";
import { useListAppointments, useUpdateAppointment, getListAppointmentsQueryKey, useListBarbershops } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Calendar as CalendarIcon, Clock, User, Phone, CheckCircle, XCircle } from "lucide-react";
import { useState } from "react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Badge } from "@/components/ui/badge";

export default function AdminAppointments() {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const { data: shops } = useListBarbershops();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: appointments, isLoading } = useListAppointments({
    status: statusFilter !== "all" ? statusFilter : undefined
  });

  const updateStatus = useUpdateAppointment();

  const handleStatusUpdate = (id: number, status: 'confirmed' | 'cancelled' | 'completed') => {
    updateStatus.mutate({
      id,
      data: { status }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAppointmentsQueryKey() });
        toast({ title: `Appointment ${status}` });
      }
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return 'bg-primary/10 text-primary border-primary/20';
      case 'pending': return 'bg-secondary/10 text-secondary border-secondary/20';
      case 'cancelled': return 'bg-destructive/10 text-destructive border-destructive/20';
      case 'completed': return 'bg-muted text-muted-foreground border-border';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  return (
    <AdminLayout>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-serif font-bold">Appointments</h1>
          <p className="text-muted-foreground">Manage all booking requests.</p>
        </div>

        <div className="flex gap-2">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Filter Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="confirmed">Confirmed</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : appointments?.length === 0 ? (
        <div className="text-center py-20 bg-card border border-dashed rounded-xl">
          <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
            <CalendarIcon className="text-muted-foreground" size={32} />
          </div>
          <h2 className="text-xl font-bold mb-2">No appointments found</h2>
          <p className="text-muted-foreground">Adjust your filters to see more results.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {appointments?.map(apt => (
            <Card key={apt.id} className="overflow-hidden">
              <CardContent className="p-0 flex flex-col md:flex-row">
                <div className="bg-muted/50 p-6 md:w-48 flex flex-row md:flex-col items-center justify-center md:justify-start gap-4 md:border-r border-b md:border-b-0">
                  <div className="text-center">
                    <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">{format(new Date(apt.date), 'MMM yyyy')}</p>
                    <p className="text-4xl font-serif font-bold text-foreground">{format(new Date(apt.date), 'dd')}</p>
                  </div>
                  <div className="flex items-center gap-1.5 text-primary font-medium bg-background px-3 py-1 rounded-full text-sm shadow-sm">
                    <Clock size={14} /> {apt.time}
                  </div>
                </div>
                
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-bold text-xl">{apt.service?.name}</h3>
                        <Badge variant="outline" className={getStatusColor(apt.status)}>{apt.status}</Badge>
                      </div>
                      <p className="text-muted-foreground text-sm flex items-center gap-1"><User size={14}/> {apt.clientName}</p>
                      {apt.clientPhone && <p className="text-muted-foreground text-sm flex items-center gap-1 mt-1"><Phone size={14}/> {apt.clientPhone}</p>}
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-lg">${apt.service?.price?.toFixed(2)}</p>
                      <p className="text-sm text-muted-foreground">{apt.service?.durationMinutes} min</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t pt-4 mt-auto">
                    <p className="text-xs text-muted-foreground">Booked at {apt.branch?.name}</p>
                    
                    <div className="flex gap-2">
                      {apt.status === 'pending' && (
                        <>
                          <Button size="sm" variant="outline" className="text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/20" onClick={() => handleStatusUpdate(apt.id, 'cancelled')}>
                            <XCircle className="w-4 h-4 mr-1" /> Decline
                          </Button>
                          <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90" onClick={() => handleStatusUpdate(apt.id, 'confirmed')}>
                            <CheckCircle className="w-4 h-4 mr-1" /> Confirm
                          </Button>
                        </>
                      )}
                      {apt.status === 'confirmed' && (
                        <Button size="sm" variant="outline" onClick={() => handleStatusUpdate(apt.id, 'completed')}>
                          Mark Completed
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
    </AdminLayout>
  );
}
