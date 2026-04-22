import { useMutation, useQuery } from "@tanstack/react-query";
import type { UseMutationOptions, UseQueryOptions } from "@tanstack/react-query";
import { customFetch } from "./custom-fetch";
import type { ErrorType } from "./custom-fetch";

export interface AdminLoginBody {
  user: string;
  password: string;
}

export interface AdminLoginResponse {
  ok: boolean;
  user: string;
}

export interface AdminAuthStatus {
  authenticated: boolean;
  user?: string | null;
}

export interface AdminLogoutResponse {
  ok: boolean;
}

// -- Auth check --

export const getAdminAuthCheckQueryKey = () =>
  [`/api/admin/auth/check`] as const;

export const adminAuthCheck = (): Promise<AdminAuthStatus> =>
  customFetch<AdminAuthStatus>(`/api/admin/auth/check`, {
    method: "GET",
  });

type AdminAuthCheckQueryOptions = Omit<
  UseQueryOptions<AdminAuthStatus, ErrorType<unknown>, AdminAuthStatus>,
  "queryKey" | "queryFn"
>;

export const useAdminAuthCheck = (
  options?: { query?: AdminAuthCheckQueryOptions },
) => {
  return useQuery({
    queryKey: getAdminAuthCheckQueryKey(),
    queryFn: () => adminAuthCheck(),
    ...options?.query,
  });
};

// -- Login --

export const adminLogin = (body: AdminLoginBody): Promise<AdminLoginResponse> =>
  customFetch<AdminLoginResponse>(`/api/admin/auth`, {
    method: "POST",
    body: JSON.stringify(body),
  });

export const useAdminLogin = (
  options?: UseMutationOptions<AdminLoginResponse, ErrorType<unknown>, AdminLoginBody>,
) => {
  return useMutation({
    mutationFn: (body: AdminLoginBody) => adminLogin(body),
    ...options,
  });
};

// -- Logout --

export const adminLogout = (): Promise<AdminLogoutResponse> =>
  customFetch<AdminLogoutResponse>(`/api/admin/auth/logout`, {
    method: "POST",
  });

export const useAdminLogout = (
  options?: UseMutationOptions<AdminLogoutResponse, ErrorType<unknown>, void>,
) => {
  return useMutation({
    mutationFn: () => adminLogout(),
    ...options,
  });
};
