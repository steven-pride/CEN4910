export type PropertyUseFloorAreaUpdate = {
  propertyUseId: number;
  propertyTypeId: number;
  grossFloorArea: number;
  weeklyOperatingHours?: number | null;
  percentHeated?: number | null;
  percentCooled?: number | null;
};

export type NewPropertyUseFloorArea = {
  propertyTypeId: number;
  grossFloorArea: number;
  weeklyOperatingHours?: number | null;
  percentHeated?: number | null;
  percentCooled?: number | null;
};

export function parsePropertyUseIds(value: unknown): number[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const seenIds = new Set<number>();

  for (const id of value) {
    if (
      typeof id !== "number" ||
      !Number.isInteger(id) ||
      id <= 0 ||
      seenIds.has(id)
    ) {
      return null;
    }

    seenIds.add(id);
  }

  return [...seenIds];
}

function isValidWeeklyOperatingHours(value: unknown): value is number | null {
  return value === null || (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 168
  );
}

function isValidPercentage(value: unknown): value is number | null {
  return value === null || (
    typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 100
  );
}

export function parsePropertyUseFloorAreaUpdates(
  value: unknown,
): PropertyUseFloorAreaUpdate[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const seenIds = new Set<number>();
  const updates: PropertyUseFloorAreaUpdate[] = [];

  for (const item of value) {
    if (typeof item !== "object" || item === null) {
      return null;
    }

    const update = item as Record<string, unknown>;
    const propertyUseId = update.propertyUseId;
    const propertyTypeId = update.propertyTypeId;
    const grossFloorArea = update.grossFloorArea;
    const weeklyOperatingHours = update.weeklyOperatingHours;
    const percentHeated = update.percentHeated;
    const percentCooled = update.percentCooled;

    if (
      typeof propertyUseId !== "number" ||
      !Number.isInteger(propertyUseId) ||
      propertyUseId <= 0 ||
      seenIds.has(propertyUseId) ||
      typeof propertyTypeId !== "number" ||
      !Number.isInteger(propertyTypeId) ||
      propertyTypeId <= 0 ||
      typeof grossFloorArea !== "number" ||
      !Number.isFinite(grossFloorArea) ||
      grossFloorArea < 0 ||
      (weeklyOperatingHours !== undefined &&
        !isValidWeeklyOperatingHours(weeklyOperatingHours)) ||
      (percentHeated !== undefined && !isValidPercentage(percentHeated)) ||
      (percentCooled !== undefined && !isValidPercentage(percentCooled))
    ) {
      return null;
    }

    seenIds.add(propertyUseId);
    updates.push({
      propertyUseId,
      propertyTypeId,
      grossFloorArea,
      ...(weeklyOperatingHours !== undefined ? { weeklyOperatingHours } : {}),
      ...(percentHeated !== undefined ? { percentHeated } : {}),
      ...(percentCooled !== undefined ? { percentCooled } : {}),
    });
  }

  return updates;
}

export function parseNewPropertyUseFloorArea(
  value: unknown,
): NewPropertyUseFloorArea | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }

  const newUse = value as Record<string, unknown>;
  const weeklyOperatingHours = newUse.weeklyOperatingHours;
  const percentHeated = newUse.percentHeated;
  const percentCooled = newUse.percentCooled;

  if (
    typeof newUse.propertyTypeId !== "number" ||
    !Number.isInteger(newUse.propertyTypeId) ||
    newUse.propertyTypeId <= 0 ||
    typeof newUse.grossFloorArea !== "number" ||
    !Number.isFinite(newUse.grossFloorArea) ||
    newUse.grossFloorArea < 0 ||
    (weeklyOperatingHours !== undefined &&
      !isValidWeeklyOperatingHours(weeklyOperatingHours)) ||
    (percentHeated !== undefined && !isValidPercentage(percentHeated)) ||
    (percentCooled !== undefined && !isValidPercentage(percentCooled))
  ) {
    return null;
  }

  return {
    propertyTypeId: newUse.propertyTypeId,
    grossFloorArea: newUse.grossFloorArea,
    ...(weeklyOperatingHours !== undefined ? { weeklyOperatingHours } : {}),
    ...(percentHeated !== undefined ? { percentHeated } : {}),
    ...(percentCooled !== undefined ? { percentCooled } : {}),
  };
}

export function parseNewPropertyUseFloorAreas(
  value: unknown,
): NewPropertyUseFloorArea[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const newPropertyUses: NewPropertyUseFloorArea[] = [];

  for (const item of value) {
    const newPropertyUse = parseNewPropertyUseFloorArea(item);

    if (!newPropertyUse) {
      return null;
    }

    newPropertyUses.push(newPropertyUse);
  }

  return newPropertyUses;
}