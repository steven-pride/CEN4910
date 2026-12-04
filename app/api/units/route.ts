import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search")?.trim() || "";
    const page = Math.max(
      1,
      parseInt(searchParams.get("page") || "1", 10)
    );
    const pageSize = Math.max(
      1,
      parseInt(searchParams.get("pageSize") || "100", 10)
    );

    let query = supabase
      .from("unit")
      .select("unit_id, unit_name", { count: "exact" });

    if (search) {
      query = query.ilike("unit_name", `%${search}%`);
    }

    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const { data, count, error } = await query
      .order("unit_name", { ascending: true })
      .range(from, to);

    if (error) {
      return NextResponse.json(
        { error: error.message, code: "DATABASE_ERROR" },
        { status: 500 }
      );
    }

    const totalCount = count ?? (data?.length || 0);
    const totalPages = Math.ceil(totalCount / pageSize) || 1;

    const units = (data ?? []).map((u) => ({
      unitId: u.unit_id,
      name: u.unit_name,
      unit_id: u.unit_id,
      unit_name: u.unit_name,
    }));

    return NextResponse.json(
      {
        data: units,
        pagination: {
          page,
          pageSize,
          totalCount,
          totalPages,
        },
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Internal Server Error",
        code: "SERVER_ERROR",
      },
      { status: 500 }
    );
  }
}