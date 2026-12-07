"use client";

import { useEffect, useState } from "react";

export type Unit = {
  unitId: number;
  name: string;
};

type UnitsResponse = {
  data: Unit[];
  error?: string;
  pagination: {
    page: number;
    totalPages: number;
  };
};

const PAGE_SIZE = 100;

export async function fetchUnits(
  fetcher: typeof fetch = fetch
): Promise<Unit[]> {
  const units: Unit[] = [];
  let totalPages = 1;

  for (let page = 1; page <= totalPages; page += 1) {
    const response = await fetcher(
      `/api/units?page=${page}&pageSize=${PAGE_SIZE}`,
      {
        method: "GET",
        cache: "no-store",
      }
    );
    const result = (await response.json()) as UnitsResponse;

    if (!response.ok) {
      throw new Error(result.error || "Unable to load unit options.");
    }

    if (
      result.pagination.page !== page ||
      result.pagination.totalPages < page ||
      (page > 1 && result.pagination.totalPages !== totalPages)
    ) {
      throw new Error("Unable to load all unit options.");
    }

    totalPages = result.pagination.totalPages;
    units.push(...result.data);
  }

  return units;
}

export function unitNameForId(
  unitId: number | null,
  units: Unit[],
  fallback = "Unknown unit"
): string {
  if (unitId === null) {
    return "—";
  }

  return units.find((unit) => unit.unitId === unitId)?.name ?? fallback;
}

export function useUnits() {
  const [state, setState] = useState<{
    units: Unit[];
    loading: boolean;
    error: string;
  }>({ units: [], loading: true, error: "" });

  useEffect(() => {
    let active = true;

    fetchUnits().then(
      (units) => {
        if (active) setState({ units, loading: false, error: "" });
      },
      (error: unknown) => {
        if (active) {
          setState({
            units: [],
            loading: false,
            error: error instanceof Error ? error.message : "Unable to load unit options.",
          });
        }
      }
    );

    return () => {
      active = false;
    };
  }, []);

  return state;
}