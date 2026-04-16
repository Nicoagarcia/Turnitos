import { ReactNode, useEffect } from "react";
import { useOwnerAuthCheck } from "@workspace/api-client-react";
import { useLocation } from "wouter";
import { Loader2 } from "lucide-react";

interface ManageAuthGuardProps {
  slug: string;
  children: ReactNode;
}

export function ManageAuthGuard({ slug, children }: ManageAuthGuardProps) {
  const [, navigate] = useLocation();
  const { data, isLoading } = useOwnerAuthCheck(slug, {
    query: {
      retry: false,
      staleTime: 30 * 1000,
    },
  });

  useEffect(() => {
    if (!isLoading && data && !data.authenticated) {
      navigate(`/manage/${slug}/login`);
    }
  }, [isLoading, data, slug, navigate]);

  if (isLoading) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!data?.authenticated) {
    return (
      <div className="min-h-[100dvh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return <>{children}</>;
}
