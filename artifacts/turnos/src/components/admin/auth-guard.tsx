import { ReactNode, useEffect } from "react";
import { useAdminAuthCheck } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { Loader2 } from "lucide-react";

interface AdminAuthGuardProps {
  children: ReactNode;
}

export function AdminAuthGuard({ children }: AdminAuthGuardProps) {
  const [, navigate] = useLocation();
  const { data, isLoading } = useAdminAuthCheck({
    query: {
      retry: false,
      staleTime: 30 * 1000,
    },
  });

  useEffect(() => {
    if (!isLoading && data && !data.authenticated) {
      navigate("/admin/login");
    }
  }, [isLoading, data, navigate]);

  if (isLoading || !data?.authenticated) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return <>{children}</>;
}
