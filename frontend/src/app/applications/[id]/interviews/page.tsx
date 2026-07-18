"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, Plus } from "lucide-react";

import { useAuth } from "@/lib/auth-context";
import { ApiRequestError } from "@/lib/api";
import { getApplication } from "@/lib/applications";
import { listInterviews } from "@/lib/interviews";
import {
  TYPE_LABELS,
  STATUS_LABELS,
  STATUS_BADGE_CLASSES,
  MODE_LABELS,
} from "@/lib/interview-meta";
import type { Application, Interview } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function InterviewsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const applicationId = Number(params.id);

  const [application, setApplication] = useState<Application | null>(null);
  const [items, setItems] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [user, authLoading, router]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [app, interviews] = await Promise.all([
        getApplication(applicationId),
        listInterviews(applicationId),
      ]);
      setApplication(app);
      setItems(interviews);
    } catch (err) {
      const message =
        err instanceof ApiRequestError ? err.message : "Failed to load interviews";
      toast.error(message);
      router.replace("/applications");
    } finally {
      setLoading(false);
    }
  }, [applicationId, router]);

  useEffect(() => {
    if (!user || Number.isNaN(applicationId)) return;
    load();
  }, [user, applicationId, load]);

  if (authLoading || !user || loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-muted-foreground">Loading...</p>
      </main>
    );
  }

  function formatSchedule(interview: Interview) {
    if (!interview.scheduledAt) return "-";
    const d = new Date(interview.scheduledAt);
    return d.toLocaleString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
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

      <main className="container py-10">
        <Button asChild variant="ghost" size="sm" className="mb-4">
          <Link href="/applications">
            <ArrowLeft className="h-4 w-4" />
            Back to applications
          </Link>
        </Button>

        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Interviews</h1>
            {application && (
              <p className="text-muted-foreground">
                {application.company} &mdash; {application.jobTitle}
              </p>
            )}
          </div>
          <Button asChild>
            <Link href={`/applications/${applicationId}/interviews/new`}>
              <Plus className="h-4 w-4" />
              Add interview
            </Link>
          </Button>
        </div>

        {items.length === 0 ? (
          <div className="rounded-lg border border-dashed py-16 text-center">
            <p className="text-sm text-muted-foreground">
              No interviews recorded yet.
            </p>
            <Button asChild variant="outline" className="mt-4">
              <Link href={`/applications/${applicationId}/interviews/new`}>
                Add your first interview
              </Link>
            </Button>
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Round</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Scheduled</th>
                  <th className="px-4 py-3 font-medium">Mode</th>
                  <th className="px-4 py-3 font-medium">Interviewer</th>
                </tr>
              </thead>
              <tbody>
                {items.map((interview) => (
                  <tr
                    key={interview.id}
                    className="cursor-pointer border-t hover:bg-muted/40"
                    onClick={() =>
                      router.push(
                        `/applications/${applicationId}/interviews/${interview.id}/edit`
                      )
                    }
                  >
                    <td className="px-4 py-3 font-medium">
                      {interview.roundNumber}
                    </td>
                    <td className="px-4 py-3">
                      {TYPE_LABELS[interview.interviewType]}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant="outline"
                        className={STATUS_BADGE_CLASSES[interview.status]}
                      >
                        {STATUS_LABELS[interview.status]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {formatSchedule(interview)}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {interview.mode ? MODE_LABELS[interview.mode] : "-"}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {interview.interviewer ?? "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
