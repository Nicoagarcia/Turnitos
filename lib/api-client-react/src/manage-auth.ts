import { useMutation, useQuery } from "@tanstack/react-query";
import type { UseMutationOptions, UseQueryOptions } from "@tanstack/react-query";
import { customFetch } from "./custom-fetch";
import type { ErrorType } from "./custom-fetch";

export interface OwnerLoginBody {
  slug: string;
  pin: string;
}

export interface OwnerLoginResponse {
  ok: boolean;
  barbershopName: string;
}

export interface OwnerAuthStatus {
  authenticated: boolean;
  barbershopName?: string | null;
}

export interface OwnerLogoutResponse {
  ok: boolean;
}

// -- Auth check --

export const getOwnerAuthCheckQueryKey = (slug: string) =>
  [`/api/manage/auth/check`, slug] as const;

export const ownerAuthCheck = (slug: string): Promise<OwnerAuthStatus> =>
  customFetch<OwnerAuthStatus>(`/api/manage/auth/check?slug=${encodeURIComponent(slug)}`, {
    method: "GET",
  });

type OwnerAuthCheckQueryOptions = Omit<
  UseQueryOptions<OwnerAuthStatus, ErrorType<unknown>, OwnerAuthStatus>,
  "queryKey" | "queryFn"
>;

export const useOwnerAuthCheck = (
  slug: string,
  options?: { query?: OwnerAuthCheckQueryOptions },
) => {
  return useQuery({
    queryKey: getOwnerAuthCheckQueryKey(slug),
    queryFn: () => ownerAuthCheck(slug),
    enabled: !!slug,
    ...options?.query,
  });
};

// -- Login --

export const ownerLogin = (body: OwnerLoginBody): Promise<OwnerLoginResponse> =>
  customFetch<OwnerLoginResponse>(`/api/manage/auth`, {
    method: "POST",
    body: JSON.stringify(body),
  });

export const useOwnerLogin = (
  options?: UseMutationOptions<OwnerLoginResponse, ErrorType<unknown>, OwnerLoginBody>,
) => {
  return useMutation({
    mutationFn: (body: OwnerLoginBody) => ownerLogin(body),
    ...options,
  });
};

// -- Logout --

export const ownerLogout = (slug: string): Promise<OwnerLogoutResponse> =>
  customFetch<OwnerLogoutResponse>(`/api/manage/auth/logout`, {
    method: "POST",
    body: JSON.stringify({ slug }),
  });

export const useOwnerLogout = (
  options?: UseMutationOptions<OwnerLogoutResponse, ErrorType<unknown>, string>,
) => {
  return useMutation({
    mutationFn: (slug: string) => ownerLogout(slug),
    ...options,
  });
};
