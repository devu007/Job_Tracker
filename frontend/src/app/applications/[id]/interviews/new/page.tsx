"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";

import { useAuth } from "@/lib/auth-context";
import { createInterview } from "@/lib/interviews";
import type { InterviewRequest } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { InterviewForm } from "../interview-form";

export default function NewInterviewPage() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const applicationId = Number(params.id);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-muted-foreground">Loading...</p>
      </main>
    );
  }

  async function handleSubmit(body: InterviewRequest) {
    await createInterview(applicationId, body);
    toast.success("Interview added");
    router.push(`/applications/${applicationId}/interviews`);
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
          <CardHeader>
            <CardTitle>Add interview</CardTitle>
            <CardDescription>
              Record a new interview round for this application.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <InterviewForm
              submitLabel="Add interview"
              onSubmit={handleSubmit}
            />
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
