import type { InterviewType, InterviewStatus, InterviewMode } from "@/lib/types";

export const INTERVIEW_TYPES: InterviewType[] = [
  "PHONE_SCREEN",
  "TECHNICAL",
  "BEHAVIORAL",
  "SYSTEM_DESIGN",
  "HR",
  "CULTURE_FIT",
  "FINAL",
  "OTHER",
];

export const TYPE_LABELS: Record<InterviewType, string> = {
  PHONE_SCREEN: "Phone Screen",
  TECHNICAL: "Technical",
  BEHAVIORAL: "Behavioral",
  SYSTEM_DESIGN: "System Design",
  HR: "HR",
  CULTURE_FIT: "Culture Fit",
  FINAL: "Final",
  OTHER: "Other",
};

export const INTERVIEW_STATUSES: InterviewStatus[] = [
  "SCHEDULED",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
];

export const STATUS_LABELS: Record<InterviewStatus, string> = {
  SCHEDULED: "Scheduled",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  NO_SHOW: "No Show",
};

export const STATUS_BADGE_CLASSES: Record<InterviewStatus, string> = {
  SCHEDULED: "bg-blue-100 text-blue-700",
  COMPLETED: "bg-green-100 text-green-700",
  CANCELLED: "bg-zinc-200 text-zinc-600",
  NO_SHOW: "bg-red-100 text-red-700",
};

export const INTERVIEW_MODES: InterviewMode[] = ["ONSITE", "REMOTE", "PHONE"];

export const MODE_LABELS: Record<InterviewMode, string> = {
  ONSITE: "Onsite",
  REMOTE: "Remote",
  PHONE: "Phone",
};
