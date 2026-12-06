"use client";

import Link from "next/link";
import { TableCell, TableRow } from "@/components/ui/table";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Reading } from "@/lib/types/readings";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function ReadingRow({
  reading,
  canEdit,
  deleting,
  onDelete,
}: {
  reading: Reading;
  canEdit: boolean;
  deleting: boolean;
  onDelete: (readingId: number) => void;
}) {
  const dateLabel = reading.endDate
    ? `${reading.startDate} → ${reading.endDate}`
    : reading.startDate;

  return (
    <TableRow>
      <TableCell className="font-medium">{dateLabel}</TableCell>
      <TableCell className="tabular-nums">{reading.usage}</TableCell>
      <TableCell>{reading.unit ?? "—"}</TableCell>
      <TableCell className="tabular-nums">
        {reading.cost !== null ? usd.format(reading.cost) : "—"}
      </TableCell>
      <TableCell>
        <div className="flex justify-end gap-2">
          {canEdit && (
            <>
              <Link
                href={`/reading/${reading.meterReadingId}/edit`}
                className={cn(buttonVariants({ size: "sm", variant: "outline" }))}
              >
                Edit
              </Link>
              <Button
                size="sm"
                variant="destructive"
                disabled={deleting}
                onClick={() => onDelete(reading.meterReadingId)}
              >
                {deleting ? "Deleting..." : "Delete"}
              </Button>
            </>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}