import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// ---------------------------------------------------------------------------
// GET - Read property uses with optional propertyId filtering and pagination
// ---------------------------------------------------------------------------
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);

    // Filters
    const propertyId = searchParams.get("propertyId") || "All";

    // Pagination
    const page = Math.max(
      1,
      parseInt(searchParams.get("page") || "1", 10)
    );

    const pageSize = Math.max(
      1,
      parseInt(searchParams.get("pageSize") || "100", 10)
    );

    // Build property_use query
    let query = supabase
      .from("property_use")
      .select(
        `
          property_use_id,
          property_id,
          property_type_id,
          gross_floor_area,
          weekly_operating_hours,
          workers_on_main_shift,
          number_of_computers,
          percent_heated,
          percent_cooled
        `,
        { count: "exact" }
      );

    // Apply property filter if provided
    if (propertyId !== "All" && propertyId !== "") {
      const propertyIdNumber = Number(propertyId);

      if (!Number.isFinite(propertyIdNumber)) {
        return NextResponse.json(
          {
            error: "Property ID must be a valid number.",
            code: "VALIDATION_ERROR",
          },
          { status: 400 }
        );
      }

      query = query.eq("property_id", propertyIdNumber);
    }

    // Calculate pagination range
    const from = (page - 1) * pageSize;
    const to = from + pageSize - 1;

    const { data, count, error } = await query
      .order("property_use_id", { ascending: true })
      .range(from, to);

    if (error) {
      return NextResponse.json(
        {
          error: error.message,
          code: "DATABASE_ERROR",
        },
        { status: 500 }
      );
    }

    const totalCount = count ?? 0;
    const totalPages = Math.ceil(totalCount / pageSize) || 1;

    const propertyUses = (data || []).map((row) => ({
      propertyUseId: row.property_use_id,
      propertyId: row.property_id,
      propertyTypeId: row.property_type_id,
      grossFloorArea: row.gross_floor_area,
      weeklyOperatingHours: row.weekly_operating_hours,
      workersOnMainShift: row.workers_on_main_shift,
      numberOfComputers: row.number_of_computers,
      percentHeated: row.percent_heated,
      percentCooled: row.percent_cooled,
      // snake_case aliases for direct compatibility with PropertyUseRow
      property_use_id: row.property_use_id,
      property_id: row.property_id,
      gross_floor_area: row.gross_floor_area,
      weekly_operating_hours: row.weekly_operating_hours,
    }));

    return NextResponse.json(
      {
        data: propertyUses,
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
    const message =
      err instanceof Error ? err.message : "Internal Server Error";

    return NextResponse.json(
      {
        error: message,
        code: "SERVER_ERROR",
      },
      { status: 500 }
    );
  }
}
