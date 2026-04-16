import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useOwnerLogin, useListBarbershops, getOwnerAuthCheckQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Scissors, Lock, AlertCircle, Loader2, Eye, EyeOff } from "lucide-react";

export default function ManageLogin() {
  const { slug } = useParams<{ slug: string }>();
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();

  const { data: shops } = useListBarbershops();
  const shop = shops?.find((s) => s.slug === slug);

  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loginMutation = useOwnerLogin({
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: getOwnerAuthCheckQueryKey(slug) });
      navigate(`/manage/${slug}`);
    },
    onError: (err: any) => {
      const msg = err?.data?.message ?? err?.message ?? "PIN incorrecto. Intentá de nuevo.";
      setErrorMsg(msg);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!pin.trim()) {
      setErrorMsg("Ingresá el PIN.");
      return;
    }
    loginMutation.mutate({ slug, pin });
  };

  return (
    <div className="min-h-[100dvh] bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Scissors className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl font-serif font-bold">
            {shop ? shop.name : "Panel del dueño"}
          </h1>
          <p className="text-muted-foreground text-sm mt-1">Ingresá tu PIN para acceder.</p>
        </div>

        {/* Card */}
        <div className="bg-card border rounded-2xl p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1.5 block">PIN de acceso</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type={showPin ? "text" : "password"}
                  value={pin}
                  onChange={(e) => {
                    setPin(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="••••"
                  className="pl-9 pr-10 text-center tracking-[0.3em] text-lg font-mono"
                  autoFocus
                  maxLength={20}
                />
                <button
                  type="button"
                  onClick={() => setShowPin((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPin ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="flex items-center gap-2 text-destructive text-sm bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2">
                <AlertCircle size={16} />
                {errorMsg}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={loginMutation.isPending}>
              {loginMutation.isPending ? (
                <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Ingresando...</>
              ) : (
                "Ingresar"
              )}
            </Button>
          </form>
        </div>

        <p className="text-center text-xs text-muted-foreground mt-4">
          ¿No tenés tu PIN? Contactá al administrador de TurnoFácil.
        </p>
      </div>
    </div>
  );
}
