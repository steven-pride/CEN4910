import { NextRequest, NextResponse } from "next/server";
import {
  authorizationFailureResponse,
  getRequestAuthorization,
} from "@/lib/auth";
import { canEditProperty, canViewProperty } from "@/lib/property-permissions";
import {
  parseNewPropertyUseFloorArea,
  parseNewPropertyUseFloorAreas,
  parsePropertyUseIds,
  parsePropertyUseFloorAreaUpdates,
} from "@/lib/property-use-floor-area";

type PropertyUseRow = {
  property_use_id: number;
  property_type_id: number;
  gross_floor_area: number | string | null;
  weekly_operating_hours: number | string | null;
  workers_on_main_shift: number | null;
  number_of_computers: number | null;
  percent_heated: number | string | null;
  percent_cooled: number | string | null;
  property_type?:
    | {
        property_type_name: string | null;
        energy_star_eligible: boolean | null;
      }
    | {
        property_type_name: string | null;
        energy_star_eligible: boolean | null;
      }[]
    | null;
};

function mapPropertyUse(row: PropertyUseRow) {
  const type = Array.isArray(row.property_type)
    ? row.property_type[0]
    : row.property_type;

  return {
    propertyUseId: row.property_use_id,
    propertyTypeId: row.property_type_id,
    propertyTypeName: type?.property_type_name ?? null,
    energyStarEligible: type?.energy_star_eligible ?? null,
    grossFloorArea: row.gross_floor_area,
    weeklyOperatingHours: row.weekly_operating_hours,
    workersOnMainShift: row.workers_on_main_shift,
    numberOfComputers: row.number_of_computers,
    percentHeated: row.percent_heated,
    percentCooled: row.percent_cooled,
  };
}

// GET - Read one property
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { supabase, authorization, failure } = await getRequestAuthorization();

    if (failure) return authorizationFailureResponse(failure);

    const propertyId = Number(id);

    if (!Number.isFinite(propertyId)) {
      return NextResponse.json(
        {
          error: "Invalid property ID.",
          code: "VALIDATION_ERROR",
        },
        { status: 400 }
      );
    }

    if (
      !canViewProperty(
        authorization.role,
        authorization.assignedPropertyIds,
        propertyId
      )
    ) {
      return NextResponse.json(
        { error: "Property not found.", code: "NOT_FOUND" },
        { status: 404 }
      );
    }

    const { data, error } = await supabase
      .from("property")
      .select(`
        property_id,
        property_name,
        address_line1,
        address_line2,
        city,
        state_province,
        postal_code,
        irrigated_area,
        year_built,
        occupancy_percent,
        number_of_buildings,
        property_use (
          property_use_id,
          property_type_id,
          gross_floor_area,
          weekly_operating_hours,
          workers_on_main_shift,
          number_of_computers,
          percent_heated,
          percent_cooled,
          property_type (
            property_type_name,
            energy_star_eligible
          )
        )
      `)
      .eq("property_id", propertyId)
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        {
          error: error.message,
          code: "DATABASE_ERROR",
        },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        {
          error: "Property not found.",
          code: "NOT_FOUND",
        },
        { status: 404 }
      );
    }

    const property = {
      propertyId: data.property_id,
      name: data.property_name,
      addressLine1: data.address_line1,
      addressLine2: data.address_line2,
      city: data.city,
      stateProvince: data.state_province,
      postalCode: data.postal_code,
      irrigatedArea: data.irrigated_area,
      yearBuilt: data.year_built,
      occupancyPercent: data.occupancy_percent,
      numberOfBuildings: data.number_of_buildings,
      propertyUses: (data.property_use ?? []).map(mapPropertyUse),
    };

    return NextResponse.json(
      { data: property },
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

// PATCH - Update one property
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { supabase, authorization, failure } = await getRequestAuthorization();

    if (failure) return authorizationFailureResponse(failure);

    const propertyId = Number(id);

    if (!Number.isFinite(propertyId)) {
      return NextResponse.json(
        {
          error: "Invalid property ID.",
          code: "VALIDATION_ERROR",
        },
        { status: 400 }
      );
    }

    if (
      !canViewProperty(
        authorization.role,
        authorization.assignedPropertyIds,
        propertyId
      )
    ) {
      return NextResponse.json(
        { error: "Property not found.", code: "NOT_FOUND" },
        { status: 404 }
      );
    }

    if (
      !canEditProperty(
        authorization.role,
        authorization.assignedPropertyIds,
        propertyId
      )
    ) {
      return authorizationFailureResponse("forbidden");
    }

    const body = await request.json();

    const {
      name,
      addressLine1,
      addressLine2,
      city,
      stateProvince,
      postalCode,
      irrigatedArea,
      yearBuilt,
      occupancyPercent,
      numberOfBuildings,
      propertyUses,
      newPropertyUse,
      newPropertyUses,
      deletedPropertyUseIds,
    } = body;

    const floorAreaUpdates =
      propertyUses === undefined
        ? undefined
        : parsePropertyUseFloorAreaUpdates(propertyUses);

    if (propertyUses !== undefined && !floorAreaUpdates) {
      return NextResponse.json(
        {
          error: "Property use details, floor areas, and percentages must be valid.",
          code: "VALIDATION_ERROR",
        },
        { status: 400 }
      );
    }

    const newFloorAreas =
      newPropertyUses !== undefined
        ? newPropertyUse === undefined
          ? parseNewPropertyUseFloorAreas(newPropertyUses)
          : null
        : newPropertyUse === undefined
          ? undefined
          : (() => {
              const newFloorArea = parseNewPropertyUseFloorArea(newPropertyUse);
              return newFloorArea ? [newFloorArea] : null;
            })();

    if (newFloorAreas === null) {
      return NextResponse.json(
        {
          error: "New property use details need a valid type, non-negative area, and percentages from 0 to 100.",
          code: "VALIDATION_ERROR",
        },
        { status: 400 }
      );
    }

    const deletedUseIds =
      deletedPropertyUseIds === undefined
        ? undefined
        : parsePropertyUseIds(deletedPropertyUseIds);

    if (deletedPropertyUseIds !== undefined && !deletedUseIds) {
      return NextResponse.json(
        {
          error: "Property use IDs to remove must be valid and distinct.",
          code: "VALIDATION_ERROR",
        },
        { status: 400 }
      );
    }

    // Property name is the only required field.
    if (!name?.trim()) {
      return NextResponse.json(
        {
          error: "Property name is required.",
          code: "VALIDATION_ERROR",
        },
        { status: 400 }
      );
    }

    if (
      (floorAreaUpdates && floorAreaUpdates.length > 0) ||
      (deletedUseIds && deletedUseIds.length > 0)
    ) {
      const { data: propertyUseRows, error: propertyUsesError } = await supabase
        .from("property_use")
        .select("property_use_id")
        .eq("property_id", propertyId);

      if (propertyUsesError) {
        return NextResponse.json(
          {
            error: propertyUsesError.message,
            code: "DATABASE_ERROR",
          },
          { status: 500 }
        );
      }

      const propertyUseIds = new Set(
        (propertyUseRows ?? []).map((row) => row.property_use_id)
      );

      const deletedUseIdSet = new Set(deletedUseIds ?? []);

      if (
        floorAreaUpdates?.some(
          (update) =>
            !propertyUseIds.has(update.propertyUseId) ||
            deletedUseIdSet.has(update.propertyUseId)
        ) ||
        deletedUseIds?.some((propertyUseId) => !propertyUseIds.has(propertyUseId))
      ) {
        return NextResponse.json(
          {
            error: "One or more property use records are invalid for this property.",
            code: "VALIDATION_ERROR",
          },
          { status: 400 }
        );
      }
    }

    const propertyTypeIds = [
      ...(floorAreaUpdates ?? []).map((update) => update.propertyTypeId),
      ...(newFloorAreas ?? []).map((newFloorArea) => newFloorArea.propertyTypeId),
    ];

    if (propertyTypeIds.length > 0) {
      const { data: propertyTypes, error: propertyTypeError } = await supabase
        .from("property_type")
        .select("property_type_id")
        .in("property_type_id", [...new Set(propertyTypeIds)]);

      if (propertyTypeError) {
        return NextResponse.json(
          {
            error: propertyTypeError.message,
            code: "DATABASE_ERROR",
          },
          { status: 500 }
        );
      }

      const existingPropertyTypeIds = new Set(
        (propertyTypes ?? []).map((type) => type.property_type_id)
      );

      if (propertyTypeIds.some((typeId) => !existingPropertyTypeIds.has(typeId))) {
        return NextResponse.json(
          {
            error: "One or more selected property use types do not exist.",
            code: "VALIDATION_ERROR",
          },
          { status: 400 }
        );
      }
    }

    const { data, error } = await supabase
      .from("property")
      .update({
        property_name: name.trim(),
        address_line1: addressLine1?.trim() || null,
        address_line2: addressLine2?.trim() || null,
        city: city?.trim() || null,
        state_province: stateProvince?.trim() || null,
        postal_code: postalCode?.trim() || null,

        irrigated_area:
          irrigatedArea === "" ||
          irrigatedArea === null ||
          irrigatedArea === undefined
            ? null
            : Number(irrigatedArea),

        year_built:
          yearBuilt === "" ||
          yearBuilt === null ||
          yearBuilt === undefined
            ? null
            : Number(yearBuilt),

        occupancy_percent:
          occupancyPercent === "" ||
          occupancyPercent === null ||
          occupancyPercent === undefined
            ? null
            : Number(occupancyPercent),

        number_of_buildings:
          numberOfBuildings === "" ||
          numberOfBuildings === null ||
          numberOfBuildings === undefined
            ? null
            : Number(numberOfBuildings),
      })
      .eq("property_id", propertyId)
      .select(`
        property_id,
        property_name,
        address_line1,
        address_line2,
        city,
        state_province,
        postal_code,
        irrigated_area,
        year_built,
        occupancy_percent,
        number_of_buildings
      `)
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        {
          error: error.message,
          code: "DATABASE_ERROR",
        },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        {
          error:
            "Property not found or you do not have permission to update it.",
          code: "NOT_FOUND",
        },
        { status: 404 }
      );
    }

    for (const update of floorAreaUpdates ?? []) {
      const { data: updatedUse, error: floorAreaError } = await supabase
        .from("property_use")
        .update({
          property_type_id: update.propertyTypeId,
          gross_floor_area: update.grossFloorArea,
          ...(update.weeklyOperatingHours !== undefined
            ? { weekly_operating_hours: update.weeklyOperatingHours }
            : {}),
          ...(update.percentHeated !== undefined
            ? { percent_heated: update.percentHeated }
            : {}),
          ...(update.percentCooled !== undefined
            ? { percent_cooled: update.percentCooled }
            : {}),
        })
        .eq("property_id", propertyId)
        .eq("property_use_id", update.propertyUseId)
        .select("property_use_id")
        .maybeSingle();

      if (floorAreaError || !updatedUse) {
        return NextResponse.json(
          {
            error: floorAreaError?.message ?? "Unable to update gross floor area.",
            code: floorAreaError ? "DATABASE_ERROR" : "NOT_FOUND",
          },
          { status: floorAreaError ? 500 : 404 }
        );
      }
    }

    if (deletedUseIds && deletedUseIds.length > 0) {
      const { error: deleteError } = await supabase
        .from("property_use")
        .delete()
        .eq("property_id", propertyId)
        .in("property_use_id", deletedUseIds);

      if (deleteError) {
        return NextResponse.json(
          {
            error: deleteError.message,
            code: "DATABASE_ERROR",
          },
          { status: 500 }
        );
      }
    }

    if (newFloorAreas && newFloorAreas.length > 0) {
      const { error: insertError } = await supabase
        .from("property_use")
        .insert(newFloorAreas.map((newFloorArea) => ({
          property_id: propertyId,
          property_type_id: newFloorArea.propertyTypeId,
          gross_floor_area: newFloorArea.grossFloorArea,
          ...(newFloorArea.weeklyOperatingHours !== undefined
            ? { weekly_operating_hours: newFloorArea.weeklyOperatingHours }
            : {}),
          ...(newFloorArea.percentHeated !== undefined
            ? { percent_heated: newFloorArea.percentHeated }
            : {}),
          ...(newFloorArea.percentCooled !== undefined
            ? { percent_cooled: newFloorArea.percentCooled }
            : {}),
        })));

      if (insertError) {
        return NextResponse.json(
          {
            error: insertError.message,
            code: "DATABASE_ERROR",
          },
          { status: 500 }
        );
      }
    }

    const property = {
      propertyId: data.property_id,
      name: data.property_name,
      addressLine1: data.address_line1,
      addressLine2: data.address_line2,
      city: data.city,
      stateProvince: data.state_province,
      postalCode: data.postal_code,
      irrigatedArea: data.irrigated_area,
      yearBuilt: data.year_built,
      occupancyPercent: data.occupancy_percent,
      numberOfBuildings: data.number_of_buildings,
    };

    return NextResponse.json(
      { data: property },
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

// DELETE - Delete one property
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { supabase, authorization, failure } = await getRequestAuthorization();

    if (failure) return authorizationFailureResponse(failure);

    const propertyId = Number(id);

    if (!Number.isFinite(propertyId)) {
      return NextResponse.json(
        {
          error: "Invalid property ID.",
          code: "VALIDATION_ERROR",
        },
        { status: 400 }
      );
    }

    if (
      !canViewProperty(
        authorization.role,
        authorization.assignedPropertyIds,
        propertyId
      )
    ) {
      return NextResponse.json(
        { error: "Property not found.", code: "NOT_FOUND" },
        { status: 404 }
      );
    }

    if (
      !canEditProperty(
        authorization.role,
        authorization.assignedPropertyIds,
        propertyId
      )
    ) {
      return authorizationFailureResponse("forbidden");
    }

    const { data, error } = await supabase
      .from("property")
      .delete()
      .eq("property_id", propertyId)
      .select("property_id")
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        {
          error: error.message,
          code: "DATABASE_ERROR",
        },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        {
          error:
            "Property not found or you do not have permission to delete it.",
          code: "NOT_FOUND",
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Property deleted successfully.",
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