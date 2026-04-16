import { useParams, useLocation } from "wouter";
import { useGetBarbershop, useGetBranch, useListBranchServices, useGetBranchAvailability, useCreateAppointment } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, ArrowLeft, Calendar as CalendarIcon, Clock, Check, Info } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { format, addDays } from "date-fns";
import { Calendar } from "@/components/ui/calendar";

const clientInfoSchema = z.object({
  clientName: z.string().min(2, "Name is required"),
  clientEmail: z.string().email("Valid email is required").optional().or(z.literal("")),
  clientPhone: z.string().min(6, "Phone is required"),
  notes: z.string().optional(),
});

export default function BookingFlowPage() {
  const { barbershopSlug, branchId } = useParams();
  const [, setLocation] = useLocation();
  const bId = Number(branchId);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedServiceId, setSelectedServiceId] = useState<number | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [selectedTime, setSelectedTime] = useState<string | null>(null);

  // Queries
  const { data: branch, isLoading: loadingBranch } = useGetBranch(bId, { query: { enabled: !!bId } });
  const { data: services, isLoading: loadingServices } = useListBranchServices(bId, { query: { enabled: !!bId } });
  
  // Only query shop to check paymentEnabled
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
    defaultValues: {
      clientName: "",
      clientEmail: "",
      clientPhone: "",
      notes: "",
    }
  });

  const selectedService = services?.find(s => s.id === selectedServiceId);

  function onSubmit(values: z.infer<typeof clientInfoSchema>) {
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

  if (loadingBranch || loadingServices) {
    return <div className="min-h-[100dvh] flex items-center justify-center"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;
  }

  if (!branch) return <div>Branch not found</div>;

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
          <div className="w-10"></div> {/* Spacer for centering */}
        </div>
        
        {/* Progress Bar */}
        <div className="h-1 w-full bg-muted">
          <div className="h-full bg-primary transition-all duration-300 ease-in-out" style={{ width: `${(step / 4) * 100}%` }} />
        </div>
      </header>

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-8 pb-32">
        
        {/* STEP 1: SERVICE */}
        {step === 1 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div>
              <h1 className="text-3xl font-serif font-bold mb-2">Select Service</h1>
              <p className="text-muted-foreground">What can we do for you today?</p>
            </div>
            
            <div className="grid gap-3">
              {services?.filter(s => s.isActive).map(service => (
                <button
                  key={service.id}
                  onClick={() => {
                    setSelectedServiceId(service.id);
                    setStep(2);
                  }}
                  className="text-left w-full focus:outline-none"
                >
                  <Card className={`transition-all hover:border-primary hover:shadow-md ${selectedServiceId === service.id ? 'border-primary ring-1 ring-primary' : ''}`}>
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <h3 className="font-bold text-lg">{service.name}</h3>
                        <p className="text-sm text-muted-foreground line-clamp-1">{service.description}</p>
                      </div>
                      <div className="text-right ml-4 shrink-0">
                        <div className="font-bold">${service.price.toFixed(2)}</div>
                        <div className="text-sm text-muted-foreground">{service.durationMinutes} min</div>
                      </div>
                    </CardContent>
                  </Card>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 2: DATE & TIME */}
        {step === 2 && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div>
              <h1 className="text-3xl font-serif font-bold mb-2">Choose Time</h1>
              <p className="text-muted-foreground">When would you like to come in?</p>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              <div>
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(d) => { if(d) { setSelectedDate(d); setSelectedTime(null); } }}
                  disabled={(date) => date < new Date(new Date().setHours(0,0,0,0)) || date > addDays(new Date(), 30)}
                  className="rounded-xl border shadow-sm bg-card p-3"
                />
              </div>
              
              <div>
                <h3 className="font-bold mb-4 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-primary" /> 
                  Available Slots
                </h3>
                
                {loadingAvail ? (
                  <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
                ) : availability?.slots.length === 0 ? (
                  <div className="text-center py-8 bg-muted rounded-xl text-muted-foreground text-sm">
                    No available slots on this day.
                  </div>
                ) : (
                  <div className="grid grid-cols-3 gap-2">
                    {availability?.slots.map(slot => (
                      <Button
                        key={slot.time}
                        variant={selectedTime === slot.time ? "default" : "outline"}
                        className={!slot.available ? 'opacity-50 cursor-not-allowed line-through' : ''}
                        disabled={!slot.available}
                        onClick={() => setSelectedTime(slot.time)}
                      >
                        {slot.time}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: DETAILS */}
        {step === 3 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div>
              <h1 className="text-3xl font-serif font-bold mb-2">Your Details</h1>
              <p className="text-muted-foreground">We just need a few details to confirm.</p>
            </div>

            <Card>
              <CardContent className="p-6">
                <Form {...form}>
                  <form className="space-y-4" id="client-form" onSubmit={(e) => { e.preventDefault(); setStep(4); }}>
                    <FormField control={form.control} name="clientName" render={({ field }) => (
                      <FormItem><FormLabel>Full Name</FormLabel><FormControl><Input placeholder="John Doe" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                    <div className="grid sm:grid-cols-2 gap-4">
                      <FormField control={form.control} name="clientPhone" render={({ field }) => (
                        <FormItem><FormLabel>Phone Number</FormLabel><FormControl><Input type="tel" placeholder="+1 234 567 8900" {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                      <FormField control={form.control} name="clientEmail" render={({ field }) => (
                        <FormItem><FormLabel>Email (Optional)</FormLabel><FormControl><Input type="email" placeholder="john@example.com" {...field} /></FormControl><FormMessage /></FormItem>
                      )} />
                    </div>
                    <FormField control={form.control} name="notes" render={({ field }) => (
                      <FormItem><FormLabel>Notes for Barber (Optional)</FormLabel><FormControl><Input placeholder="Any special requests?" {...field} /></FormControl><FormMessage /></FormItem>
                    )} />
                  </form>
                </Form>
              </CardContent>
            </Card>
          </div>
        )}

        {/* STEP 4: CONFIRMATION SUMMARY */}
        {step === 4 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div>
              <h1 className="text-3xl font-serif font-bold mb-2">Confirm Booking</h1>
              <p className="text-muted-foreground">Please review your appointment details.</p>
            </div>

            <Card className="border-primary/20 shadow-md">
              <CardContent className="p-6 space-y-6">
                <div className="flex justify-between items-start pb-6 border-b">
                  <div>
                    <h3 className="font-bold text-xl">{selectedService?.name}</h3>
                    <p className="text-muted-foreground">{branch.name}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-xl">${selectedService?.price.toFixed(2)}</p>
                    <p className="text-sm text-muted-foreground">{selectedService?.durationMinutes} min</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6 pb-6 border-b">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Date</p>
                    <p className="font-medium flex items-center gap-2"><CalendarIcon className="w-4 h-4 text-primary" /> {format(selectedDate, 'MMM do, yyyy')}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Time</p>
                    <p className="font-medium flex items-center gap-2"><Clock className="w-4 h-4 text-primary" /> {selectedTime}</p>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground mb-1">Client Details</p>
                  <p className="font-medium">{form.getValues().clientName}</p>
                  <p className="text-sm">{form.getValues().clientPhone}</p>
                </div>

                {shop?.paymentEnabled && (
                  <div className="bg-secondary/10 text-secondary p-4 rounded-xl flex items-start gap-3">
                    <Info className="w-5 h-5 shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <p className="font-bold mb-1">Payment Required in Store</p>
                      <p>This shop requires payment upon completion of the service. Your card will not be charged now.</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

      </main>

      {/* Bottom Sticky Action Bar */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-card border-t shadow-[0_-4px_10px_rgba(0,0,0,0.05)] z-50">
        <div className="max-w-3xl mx-auto flex gap-4">
          {step === 2 && (
            <Button className="w-full h-14 text-lg rounded-full" disabled={!selectedTime} onClick={() => setStep(3)}>
              Continue to Details
            </Button>
          )}
          {step === 3 && (
            <Button className="w-full h-14 text-lg rounded-full" onClick={() => form.handleSubmit(() => setStep(4))()}>
              Review Booking
            </Button>
          )}
          {step === 4 && (
            <Button 
              className="w-full h-14 text-lg rounded-full" 
              disabled={createAppointment.isPending}
              onClick={form.handleSubmit(onSubmit)}
            >
              {createAppointment.isPending ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <Check className="w-5 h-5 mr-2" />}
              Confirm Appointment
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
