"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { buttonVariants } from "@/components/ui/button";
import { ReadingRow } from "@/app/property/components/meters/ReadingRow";
import { Heading } from "@/app/ui/Heading";
import type { Reading } from "@/lib/types/readings";
import { cn } from "@/lib/utils";

type Props = {
  meterId: number;
  meterName: string;
  meterType: string | null;
  canEdit: boolean;
};

export function ReadingsPanel({ meterId, meterName, meterType, canEdit }: Props) {
  const router = useRouter();
  const [readings, setReadings] = useState<Reading[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    fetch(`/api/meters/${meterId}/readings?limit=100`, { cache: "no-store" })
      .then(async (response) => {
        const json = await response.json();
        if (!response.ok) throw new Error(json.error || "Unable to load readings.");
        return json.data ?? [];
      })
      .then((data) => {
        if (active) {
          setError("");
          setReadings(data);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Unable to load readings.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [meterId]);

  async function handleDelete(readingId: number) {
    if (!window.confirm("Delete this meter reading? This cannot be undone.")) {
      return;
    }

    try {
      setDeletingId(readingId);
      setError("");

      const response = await fetch(`/api/readings/${readingId}`, {
        method: "DELETE",
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to delete meter reading.");
      }

      setReadings((currentReadings) =>
        currentReadings.filter((reading) => reading.meterReadingId !== readingId)
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete meter reading.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-3">
      <Heading level={6}>
        Telemetry Readings Log for Meter #{meterId} ({meterType ?? "Unspecified"}) — {meterName}
      </Heading>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {loading ? (
        <p className="text-sm text-muted-foreground">Loading readings…</p>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Reading Period</TableHead>
              <TableHead>Usage Quantity</TableHead>
              <TableHead>Quantity Unit</TableHead>
              <TableHead>Billed Cost ($)</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {readings.length === 0 && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={5} className="py-6 text-center text-sm text-muted-foreground">
                  No readings recorded for this meter.
                </TableCell>
              </TableRow>
            )}

            {readings.map((r) => (
              <ReadingRow
                key={r.meterReadingId}
                reading={r}
                canEdit={canEdit}
                deleting={deletingId === r.meterReadingId}
                onDelete={handleDelete}
              />
            ))}
          </TableBody>
        </Table>
      )}

      <Link
        href={`/reading/new?meterId=${meterId}`}
        className={cn(buttonVariants({ size: "sm" }), "inline-flex items-center gap-2")}
      >
        <Plus className="size-4 shrink-0" />
        Add Meter Reading
      </Link>
    </div>
  );
}