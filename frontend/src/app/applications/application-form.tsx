"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";

import { ApiRequestError } from "@/lib/api";
import {
  APPLICATION_STATUSES,
  STATUS_LABELS,
} from "@/lib/application-meta";
import type { ApplicationRequest } from "@/lib/types";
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

const schema = z.object({
  company: z.string().min(1, "Company is required").max(255),
  jobTitle: z.string().min(1, "Job title is required").max(255),
  status: z.enum([
    "SAVED",
    "APPLIED",
    "INTERVIEWING",
    "OFFER",
    "REJECTED",
    "WITHDRAWN",
  ]),
  location: z.string().max(255).optional(),
  jobUrl: z
    .union([z.string().url("Enter a valid URL"), z.literal("")])
    .optional(),
  source: z.string().max(255).optional(),
  salary: z.string().max(255).optional(),
  appliedDate: z.string().optional(),
  notes: z.string().max(10000).optional(),
});

export type ApplicationFormValues = z.infer<typeof schema>;

function emptyToNull(value: string | undefined): string | null {
  if (value == null) return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

interface ApplicationFormProps {
  defaultValues?: Partial<ApplicationFormValues>;
  submitLabel: string;
  onSubmit: (body: ApplicationRequest) => Promise<void>;
}

export function ApplicationForm({
  defaultValues,
  submitLabel,
  onSubmit,
}: ApplicationFormProps) {
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors },
  } = useForm<ApplicationFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      company: "",
      jobTitle: "",
      status: "SAVED",
      location: "",
      jobUrl: "",
      source: "",
      salary: "",
      appliedDate: "",
      notes: "",
      ...defaultValues,
    },
  });

  async function submit(values: ApplicationFormValues) {
    setSubmitting(true);
    try {
      await onSubmit({
        company: values.company.trim(),
        jobTitle: values.jobTitle.trim(),
        status: values.status,
        location: emptyToNull(values.location),
        jobUrl: emptyToNull(values.jobUrl),
        source: emptyToNull(values.source),
        salary: emptyToNull(values.salary),
        appliedDate: emptyToNull(values.appliedDate),
        notes: emptyToNull(values.notes),
      });
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.fieldErrors) {
          for (const [field, message] of Object.entries(err.fieldErrors)) {
            setError(field as keyof ApplicationFormValues, { message });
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
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="company">Company</Label>
          <Input id="company" placeholder="Acme Inc." {...register("company")} />
          {errors.company && (
            <p className="text-sm text-destructive">{errors.company.message}</p>
          )}
        </div>
        <div className="space-y-2">
          <Label htmlFor="jobTitle">Job title</Label>
          <Input
            id="jobTitle"
            placeholder="Backend Engineer"
            {...register("jobTitle")}
          />
          {errors.jobTitle && (
            <p className="text-sm text-destructive">{errors.jobTitle.message}</p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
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
                  {APPLICATION_STATUSES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {STATUS_LABELS[s]}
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
        <div className="space-y-2">
          <Label htmlFor="appliedDate">Applied date</Label>
          <Input id="appliedDate" type="date" {...register("appliedDate")} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="location">Location</Label>
          <Input
            id="location"
            placeholder="Remote / City"
            {...register("location")}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="source">Source</Label>
          <Input
            id="source"
            placeholder="LinkedIn, Referral, ..."
            {...register("source")}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="salary">Salary / CTC</Label>
          <Input id="salary" placeholder="e.g. 20 LPA" {...register("salary")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="jobUrl">Job URL</Label>
          <Input
            id="jobUrl"
            placeholder="https://..."
            {...register("jobUrl")}
          />
          {errors.jobUrl && (
            <p className="text-sm text-destructive">{errors.jobUrl.message}</p>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="notes">Notes</Label>
        <Textarea
          id="notes"
          rows={4}
          placeholder="Anything worth remembering..."
          {...register("notes")}
        />
      </div>

      <Button type="submit" disabled={submitting}>
        {submitting ? "Saving..." : submitLabel}
      </Button>
    </form>
  );
}
