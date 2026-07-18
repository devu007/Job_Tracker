"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, CalendarDays, Trash2 } from "lucide-react";

import { useAuth } from "@/lib/auth-context";
import { ApiRequestError } from "@/lib/api";
import {
  deleteApplication,
  getApplication,
  updateApplication,
} from "@/lib/applications";
import type { ApplicationRequest } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ApplicationForm,
  type ApplicationFormValues,
} from "../../application-form";

export default function EditApplicationPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const id = Number(params.id);

  const [defaults, setDefaults] = useState<Partial<ApplicationFormValues> | null>(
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
    if (!user || Number.isNaN(id)) return;
    let active = true;
    getApplication(id)
      .then((a) => {
        if (!active) return;
        setDefaults({
          company: a.company,
          jobTitle: a.jobTitle,
          status: a.status,
          location: a.location ?? "",
          jobUrl: a.jobUrl ?? "",
          source: a.source ?? "",
          salary: a.salary ?? "",
          appliedDate: a.appliedDate ?? "",
          notes: a.notes ?? "",
        });
      })
      .catch((err) => {
        const message =
          err instanceof ApiRequestError ? err.message : "Failed to load application";
        toast.error(message);
        router.replace("/applications");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user, id, router]);

  async function handleSubmit(body: ApplicationRequest) {
    await updateApplication(id, body);
    toast.success("Application updated");
    router.push("/applications");
  }

  async function handleDelete() {
    if (!window.confirm("Delete this application? This cannot be undone.")) {
      return;
    }
    setDeleting(true);
    try {
      await deleteApplication(id);
      toast.success("Application deleted");
      router.push("/applications");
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
          <Link href="/applications">
            <ArrowLeft className="h-4 w-4" />
            Back to applications
          </Link>
        </Button>

        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>Edit application</CardTitle>
              <CardDescription>Update the details below.</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href={`/applications/${id}/interviews`}>
                  <CalendarDays className="h-4 w-4" />
                  Interviews
                </Link>
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={handleDelete}
                disabled={deleting}
              >
                <Trash2 className="h-4 w-4" />
                {deleting ? "Deleting..." : "Delete"}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <ApplicationForm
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
