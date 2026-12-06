import { NextResponse } from "next/server";
import {
  authorizationFailureResponse,
  getRequestAuthorization,
} from "@/lib/auth";

export async function GET() {
  try {
    const { supabase, failure } = await getRequestAuthorization();

    if (failure) return authorizationFailureResponse(failure);

    const { data, error } = await supabase
      .from("property_type")
      .select("property_type_id, property_type_name")
      .order("property_type_name", { ascending: true });

    if (error) {
      return NextResponse.json(
        { error: error.message, code: "DATABASE_ERROR" },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        data: (data ?? []).map((row) => ({
          propertyTypeId: row.property_type_id,
          propertyTypeName: row.property_type_name,
        })),
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Internal Server Error";

    return NextResponse.json(
      { error: message, code: "SERVER_ERROR" },
      { status: 500 }
    );
  }
}