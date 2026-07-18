"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";

import { ApiRequestError } from "@/lib/api";
import {
  INTERVIEW_TYPES,
  TYPE_LABELS,
  INTERVIEW_STATUSES,
  STATUS_LABELS as INTERVIEW_STATUS_LABELS,
  INTERVIEW_MODES,
  MODE_LABELS,
} from "@/lib/interview-meta";
import type { InterviewRequest } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const NONE_VALUE = "__NONE__";

const schema = z.object({
  roundNumber: z.coerce
    .number({ invalid_type_error: "Round number is required" })
    .int()
    .min(1, "Must be at least 1")
    .max(50, "Must be at most 50"),
  interviewType: z.enum([
    "PHONE_SCREEN",
    "TECHNICAL",
    "BEHAVIORAL",
    "SYSTEM_DESIGN",
    "HR",
    "CULTURE_FIT",
    "FINAL",
    "OTHER",
  ]),
  status: z.enum(["SCHEDULED", "COMPLETED", "CANCELLED", "NO_SHOW"]),
  scheduledAt: z.string().optional(),
  durationMinutes: z.union([
    z.coerce.number().int().min(1).max(480),
    z.literal("").transform(() => undefined),
  ]).optional(),
  mode: z.enum(["ONSITE", "REMOTE", "PHONE", "__NONE__"]).optional(),
  location: z.string().max(255).optional(),
  meetingLink: z
    .union([z.string().url("Enter a valid URL"), z.literal("")])
    .optional(),
  interviewer: z.string().max(255).optional(),
  feedback: z.string().max(10000).optional(),
  notes: z.string().max(10000).optional(),
});

export type InterviewFormValues = z.infer<typeof schema>;

function emptyToNull(value: string | undefined): string | null {
  if (value == null) return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

interface InterviewFormProps {
  defaultValues?: Partial<InterviewFormValues>;
  submitLabel: string;
  onSubmit: (body: InterviewRequest) => Promise<void>;
}

export function InterviewForm({
  defaultValues,
  submitLabel,
  onSubmit,
}: InterviewFormProps) {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors },
  } = useForm<InterviewFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      roundNumber: 1,
      interviewType: "TECHNICAL",
      status: "SCHEDULED",
      scheduledAt: "",
      durationMinutes: "" as unknown as undefined,
      mode: NONE_VALUE as InterviewFormValues["mode"],
      location: "",
      meetingLink: "",
      interviewer: "",
      feedback: "",
      notes: "",
      ...defaultValues,
    },
  });

  async function submit(values: InterviewFormValues) {
    setSubmitting(true);
    try {
      const modeValue = values.mode === NONE_VALUE ? null : (values.mode ?? null);
      await onSubmit({
        roundNumber: values.roundNumber,
        interviewType: values.interviewType,
        status: values.status,
        scheduledAt: emptyToNull(values.scheduledAt)
          ? new Date(values.scheduledAt!).toISOString()
          : null,
        durationMinutes:
          typeof values.durationMinutes === "number"
            ? values.durationMinutes
            : null,
        mode: modeValue,
        location: emptyToNull(values.location),
        meetingLink: emptyToNull(values.meetingLink),
        interviewer: emptyToNull(values.interviewer),
        feedback: emptyToNull(values.feedback),
        notes: emptyToNull(values.notes),
      });
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.fieldErrors) {
          for (const [field, message] of Object.entries(err.fieldErrors)) {
            setError(field as keyof InterviewFormValues, { message });
          }
        }
        toast.error(err.message);
      } else {
        toast.error("Something went wrong");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="roundNumber">Round</Label>
          <Input
            id="roundNumber"
            type="number"
            min={1}
            max={50}
            {...register("roundNumber")}
          />
          {errors.roundNumber && (
            <p className="text-sm text-destructive">
              {errors.roundNumber.message}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="interviewType">Type</Label>
          <Controller
            control={control}
            name="interviewType"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="interviewType">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {INTERVIEW_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {TYPE_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.interviewType && (
            <p className="text-sm text-destructive">
              {errors.interviewType.message}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="status">Status</Label>
          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="status">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {INTERVIEW_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {INTERVIEW_STATUS_LABELS[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          {errors.status && (
            <p className="text-sm text-destructive">{errors.status.message}</p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="scheduledAt">Scheduled date & time</Label>
          <Input
            id="scheduledAt"
            type="datetime-local"
            {...register("scheduledAt")}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="durationMinutes">Duration (minutes)</Label>
          <Input
            id="durationMinutes"
            type="number"
            min={1}
            max={480}
            placeholder="e.g. 60"
            {...register("durationMinutes")}
          />
          {errors.durationMinutes && (
            <p className="text-sm text-destructive">
              {errors.durationMinutes.message}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="mode">Mode</Label>
          <Controller
            control={control}
            name="mode"
            render={({ field }) => (
              <Select
                value={field.value ?? NONE_VALUE}
                onValueChange={field.onChange}
              >
                <SelectTrigger id="mode">
                  <SelectValue placeholder="Select mode" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE_VALUE}>Not specified</SelectItem>
                  {INTERVIEW_MODES.map((m) => (
                    <SelectItem key={m} value={m}>
                      {MODE_LABELS[m]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="interviewer">Interviewer</Label>
          <Input
            id="interviewer"
            placeholder="Jane Doe"
            {...register("interviewer")}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="location">Location</Label>
          <Input
            id="location"
            placeholder="Office / City"
            {...register("location")}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="meetingLink">Meeting link</Label>
        <Input
          id="meetingLink"
          placeholder="https://meet.example.com/..."
          {...register("meetingLink")}
        />
        {errors.meetingLink && (
          <p className="text-sm text-destructive">
            {errors.meetingLink.message}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="feedback">Feedback</Label>
        <Textarea
          id="feedback"
          rows={3}
          placeholder="Post-interview feedback..."
          {...register("feedback")}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          rows={3}
          placeholder="Prep notes, topics discussed..."
          {...register("notes")}
        />
      </div>

      <Button type="submit" disabled={submitting}>
        {submitting ? "Saving..." : submitLabel}
      </Button>
    </form>
  );
}
