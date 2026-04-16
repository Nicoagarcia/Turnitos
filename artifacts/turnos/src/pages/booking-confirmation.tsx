import { useParams, Link } from "wouter";
import { useGetAppointment } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Calendar, Clock, MapPin, Scissors, ArrowRight } from "lucide-react";
import { format } from "date-fns";

export default function BookingConfirmationPage() {
  const { appointmentId } = useParams();
  const id = Number(appointmentId);

  const { data: appointment, isLoading } = useGetAppointment(id, { query: { enabled: !!id } });

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-background">
        <div className="animate-pulse w-16 h-16 bg-primary/20 rounded-full" />
      </div>
    );
  }

  if (!appointment) return <div>Appointment not found</div>;

  return (
    <div className="min-h-[100dvh] bg-background flex flex-col font-sans py-12 px-4">
      <div className="max-w-md w-full mx-auto animate-in fade-in zoom-in duration-500">
        
        <div className="text-center mb-8">
          <div className="w-20 h-20 bg-primary/10 text-primary rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h1 className="text-4xl font-serif font-bold text-foreground mb-2">Confirmed!</h1>
          <p className="text-lg text-muted-foreground">You're all set, {appointment.clientName.split(' ')[0]}.</p>
        </div>

        <Card className="border-t-4 border-t-primary shadow-xl overflow-hidden mb-8 relative">
          <div className="absolute -left-3 top-1/2 w-6 h-6 bg-background rounded-full border-r -translate-y-1/2" />
          <div className="absolute -right-3 top-1/2 w-6 h-6 bg-background rounded-full border-l -translate-y-1/2" />
          
          <CardContent className="p-0">
            <div className="p-6 border-b border-dashed">
              <h2 className="text-center font-bold text-xl mb-6">{appointment.branch?.barbershop?.name || 'TurnoFácil Salon'}</h2>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center border-r">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Date</p>
                  <p className="font-bold flex items-center justify-center gap-1.5"><Calendar size={14} className="text-primary"/> {format(new Date(appointment.date), 'MMM dd')}</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Time</p>
                  <p className="font-bold flex items-center justify-center gap-1.5"><Clock size={14} className="text-primary"/> {appointment.time}</p>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-4 bg-muted/10">
              <div className="flex items-start gap-3">
                <Scissors className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium">{appointment.service?.name}</p>
                  <p className="text-sm text-muted-foreground">{appointment.service?.durationMinutes} min • ${appointment.service?.price.toFixed(2)}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-muted-foreground shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium">{appointment.branch?.name}</p>
                  <p className="text-sm text-muted-foreground">{appointment.branch?.address}, {appointment.branch?.city}</p>
                </div>
              </div>
            </div>

            <div className="p-6 bg-muted/30 border-t flex items-center justify-center">
              <div className="flex flex-col items-center">
                {/* Fake QR Code visual */}
                <div className="w-32 h-32 bg-white border p-2 rounded-lg grid grid-cols-4 grid-rows-4 gap-1 mb-3">
                  {[...Array(16)].map((_, i) => (
                    <div key={i} className={`bg-foreground rounded-sm ${Math.random() > 0.5 ? 'opacity-100' : 'opacity-20'}`} />
                  ))}
                </div>
                <p className="text-xs text-muted-foreground uppercase tracking-widest font-mono">ID: {appointment.id.toString().padStart(6, '0')}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Button asChild variant="outline" className="w-full h-12 rounded-full">
          <Link href="/">Back to Home</Link>
        </Button>
      </div>
    </div>
  );
}
