"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft } from "lucide-react";

import { useAuth } from "@/lib/auth-context";
import { createApplication } from "@/lib/applications";
import type { ApplicationRequest } from "@/lib/types";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ApplicationForm } from "../application-form";

export default function NewApplicationPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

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

  async function handleSubmit(body: ApplicationRequest) {
    await createApplication(body);
    toast.success("Application added");
    router.push("/applications");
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
          <CardHeader>
            <CardTitle>Add application</CardTitle>
            <CardDescription>
              Track a new job application.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ApplicationForm submitLabel="Add application" onSubmit={handleSubmit} />
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
