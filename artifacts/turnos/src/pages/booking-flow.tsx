import { useParams, useLocation } from "wouter";
import { useGetBarbershop, useGetBranch, useListBranchServices, useGetBranchAvailability, useCreateAppointment } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, ArrowLeft, Calendar as CalendarIcon, Clock, Check, ExternalLink, MessageCircle, CreditCard, Copy } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { format, addDays } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

const clientInfoSchema = z.object({
  clientName: z.string().min(2, "El nombre es requerido"),
  clientEmail: z.string().email("Email inválido").optional().or(z.literal("")),
  clientPhone: z.string().min(6, "El teléfono es requerido"),
  notes: z.string().optional(),
});

export default function BookingFlowPage() {
  const { barbershopSlug, branchId } = useParams();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const bId = Number(branchId);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const { data: branch, isLoading: loadingBranch } = useGetBranch(bId, { query: { enabled: !!bId } });
  const { data: services, isLoading: loadingServices } = useListBranchServices(bId, { query: { enabled: !!bId } });
  const { data: shop } = useGetBarbershop(branch?.barbershopId ?? 0, { query: { enabled: !!branch?.barbershopId } });

  const formattedDate = format(selectedDate, 'yyyy-MM-dd');
  const { data: availability, isLoading: loadingAvail } = useGetBranchAvailability(
    bId,
    { date: formattedDate, serviceId: selectedServiceId ?? undefined },
    { query: { enabled: !!bId && !!selectedServiceId && step >= 2 } }
  );

  const createAppointment = useCreateAppointment();

  const form = useForm<z.infer<typeof clientInfoSchema>>({
    resolver: zodResolver(clientInfoSchema),
    defaultValues: { clientName: "", clientEmail: "", clientPhone: "", notes: "" }
  });

  const selectedService = services?.find(s => s.id === selectedServiceId);

  const hasMp = !!(shop?.mpLink);
  const hasWhatsapp = !!(shop?.whatsappPhone);
  const needsPaymentModal = shop?.paymentEnabled && (hasMp || hasWhatsapp);

  function doCreateAppointment(values: z.infer<typeof clientInfoSchema>) {
    if (!selectedServiceId || !selectedTime) return;
    createAppointment.mutate({
      data: {
        branchId: bId,
        serviceId: selectedServiceId,
        date: formattedDate,
        time: selectedTime,
        ...values,
      }
    }, {
      onSuccess: (data) => {
        setLocation(`/booking-confirmation/${data.id}`);
      }
    });
  }

  function onConfirm() {
    form.handleSubmit((values) => {
      if (needsPaymentModal) {
        // Store form values and show payment modal
        setShowPaymentModal(true);
      } else {
        doCreateAppointment(values);
      }
    })();
  }

  function handlePaymentDone() {
    setShowPaymentModal(false);
    form.handleSubmit(doCreateAppointment)();
  }

  const whatsappText = () => {
    const values = form.getValues();
    const dateStr = format(selectedDate, "dd/MM/yyyy");
    return encodeURIComponent(
      `Hola! Quiero reservar un turno:\n` +
      `📋 Servicio: ${selectedService?.name}\n` +
      `📅 Fecha: ${dateStr} a las ${selectedTime}\n` +
      `👤 Nombre: ${values.clientName}\n` +
      `📱 Tel: ${values.clientPhone}\n\n` +
      `Adjunto comprobante de pago ✅`
    );
  };

  if (loadingBranch || loadingServices) {
    return <div className="min-h-[100dvh] flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  if (!branch) return <div>Sucursal no encontrada</div>;

  return (
    <div className="min-h-[100dvh] bg-background flex flex-col font-sans">
      <header className="border-b bg-card sticky top-0 z-50">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between">
          <Button variant="ghost" size="icon" onClick={() => {
            if (step > 1) setStep(s => (s - 1) as any);
            else setLocation(`/book/${barbershopSlug}`);
          }}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div className="font-bold font-serif">{branch.name}</div>
          <div className="w-10"></div>
        </div>
        <div className="h-1 w-full bg-muted">
          <div className="h-full bg-primary transition-all duration-300 ease-in-out" style={{ width: `${(step / 4) * 100}%` }} />
        </div>
      </header>

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-8 pb-32">

        {/* STEP 1: SERVICIO */}
        {step === 1 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div>
              <h1 className="text-3xl font-serif font-bold mb-2">Elegí el servicio</h1>
              <p className="text-muted-foreground">¿Qué te hacemos hoy?</p>
            </div>
            <div className="grid gap-3">
              {services?.filter(s => s.isActive).map(service => (
                <button key={service.id} onClick={() => { setSelectedServiceId(service.id); setStep(2); }} className="text-left w-full focus:outline-none">
                  <Card className={`transition-all hover:border-primary hover:shadow-md ${selectedServiceId === service.id ? 'border-primary ring-1 ring-primary' : ''}`}>
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <h3 className="font-bold text-lg">{service.name}</h3>
                        {service.description && <p className="text-sm text-muted-foreground line-clamp-1">{service.description}</p>}
                      </div>
                      <div className="text-right ml-4 shrink-0">
                        <div className="font-bold">${Number(service.price).toFixed(0)}</div>
                        <div className="text-sm text-muted-foreground">{service.durationMinutes} min</div>
                      </div>
                    </CardContent>
                  </Card>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 2: FECHA Y HORA */}
        {step === 2 && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div>
              <h1 className="text-3xl font-serif font-bold mb-2">Elegí el horario</h1>
              <p className="text-muted-foreground">¿Cuándo querés venir?</p>
            </div>
            <div className="grid md:grid-cols-2 gap-8">
              <div>
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(d) => { if (d) { setSelectedDate(d); setSelectedTime(null); } }}
                  disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0)) || date > addDays(new Date(), 30)}
                  className="rounded-xl border shadow-sm bg-card p-3"
                />
              </div>
              <div>
                <h3 className="font-bold mb-4 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-primary" />
                  Horarios disponibles
                </h3>
                {loadingAvail ? (
                  <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
                ) : !availability?.slots.length ? (
                  <div className="text-center py-8 bg-muted rounded-xl text-muted-foreground text-sm">No hay turnos disponibles para este día.</div>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {availability.slots.map(slot => (
                      <Button key={slot.time} variant={selectedTime === slot.time ? "default" : "outline"}
                        className={!slot.available ? 'opacity-50 cursor-not-allowed line-through' : ''}
                        disabled={!slot.available} onClick={() => setSelectedTime(slot.time)}>
                        {slot.time}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: TUS DATOS */}
        {step === 3 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div>
              <h1 className="text-3xl font-serif font-bold mb-2">Tus datos</h1>
              <p className="text-muted-foreground">Necesitamos algunos datos para confirmar el turno.</p>
            </div>
            <Card>
              <CardContent className="p-6">
                <Form {...form}>
                  <form className="space-y-4" id="client-form" onSubmit={(e) => { e.preventDefault(); setStep(4); }}>
                    <FormField control={form.control} name="clientName" render={({ field }) => (
                      <FormItem><FormLabel>Nombre completo</FormLabel><FormControl><Input placeholder="Juan García" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <div className="grid sm:grid-cols-2 gap-4">
                      <FormField control={form.control} name="clientPhone" render={({ field }) => (
                        <FormItem><FormLabel>Teléfono</FormLabel><FormControl><Input type="tel" placeholder="+54 11 1234 5678" {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="clientEmail" render={({ field }) => (
                        <FormItem><FormLabel>Email (opcional)</FormLabel><FormControl><Input type="email" placeholder="juan@ejemplo.com" {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                    </div>
                    <FormField control={form.control} name="notes" render={({ field }) => (
                      <FormItem><FormLabel>Notas (opcional)</FormLabel><FormControl><Input placeholder="Algún pedido especial..." {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </form>
                </Form>
              </CardContent>
            </Card>
          </div>
        )}

        {/* STEP 4: CONFIRMAR */}
        {step === 4 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div>
              <h1 className="text-3xl font-serif font-bold mb-2">Confirmá tu turno</h1>
              <p className="text-muted-foreground">Revisá los detalles antes de confirmar.</p>
            </div>
            <Card className="border-primary/20 shadow-md">
              <CardContent className="p-6 space-y-5">
                <div className="flex justify-between items-start pb-5 border-b">
                  <div>
                    <h3 className="font-bold text-xl">{selectedService?.name}</h3>
                    <p className="text-muted-foreground">{branch.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-xl">${Number(selectedService?.price).toFixed(0)}</p>
                    <p className="text-sm text-muted-foreground">{selectedService?.durationMinutes} min</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-5 pb-5 border-b">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Fecha</p>
                    <p className="font-medium flex items-center gap-2"><CalendarIcon className="w-4 h-4 text-primary" />{format(selectedDate, 'dd/MM/yyyy')}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Hora</p>
                    <p className="font-medium flex items-center gap-2"><Clock className="w-4 h-4 text-primary" />{selectedTime}</p>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Cliente</p>
                  <p className="font-medium">{form.getValues().clientName}</p>
                  <p className="text-sm text-muted-foreground">{form.getValues().clientPhone}</p>
                </div>

                {/* Payment info notice */}
                {shop?.paymentEnabled && !hasMp && !hasWhatsapp && (
                  <div className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-xl text-sm">
                    <p className="font-semibold mb-1">Pago requerido en el local</p>
                    <p>Este local requiere pago al finalizar el servicio. No se realizará ningún cobro ahora.</p>
                  </div>
                )}
                {needsPaymentModal && (
                  <div className="bg-primary/5 border border-primary/20 text-foreground p-4 rounded-xl text-sm">
                    <p className="font-semibold mb-1 flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-primary" />
                      Se requiere pago para reservar
                    </p>
                    <p className="text-muted-foreground">Al confirmar, te mostraremos cómo realizar el pago para asegurar el turno.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

      </main>

      {/* Bottom Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-card border-t shadow-[0_-4px_10px_rgba(0,0,0,0.05)] z-50">
        <div className="max-w-3xl mx-auto flex gap-4">
          {step === 2 && (
            <Button className="w-full h-14 text-lg rounded-full" disabled={!selectedTime} onClick={() => setStep(3)}>
              Continuar
            </Button>
          )}
          {step === 3 && (
            <Button className="w-full h-14 text-lg rounded-full" onClick={() => form.handleSubmit(() => setStep(4))()}>
              Revisar reserva
            </Button>
          )}
          {step === 4 && (
            <Button className="w-full h-14 text-lg rounded-full" disabled={createAppointment.isPending} onClick={onConfirm}>
              {createAppointment.isPending ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Check className="w-5 h-5 mr-2" />}
              {needsPaymentModal ? "Continuar con el pago" : "Confirmar turno"}
            </Button>
          )}
        </div>
      </div>

      {/* Payment Modal */}
      <Dialog open={showPaymentModal} onOpenChange={setShowPaymentModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">Realizá el pago</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              Para confirmar tu turno en <strong>{shop?.name}</strong>, realizá el pago por <strong>${Number(selectedService?.price).toFixed(0)}</strong> usando uno de estos métodos:
            </p>

            {/* Mercado Pago */}
            {hasMp && (
              <div className="border rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2 font-semibold">
                  <CreditCard className="w-5 h-5 text-[#009EE3]" />
                  <span>Mercado Pago</span>
                </div>
                <p className="text-sm text-muted-foreground">Pagá directamente por Mercado Pago. El comprobante se guardará automáticamente.</p>
                <Button className="w-full bg-[#009EE3] hover:bg-[#0087c3] text-white" asChild>
                  <a href={shop?.mpLink ?? "#"} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="w-4 h-4 mr-2" />
                    Pagar con Mercado Pago
                  </a>
                </Button>
              </div>
            )}

            {/* WhatsApp */}
            {hasWhatsapp && (
              <div className="border rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2 font-semibold">
                  <MessageCircle className="w-5 h-5 text-[#25D366]" />
                  <span>Transferencia + WhatsApp</span>
                </div>
                {shop?.whatsappAlias && (
                  <div className="bg-muted rounded-lg p-3">
                    <p className="text-xs text-muted-foreground mb-1">Alias de transferencia</p>
                    <div className="flex items-center justify-between">
                      <code className="font-mono font-medium">{shop.whatsappAlias}</code>
                      <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => {
                        navigator.clipboard.writeText(shop?.whatsappAlias ?? "");
                        toast({ title: "Alias copiado" });
                      }}>
                        <Copy className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                )}
                <p className="text-sm text-muted-foreground">Transferí el monto y enviá el comprobante por WhatsApp.</p>
                <Button
                  className="w-full bg-[#25D366] hover:bg-[#1da855] text-white"
                  asChild
                >
                  <a
                    href={`https://wa.me/${shop?.whatsappPhone}?text=${whatsappText()}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle className="w-4 h-4 mr-2" />
                    Enviar comprobante por WhatsApp
                  </a>
                </Button>
              </div>
            )}

            <div className="border-t pt-4">
              <p className="text-xs text-muted-foreground mb-3">Una vez realizado el pago y enviado el comprobante, confirmá tu reserva:</p>
              <Button className="w-full" onClick={handlePaymentDone} disabled={createAppointment.isPending}>
                {createAppointment.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Check className="w-4 h-4 mr-2" />}
                Ya pagué, confirmar turno
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
