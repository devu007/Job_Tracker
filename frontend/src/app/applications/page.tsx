"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus, Search } from "lucide-react";

import { useAuth } from "@/lib/auth-context";
import { ApiRequestError } from "@/lib/api";
import { listApplications } from "@/lib/applications";
import {
  APPLICATION_STATUSES,
  STATUS_BADGE_CLASSES,
  STATUS_LABELS,
} from "@/lib/application-meta";
import type { Application, ApplicationStatus } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const PAGE_SIZE = 10;
const ALL_STATUSES = "ALL";

export default function ApplicationsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  const [company, setCompany] = useState("");
  const [status, setStatus] = useState<ApplicationStatus | typeof ALL_STATUSES>(
    ALL_STATUSES
  );
  const [page, setPage] = useState(0);

  const [items, setItems] = useState<Application[]>([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
    }
  }, [user, authLoading, router]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await listApplications({
        company: company.trim() || undefined,
        status: status === ALL_STATUSES ? undefined : status,
        page,
        size: PAGE_SIZE,
      });
      setItems(res.content);
      setTotalPages(res.totalPages);
      setTotalElements(res.totalElements);
    } catch (err) {
      const message =
        err instanceof ApiRequestError ? err.message : "Failed to load applications";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [company, status, page]);

  useEffect(() => {
    if (!user) return;
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [user, load]);

  useEffect(() => {
    setPage(0);
  }, [company, status]);

  if (authLoading || !user) {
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

      <main className="container py-10">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Applications</h1>
            <p className="text-muted-foreground">
              {totalElements} application{totalElements === 1 ? "" : "s"} tracked.
            </p>
          </div>
          <Button asChild>
            <Link href="/applications/new">
              <Plus className="h-4 w-4" />
              Add application
            </Link>
          </Button>
        </div>

        <div className="mb-6 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search by company..."
              value={company}
              onChange={(e) => setCompany(e.target.value)}
            />
          </div>
          <Select
            value={status}
            onValueChange={(v) =>
              setStatus(v as ApplicationStatus | typeof ALL_STATUSES)
            }
          >
            <SelectTrigger className="sm:w-56">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_STATUSES}>All statuses</SelectItem>
              {APPLICATION_STATUSES.map((s) => (
                <SelectItem key={s} value={s}>
                  {STATUS_LABELS[s]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <p className="py-16 text-center text-sm text-muted-foreground">
            Loading applications...
          </p>
        ) : items.length === 0 ? (
          <div className="rounded-lg border border-dashed py-16 text-center">
            <p className="text-sm text-muted-foreground">
              No applications found.
            </p>
            <Button asChild variant="outline" className="mt-4">
              <Link href="/applications/new">Add your first application</Link>
            </Button>
          </div>
        ) : (
          <div className="overflow-hidden rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-medium">Company</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Applied</th>
                  <th className="px-4 py-3 font-medium">Location</th>
                </tr>
              </thead>
              <tbody>
                {items.map((a) => (
                  <tr
                    key={a.id}
                    className="cursor-pointer border-t hover:bg-muted/40"
                    onClick={() => router.push(`/applications/${a.id}/edit`)}
                  >
                    <td className="px-4 py-3 font-medium">{a.company}</td>
                    <td className="px-4 py-3">{a.jobTitle}</td>
                    <td className="px-4 py-3">
                      <Badge
                        variant="outline"
                        className={STATUS_BADGE_CLASSES[a.status]}
                      >
                        {STATUS_LABELS[a.status]}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {a.appliedDate ?? "-"}
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {a.location ?? "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-6 flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              Page {page + 1} of {totalPages}
            </span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages - 1}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
