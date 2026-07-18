"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function DashboardPage() {
  const { user, loading, logout } = useAuth();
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

  return (
    <div className="min-h-screen">
      <header className="border-b bg-background">
        <div className="container flex h-16 items-center justify-between">
          <span className="text-lg font-semibold">Job Tracker</span>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">{user.fullName}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                logout();
                router.replace("/login");
              }}
            >
              Sign out
            </Button>
          </div>
        </div>
      </header>

      <main className="container py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">
            Welcome, {user.fullName}
          </h1>
          <p className="text-muted-foreground">
            Your job application command center.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Applications</CardTitle>
              <CardDescription>Track and search your applications</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Track companies, roles, and application status.
              </p>
              <Button asChild size="sm">
                <Link href="/applications">Open applications</Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Interviews</CardTitle>
              <CardDescription>Manage interview rounds</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Schedule rounds, track feedback, and record outcomes.
              </p>
              <Button asChild size="sm">
                <Link href="/applications">View by application</Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Account</CardTitle>
              <CardDescription>Signed in</CardDescription>
            </CardHeader>
            <CardContent className="space-y-1 text-sm">
              <p>
                <span className="text-muted-foreground">Name: </span>
                {user.fullName}
              </p>
              <p>
                <span className="text-muted-foreground">Email: </span>
                {user.email}
              </p>
              <p>
                <span className="text-muted-foreground">Role: </span>
                {user.role}
              </p>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
