import { Link } from "wouter";
import { useListBarbershops } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Scissors, CalendarCheck, Clock, ShieldCheck, ArrowRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function LandingPage() {
  const { data: barbershops, isLoading } = useListBarbershops();

  return (
    <div className="min-h-screen bg-background flex flex-col font-sans">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center">
              <Scissors size={18} />
            </div>
            <span className="font-serif font-bold text-xl tracking-tight">TurnoFácil</span>
          </div>
          <nav className="flex items-center gap-4">
            <Link href="/admin" className="text-sm font-medium hover:text-primary transition-colors">
              Admin Login
            </Link>
            <Button asChild size="sm" className="rounded-full px-6">
              <a href="#demo">Try Demo</a>
            </Button>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1">
        <section className="py-20 md:py-32 px-4 relative overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/10 via-background to-background"></div>
          <div className="container mx-auto max-w-5xl text-center space-y-8">
            <h1 className="text-5xl md:text-7xl font-serif font-bold text-foreground leading-tight">
              The Booking Experience <br/> Your Salon Deserves.
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              TurnoFácil is the premium appointment platform for modern barbershops and hair salons. Fast, professional, and reassuringly reliable.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-8">
              <Button asChild size="lg" className="rounded-full px-8 h-14 text-base shadow-lg shadow-primary/20">
                <a href="#demo">
                  Try the Demo <ArrowRight className="ml-2 h-4 w-4" />
                </a>
              </Button>
              <Button asChild variant="outline" size="lg" className="rounded-full px-8 h-14 text-base">
                <Link href="/admin">Salon Owners: Login</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="py-20 bg-muted/30 px-4">
          <div className="container mx-auto max-w-5xl">
            <div className="text-center mb-16">
              <h2 className="text-3xl font-serif font-bold mb-4">Crafted for Excellence</h2>
              <p className="text-muted-foreground">Everything you need to manage your salon, without the clutter.</p>
            </div>
            <div className="grid md:grid-cols-3 gap-8">
              <Card className="border-none shadow-sm bg-card/50 hover:bg-card transition-colors">
                <CardContent className="pt-6">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center mb-6">
                    <CalendarCheck size={24} />
                  </div>
                  <h3 className="font-bold text-lg mb-2">Frictionless Booking</h3>
                  <p className="text-muted-foreground leading-relaxed">A clean, multi-step flow that converts visitors into confirmed appointments.</p>
                </CardContent>
              </Card>
              <Card className="border-none shadow-sm bg-card/50 hover:bg-card transition-colors">
                <CardContent className="pt-6">
                  <div className="w-12 h-12 rounded-xl bg-secondary/10 text-secondary flex items-center justify-center mb-6">
                    <Clock size={24} />
                  </div>
                  <h3 className="font-bold text-lg mb-2">Smart Availability</h3>
                  <p className="text-muted-foreground leading-relaxed">Automatically manages time slots, durations, and overlapping appointments.</p>
                </CardContent>
              </Card>
              <Card className="border-none shadow-sm bg-card/50 hover:bg-card transition-colors">
                <CardContent className="pt-6">
                  <div className="w-12 h-12 rounded-xl bg-chart-3/10 text-chart-3 flex items-center justify-center mb-6">
                    <ShieldCheck size={24} />
                  </div>
                  <h3 className="font-bold text-lg mb-2">Premium Experience</h3>
                  <p className="text-muted-foreground leading-relaxed">Your brand front and center. No ads, no distractions, just your services.</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Demo Section */}
        <section id="demo" className="py-24 px-4">
          <div className="container mx-auto max-w-4xl">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-serif font-bold mb-4">Experience the Booking Flow</h2>
              <p className="text-muted-foreground">Select a demo barbershop below to see what your clients will experience.</p>
            </div>

            {isLoading ? (
              <div className="grid sm:grid-cols-2 gap-4">
                {[1, 2].map(i => (
                  <Skeleton key={i} className="h-24 rounded-xl" />
                ))}
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-4">
                {barbershops?.map(shop => (
                  <Link key={shop.id} href={`/book/${shop.slug}`}>
                    <Card className="hover:border-primary/50 hover:shadow-md transition-all cursor-pointer group h-full">
                      <CardContent className="p-6 flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center overflow-hidden border">
                          {shop.logoUrl ? (
                            <img src={shop.logoUrl} alt={shop.name} className="w-full h-full object-cover" />
                          ) : (
                            <Scissors className="text-muted-foreground opacity-50" />
                          )}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-bold text-lg group-hover:text-primary transition-colors">{shop.name}</h3>
                          <p className="text-sm text-muted-foreground line-clamp-1">{shop.description || 'Premium Salon'}</p>
                        </div>
                        <ArrowRight className="text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity -translate-x-2 group-hover:translate-x-0" />
                      </CardContent>
                    </Card>
                  </Link>
                ))}
                {barbershops?.length === 0 && (
                  <div className="col-span-2 text-center py-12 bg-muted/50 rounded-xl border border-dashed">
                    <p className="text-muted-foreground">No demo shops available yet.</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="border-t py-12 bg-card text-center text-muted-foreground">
        <p className="font-serif italic">&copy; {new Date().getFullYear()} TurnoFácil. Elevated booking experiences.</p>
      </footer>
    </div>
  );
}
