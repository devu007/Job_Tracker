export type Role = "USER" | "ADMIN";

export interface UserResponse {
  id: number;
  email: string;
  fullName: string;
  role: Role;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  tokenType: string;
  user: UserResponse;
}

export interface ApiError {
  timestamp: string;
  status: number;
  error: string;
  message: string;
  path: string;
  fieldErrors?: Record<string, string>;
}

export type ApplicationStatus =
  | "SAVED"
  | "APPLIED"
  | "INTERVIEWING"
  | "OFFER"
  | "REJECTED"
  | "WITHDRAWN";

export interface Application {
  id: number;
  company: string;
  jobTitle: string;
  status: ApplicationStatus;
  location: string | null;
  jobUrl: string | null;
  source: string | null;
  salary: string | null;
  appliedDate: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApplicationRequest {
  company: string;
  jobTitle: string;
  status: ApplicationStatus;
  location?: string | null;
  jobUrl?: string | null;
  source?: string | null;
  salary?: string | null;
  appliedDate?: string | null;
  notes?: string | null;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export type InterviewType =
  | "PHONE_SCREEN"
  | "TECHNICAL"
  | "BEHAVIORAL"
  | "SYSTEM_DESIGN"
  | "HR"
  | "CULTURE_FIT"
  | "FINAL"
  | "OTHER";

export type InterviewStatus =
  | "SCHEDULED"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW";

export type InterviewMode = "ONSITE" | "REMOTE" | "PHONE";

export interface Interview {
  id: number;
  applicationId: number;
  roundNumber: number;
  interviewType: InterviewType;
  status: InterviewStatus;
  scheduledAt: string | null;
  durationMinutes: number | null;
  mode: InterviewMode | null;
  location: string | null;
  meetingLink: string | null;
  interviewer: string | null;
  feedback: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface InterviewRequest {
  roundNumber: number;
  interviewType: InterviewType;
  status: InterviewStatus;
  scheduledAt?: string | null;
  durationMinutes?: number | null;
  mode?: InterviewMode | null;
  location?: string | null;
  meetingLink?: string | null;
  interviewer?: string | null;
  feedback?: string | null;
  notes?: string | null;
}
