import { apiFetch } from "@/lib/api";
import type { Interview, InterviewRequest } from "@/lib/types";

export function listInterviews(applicationId: number): Promise<Interview[]> {
  return apiFetch<Interview[]>(
    `/api/applications/${applicationId}/interviews`,
    { auth: true }
  );
}

export function getInterview(
  applicationId: number,
  interviewId: number
): Promise<Interview> {
  return apiFetch<Interview>(
    `/api/applications/${applicationId}/interviews/${interviewId}`,
    { auth: true }
  );
}

export function createInterview(
  applicationId: number,
  body: InterviewRequest
): Promise<Interview> {
  return apiFetch<Interview>(
    `/api/applications/${applicationId}/interviews`,
    { method: "POST", body, auth: true }
  );
}

export function updateInterview(
  applicationId: number,
  interviewId: number,
  body: InterviewRequest
): Promise<Interview> {
  return apiFetch<Interview>(
    `/api/applications/${applicationId}/interviews/${interviewId}`,
    { method: "PUT", body, auth: true }
  );
}

export function deleteInterview(
  applicationId: number,
  interviewId: number
): Promise<void> {
  return apiFetch<void>(
    `/api/applications/${applicationId}/interviews/${interviewId}`,
    { method: "DELETE", auth: true }
  );
}
