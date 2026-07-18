"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Trash2 } from "lucide-react";

import { useAuth } from "@/lib/auth-context";
import { ApiRequestError } from "@/lib/api";
import {
  deleteInterview,
  getInterview,
  updateInterview,
} from "@/lib/interviews";
import type { InterviewRequest } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  InterviewForm,
  type InterviewFormValues,
} from "../../interview-form";

function toLocalDatetime(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function EditInterviewPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams<{ id: string; interviewId: string }>();
  const applicationId = Number(params.id);
  const interviewId = Number(params.interviewId);

  const [defaults, setDefaults] = useState<Partial<InterviewFormValues> | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [user, authLoading, router]);

  useEffect(() => {
    if (!user || Number.isNaN(applicationId) || Number.isNaN(interviewId))
      return;
    let active = true;
    getInterview(applicationId, interviewId)
      .then((i) => {
        if (!active) return;
        setDefaults({
          roundNumber: i.roundNumber,
          interviewType: i.interviewType,
          status: i.status,
          scheduledAt: toLocalDatetime(i.scheduledAt),
          durationMinutes: i.durationMinutes ?? ("" as unknown as undefined),
          mode: i.mode ?? ("__NONE__" as InterviewFormValues["mode"]),
          location: i.location ?? "",
          meetingLink: i.meetingLink ?? "",
          interviewer: i.interviewer ?? "",
          feedback: i.feedback ?? "",
          notes: i.notes ?? "",
        });
      })
      .catch((err) => {
        const message =
          err instanceof ApiRequestError
            ? err.message
            : "Failed to load interview";
        toast.error(message);
        router.replace(`/applications/${applicationId}/interviews`);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, applicationId, interviewId, router]);

  async function handleSubmit(body: InterviewRequest) {
    await updateInterview(applicationId, interviewId, body);
    toast.success("Interview updated");
    router.push(`/applications/${applicationId}/interviews`);
  }

  async function handleDelete() {
    if (!window.confirm("Delete this interview? This cannot be undone.")) {
      return;
    }
    setDeleting(true);
    try {
      await deleteInterview(applicationId, interviewId);
      toast.success("Interview deleted");
      router.push(`/applications/${applicationId}/interviews`);
    } catch (err) {
      const message =
        err instanceof ApiRequestError ? err.message : "Failed to delete";
      toast.error(message);
      setDeleting(false);
    }
  }

  if (authLoading || !user || loading || !defaults) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-muted-foreground">Loading...</p>
      </main>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="border-b bg-background">
        <div className="container flex h-16 items-center justify-between">
          <Link href="/dashboard" className="text-lg font-semibold">
            Job Tracker
          </Link>
          <span className="text-sm text-muted-foreground">{user.fullName}</span>
        </div>
      </header>

      <main className="container max-w-3xl py-10">
        <Button asChild variant="ghost" size="sm" className="mb-4">
          <Link href={`/applications/${applicationId}/interviews`}>
            <ArrowLeft className="h-4 w-4" />
            Back to interviews
          </Link>
        </Button>

        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>Edit interview</CardTitle>
              <CardDescription>Update the details below.</CardDescription>
            </div>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleDelete}
              disabled={deleting}
            >
              <Trash2 className="h-4 w-4" />
              {deleting ? "Deleting..." : "Delete"}
            </Button>
          </CardHeader>
          <CardContent>
            <InterviewForm
              defaultValues={defaults}
              submitLabel="Save changes"
              onSubmit={handleSubmit}
            />
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
