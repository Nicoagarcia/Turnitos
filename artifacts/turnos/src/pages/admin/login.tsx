import { useState } from "react";
import { useLocation } from "wouter";
import { useAdminLogin, getAdminAuthCheckQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Shield, User, Lock, AlertCircle, Loader2 } from "lucide-react";

export default function AdminLogin() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();

  const [user, setUser] = useState("");
  const [password, setPassword] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loginMutation = useAdminLogin({
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: getAdminAuthCheckQueryKey() });
      navigate("/admin");
    },
    onError: (err: any) => {
      const msg = err?.data?.message ?? err?.message ?? "Credenciales inválidas.";
      setErrorMsg(msg);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!user.trim() || !password) {
      setErrorMsg("Ingresá usuario y contraseña.");
      return;
    }
    loginMutation.mutate({ user: user.trim(), password });
  };

  return (
    <div className="min-h-[100dvh] bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Shield className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-2xl font-serif font-bold">Panel de administrador</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Ingresá con las credenciales configuradas en el servidor.
          </p>
        </div>

        <div className="bg-card border rounded-2xl p-6 shadow-sm">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1.5 block">Usuario</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="text"
                  value={user}
                  onChange={(e) => {
                    setUser(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="admin"
                  className="pl-9"
                  autoFocus
                  autoComplete="username"
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-medium mb-1.5 block">Contraseña</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrorMsg(null);
                  }}
                  placeholder="••••••••"
                  className="pl-9"
                  autoComplete="current-password"
                />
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
          Configurá el usuario y contraseña con <code className="font-mono">pnpm gen-secrets</code>.
        </p>
      </div>
    </div>
  );
}
