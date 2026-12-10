"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AuditLogDTO,
  InquiryDTO,
  PublicBlogDTO,
  PublicClientDTO,
  PublicProjectDTO,
  SafeUserDTO,
} from "@/lib/dto";

async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) {
    throw new Error(json.error || `Request failed (${res.status})`);
  }
  return json as T;
}

export function useAdminProjects(filters: { category?: string; search?: string; page?: number; limit?: number }) {
  const qs = new URLSearchParams();
  if (filters.category && filters.category !== "all") qs.set("category", filters.category);
  if (filters.search?.trim()) qs.set("search", filters.search.trim());
  if (filters.page) qs.set("page", String(filters.page));
  if (filters.limit) qs.set("limit", String(filters.limit));
  return useQuery({
    queryKey: ["admin", "projects", filters],
    queryFn: () => apiFetch<{ projects: PublicProjectDTO[]; total: number }>(`/api/admin/projects?${qs.toString()}`),
  });
}

export function useAdminClients() {
  return useQuery({
    queryKey: ["admin", "clients"],
    queryFn: () => apiFetch<{ clients: PublicClientDTO[] }>("/api/admin/clients"),
  });
}

export function useAdminBlogs() {
  return useQuery({
    queryKey: ["admin", "blogs"],
    queryFn: () => apiFetch<{ blogs: PublicBlogDTO[] }>("/api/admin/blogs"),
  });
}

export function useAdminInquiries(filters: { status?: string; search?: string; page?: number }) {
  const qs = new URLSearchParams();
  if (filters.status && filters.status !== "all") qs.set("status", filters.status);
  if (filters.search?.trim()) qs.set("search", filters.search.trim());
  if (filters.page) qs.set("page", String(filters.page));
  return useQuery({
    queryKey: ["admin", "inquiries", filters],
    queryFn: () => apiFetch<{ inquiries: InquiryDTO[]; total: number }>(`/api/admin/inquiries?${qs.toString()}`),
  });
}

export function useAdminSettings() {
  return useQuery({
    queryKey: ["admin", "settings"],
    queryFn: () => apiFetch<{ settings: Record<string, string> }>("/api/admin/settings"),
  });
}

export function useAdminUsers(enabled: boolean) {
  return useQuery({
    queryKey: ["admin", "users"],
    enabled,
    queryFn: () => apiFetch<{ users: SafeUserDTO[] }>("/api/admin/users"),
  });
}

export function useAdminAuditLogs(enabled: boolean, page = 1) {
  return useQuery({
    queryKey: ["admin", "audit-logs", page],
    enabled,
    queryFn: () => apiFetch<{ logs: AuditLogDTO[]; total: number }>(`/api/admin/audit-logs?page=${page}&limit=25`),
  });
}

export function useAdminMutation(invalidateKeys: string[]) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ url, method, body }: { url: string; method: "POST" | "PUT" | "DELETE"; body?: unknown }) => {
      return apiFetch<Record<string, unknown>>(url, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
    },
    onSuccess: () => {
      for (const k of invalidateKeys) {
        qc.invalidateQueries({ queryKey: ["admin", k] });
      }
    },
  });
}

export async function uploadImageFile(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch("/api/upload", { method: "POST", body: fd });
  const json = await res.json();
  if (!res.ok || !json.success || !json.url) {
    throw new Error(json.error || "Image upload failed");
  }
  return String(json.url);
}
