import { apiFetch } from "@/lib/api";
import type {
  Application,
  ApplicationRequest,
  ApplicationStatus,
  PageResponse,
} from "@/lib/types";

export interface ListApplicationsParams {
  company?: string;
  status?: ApplicationStatus | "";
  page?: number;
  size?: number;
}

export function listApplications(
  params: ListApplicationsParams = {}
): Promise<PageResponse<Application>> {
  const query = new URLSearchParams();
  if (params.company) query.set("company", params.company);
  if (params.status) query.set("status", params.status);
  if (params.page != null) query.set("page", String(params.page));
  if (params.size != null) query.set("size", String(params.size));

  const qs = query.toString();
  return apiFetch<PageResponse<Application>>(
    `/api/applications${qs ? `?${qs}` : ""}`,
    { auth: true }
  );
}

export function getApplication(id: number): Promise<Application> {
  return apiFetch<Application>(`/api/applications/${id}`, { auth: true });
}

export function createApplication(
  body: ApplicationRequest
): Promise<Application> {
  return apiFetch<Application>("/api/applications", {
    method: "POST",
    body,
    auth: true,
  });
}

export function updateApplication(
  id: number,
  body: ApplicationRequest
): Promise<Application> {
  return apiFetch<Application>(`/api/applications/${id}`, {
    method: "PUT",
    body,
    auth: true,
  });
}

export function deleteApplication(id: number): Promise<void> {
  return apiFetch<void>(`/api/applications/${id}`, {
    method: "DELETE",
    auth: true,
  });
}
