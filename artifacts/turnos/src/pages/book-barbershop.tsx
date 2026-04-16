import { useParams, useLocation } from "wouter";
import { useListBarbershops, useListBarbershopBranches } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { MapPin, Scissors, ArrowRight, Loader2 } from "lucide-react";
import { useEffect } from "react";

export default function BookBarbershopPage() {
  const { barbershopSlug } = useParams();
  const [, setLocation] = useLocation();

  const { data: shops, isLoading: loadingShops } = useListBarbershops();
  const shop = shops?.find(s => s.slug === barbershopSlug);

  const { data: branches, isLoading: loadingBranches } = useListBarbershopBranches(
    shop?.id ?? 0,
    { query: { enabled: !!shop?.id } }
  );

  // Auto-redirect if only 1 branch
  useEffect(() => {
    if (branches && branches.length === 1 && shop) {
      setLocation(`/book/${shop.slug}/${branches[0].id}`);
    }
  }, [branches, shop, setLocation]);

  if (loadingShops || (shop && loadingBranches)) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-background p-4 text-center">
        <h1 className="text-2xl font-serif font-bold mb-2">Shop not found</h1>
        <p className="text-muted-foreground mb-6">We couldn't find a barbershop with that URL.</p>
        <Button onClick={() => setLocation("/")}>Go Home</Button>
      </div>
    );
  }

  // If redirecting, show a spinner instead of the selector briefly
  if (branches?.length === 1) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-background flex flex-col">
      <div className="flex-1 max-w-3xl w-full mx-auto px-4 py-12 md:py-24">
        <div className="text-center mb-12">
          {shop.logoUrl ? (
            <img src={shop.logoUrl} alt={shop.name} className="w-24 h-24 rounded-full mx-auto mb-6 object-cover border-4 border-card shadow-lg" />
          ) : (
            <div className="w-24 h-24 rounded-full bg-primary/10 text-primary mx-auto mb-6 flex items-center justify-center border-4 border-card shadow-lg">
              <Scissors size={32} />
            </div>
          )}
          <h1 className="text-4xl font-serif font-bold text-foreground mb-4">{shop.name}</h1>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto">{shop.description}</p>
        </div>

        {branches && branches.length > 1 && (
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-center mb-6">Select a Location</h2>
            <div className="grid gap-4">
              {branches.map(branch => (
                <button
                  key={branch.id}
                  onClick={() => setLocation(`/book/${shop.slug}/${branch.id}`)}
                  className="text-left w-full focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 rounded-xl"
                  disabled={!branch.isActive}
                >
                  <Card className={`transition-all ${branch.isActive ? 'hover:border-primary hover:shadow-md cursor-pointer' : 'opacity-50 cursor-not-allowed'}`}>
                    <CardContent className="p-6 flex items-center justify-between">
                      <div>
                        <h3 className="font-bold text-lg mb-1">{branch.name}</h3>
                        <div className="flex items-center text-muted-foreground text-sm">
                          <MapPin size={16} className="mr-1.5" />
                          {branch.address}, {branch.city}
                        </div>
                      </div>
                      <ArrowRight className="text-muted-foreground" />
                    </CardContent>
                  </Card>
                </button>
              ))}
            </div>
          </div>
        )}

        {branches?.length === 0 && (
          <div className="text-center py-12 bg-muted rounded-xl">
            <p className="text-muted-foreground">This shop currently has no active locations.</p>
          </div>
        )}
      </div>
    </div>
  );
}
