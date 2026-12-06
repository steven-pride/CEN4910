"use client";

import Link from "next/link";
import {
  FormEvent,
  use,
  useEffect,
  useState,
} from "react";
import { useRouter } from "next/navigation";

type Property = {
  propertyId: number;
  name: string;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  stateProvince: string | null;
  postalCode: string | null;
  irrigatedArea: number | null;
  yearBuilt: number | null;
  occupancyPercent: number | null;
  numberOfBuildings: number | null;
  propertyUses: {
    propertyUseId: number;
    propertyTypeId: number;
    propertyTypeName: string | null;
    grossFloorArea: number | string | null;
    weeklyOperatingHours: number | string | null;
    percentHeated: number | string | null;
    percentCooled: number | string | null;
  }[];
};

type PropertyType = {
  propertyTypeId: number;
  propertyTypeName: string;
};

type NewPropertyUseDraft = {
  key: number;
};

export default function EditPropertyPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const [property, setProperty] =
    useState<Property | null>(null);
  const [propertyTypes, setPropertyTypes] =
    useState<PropertyType[]>([]);
  const [newPropertyUses, setNewPropertyUses] =
    useState<NewPropertyUseDraft[]>([]);
  const [deletedPropertyUseIds, setDeletedPropertyUseIds] =
    useState<number[]>([]);
  const [nextNewUseKey, setNextNewUseKey] = useState(0);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const inputClass =
    "mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

  useEffect(() => {
    async function loadProperty() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `/api/properties/${id}`,
          {
            method: "GET",
            cache: "no-store",
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.error || "Unable to load property."
          );
        }

        const loadedProperty = result.data as Property;
        setProperty(loadedProperty);
        setDeletedPropertyUseIds([]);
        setNewPropertyUses(
          loadedProperty.propertyUses.length === 0 ? [{ key: 0 }] : []
        );
        setNextNewUseKey(1);

        const typesResponse = await fetch("/api/property-types", {
          method: "GET",
          cache: "no-store",
        });
        const typesResult = await typesResponse.json();

        if (!typesResponse.ok) {
          throw new Error(
            typesResult.error || "Unable to load property types."
          );
        }

        setPropertyTypes(typesResult.data);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load property."
        );
      } finally {
        setLoading(false);
      }
    }

    loadProperty();
  }, [id]);

  function numberValue(formData: FormData, name: string) {
    const value = String(formData.get(name) || "").trim();

    if (!value) {
      return null;
    }

    const parsed = Number(value);

    return Number.isNaN(parsed) ? null : parsed;
  }

  function addPropertyUse() {
    setNewPropertyUses((current) => [...current, { key: nextNewUseKey }]);
    setNextNewUseKey((current) => current + 1);
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    const currentProperty = property;

    if (!currentProperty) {
      return;
    }

    try {
      setSaving(true);
      setError("");

      const formData = new FormData(event.currentTarget);

      const name = String(
        formData.get("property_name") || ""
      ).trim();

      if (!name) {
        setError("Property name is required.");
        return;
      }

      const payload = {
        name,

        addressLine1: String(
          formData.get("address_line1") || ""
        ).trim(),

        addressLine2: String(
          formData.get("address_line2") || ""
        ).trim(),

        city: String(
          formData.get("city") || ""
        ).trim(),

        stateProvince: String(
          formData.get("state_province") || ""
        ).trim(),

        postalCode: String(
          formData.get("postal_code") || ""
        ).trim(),

        irrigatedArea: numberValue(
          formData,
          "irrigated_area"
        ),

        yearBuilt: numberValue(
          formData,
          "year_built"
        ),

        occupancyPercent: numberValue(
          formData,
          "occupancy_percent"
        ),

        numberOfBuildings: numberValue(
          formData,
          "number_of_buildings"
        ),

        propertyUses: currentProperty.propertyUses
          .filter((use) => !deletedPropertyUseIds.includes(use.propertyUseId))
          .map((use) => ({
            propertyUseId: use.propertyUseId,
            propertyTypeId: numberValue(
              formData,
              `property_type_id_${use.propertyUseId}`
            ),
            grossFloorArea: numberValue(
              formData,
              `gross_floor_area_${use.propertyUseId}`
            ),
            weeklyOperatingHours: numberValue(
              formData,
              `weekly_operating_hours_${use.propertyUseId}`
            ),
            percentHeated: numberValue(
              formData,
              `percent_heated_${use.propertyUseId}`
            ),
            percentCooled: numberValue(
              formData,
              `percent_cooled_${use.propertyUseId}`
            ),
          })),
        newPropertyUses: newPropertyUses.map(({ key }) => ({
          propertyTypeId: numberValue(
            formData,
            `new_property_type_id_${key}`
          ),
          grossFloorArea: numberValue(
            formData,
            `new_gross_floor_area_${key}`
          ),
          weeklyOperatingHours: numberValue(
            formData,
            `new_weekly_operating_hours_${key}`
          ),
          percentHeated: numberValue(
            formData,
            `new_percent_heated_${key}`
          ),
          percentCooled: numberValue(
            formData,
            `new_percent_cooled_${key}`
          ),
        })),
        deletedPropertyUseIds,
      };

      const response = await fetch(
        `/api/properties/${id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || "Unable to update property."
        );
      }

      router.push("/property/manage");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update property."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!property || !window.confirm(`Delete "${property.name}"? This permanently removes the property, its meters and readings, and its property-use details.`)) {
      return;
    }

    try {
      setDeleting(true);
      setError("");

      const response = await fetch(`/api/properties/${id}`, {
        method: "DELETE",
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Unable to delete property.");
      }

      router.push("/property/manage");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete property.");
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <main className="mx-auto max-w-3xl p-6">
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
          Loading property...
        </div>
      </main>
    );
  }

  if (!property) {
    return (
      <main className="mx-auto max-w-3xl space-y-4 p-6">
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          {error || "Property not found."}
        </div>

        <Link
          href="/property/manage"
          className="text-sm font-semibold text-blue-600 hover:underline"
        >
          ← Back to Property Management
        </Link>
      </main>
    );
  }

  const visiblePropertyUses = property.propertyUses.filter(
    (use) => !deletedPropertyUseIds.includes(use.propertyUseId)
  );

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <div className="flex items-end justify-between gap-4">
        <div>
          <Link
            href="/property/manage"
            className="text-sm font-semibold text-blue-600 hover:underline"
          >
            ← Back to Property Management
          </Link>

          <h1 className="mt-4 text-2xl font-bold text-slate-900">
            Edit Property
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Update property #{property.propertyId}.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDelete}
          disabled={deleting || saving}
          className="rounded-md bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {deleting ? "Deleting..." : "Delete"}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div>
          <label
            htmlFor="property_name"
            className="text-sm font-semibold text-slate-700"
          >
            Property Name *
          </label>

          <input
            id="property_name"
            name="property_name"
            required
            defaultValue={property.name ?? ""}
            className={inputClass}
          />
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label
              htmlFor="address_line1"
              className="text-sm font-semibold text-slate-700"
            >
              Address Line 1
            </label>

            <input
              id="address_line1"
              name="address_line1"
              defaultValue={property.addressLine1 ?? ""}
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="address_line2"
              className="text-sm font-semibold text-slate-700"
            >
              Address Line 2
            </label>

            <input
              id="address_line2"
              name="address_line2"
              defaultValue={property.addressLine2 ?? ""}
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="city"
              className="text-sm font-semibold text-slate-700"
            >
              City
            </label>

            <input
              id="city"
              name="city"
              defaultValue={property.city ?? ""}
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="state_province"
              className="text-sm font-semibold text-slate-700"
            >
              State / Province
            </label>

            <input
              id="state_province"
              name="state_province"
              defaultValue={property.stateProvince ?? ""}
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="postal_code"
              className="text-sm font-semibold text-slate-700"
            >
              Postal Code
            </label>

            <input
              id="postal_code"
              name="postal_code"
              defaultValue={property.postalCode ?? ""}
              className={inputClass}
            />
          </div>

          <div className="md:col-span-2 border-t border-slate-200 pt-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-700">
                  Property Use Details
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Enter the floor area, operating hours, and heated/cooled percentages for each use.
                </p>
              </div>
              <button
                type="button"
                onClick={addPropertyUse}
                disabled={propertyTypes.length === 0}
                className="shrink-0 rounded-md border border-blue-600 px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Add Property Use
              </button>
            </div>

            {propertyTypes.length === 0 && (
              <p className="mt-3 text-sm text-amber-700">
                No property use types are available to add a row.
              </p>
            )}

            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              {visiblePropertyUses.map((use, index) => (
                <div
                  key={use.propertyUseId}
                  className="col-span-full grid gap-4 rounded-md border border-slate-200 p-4 sm:grid-cols-2"
                >
                  <div className="flex items-end gap-3 sm:col-span-2">
                    <div className="flex-1">
                      <label
                        htmlFor={`property_type_id_${use.propertyUseId}`}
                        className="text-sm font-medium text-slate-700"
                      >
                        Property Use Type {index + 1}
                      </label>
                      <select
                        id={`property_type_id_${use.propertyUseId}`}
                        name={`property_type_id_${use.propertyUseId}`}
                        required
                        defaultValue={use.propertyTypeId}
                        className={inputClass}
                      >
                        {propertyTypes.map((type) => (
                          <option
                            key={type.propertyTypeId}
                            value={type.propertyTypeId}
                          >
                            {type.propertyTypeName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setDeletedPropertyUseIds((current) => [
                          ...current,
                          use.propertyUseId,
                        ])
                      }
                      className="mb-1 rounded-md px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"
                    >
                      Remove
                    </button>
                  </div>
                  <div>
                    <label
                      htmlFor={`gross_floor_area_${use.propertyUseId}`}
                      className="text-sm font-medium text-slate-700"
                    >
                      Gross Floor Area (sq ft)
                    </label>
                    <input
                      id={`gross_floor_area_${use.propertyUseId}`}
                      name={`gross_floor_area_${use.propertyUseId}`}
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      defaultValue={use.grossFloorArea ?? ""}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`weekly_operating_hours_${use.propertyUseId}`}
                      className="text-sm font-medium text-slate-700"
                    >
                      Weekly Operating Hours
                    </label>
                    <input
                      id={`weekly_operating_hours_${use.propertyUseId}`}
                      name={`weekly_operating_hours_${use.propertyUseId}`}
                      type="number"
                      min="0"
                      max="168"
                      step="0.01"
                      defaultValue={use.weeklyOperatingHours ?? ""}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`percent_heated_${use.propertyUseId}`}
                      className="text-sm font-medium text-slate-700"
                    >
                      Percent Heated (%)
                    </label>
                    <input
                      id={`percent_heated_${use.propertyUseId}`}
                      name={`percent_heated_${use.propertyUseId}`}
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      defaultValue={use.percentHeated ?? ""}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`percent_cooled_${use.propertyUseId}`}
                      className="text-sm font-medium text-slate-700"
                    >
                      Percent Cooled (%)
                    </label>
                    <input
                      id={`percent_cooled_${use.propertyUseId}`}
                      name={`percent_cooled_${use.propertyUseId}`}
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      defaultValue={use.percentCooled ?? ""}
                      className={inputClass}
                    />
                  </div>
                </div>
              ))}

              {newPropertyUses.map(({ key }, index) => (
                <div
                  key={key}
                  className="col-span-full grid gap-4 rounded-md border border-slate-200 p-4 sm:grid-cols-2"
                >
                  <div className="flex items-end gap-3 sm:col-span-2">
                    <div className="flex-1">
                      <label
                        htmlFor={`new_property_type_id_${key}`}
                        className="text-sm font-medium text-slate-700"
                      >
                        New Property Use Type {index + 1}
                      </label>
                      <select
                        id={`new_property_type_id_${key}`}
                        name={`new_property_type_id_${key}`}
                        required
                        defaultValue=""
                        className={inputClass}
                      >
                        <option value="" disabled>
                          Select a property use
                        </option>
                        {propertyTypes.map((type) => (
                          <option
                            key={type.propertyTypeId}
                            value={type.propertyTypeId}
                          >
                            {type.propertyTypeName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setNewPropertyUses((current) =>
                          current.filter((draft) => draft.key !== key)
                        )
                      }
                      className="mb-1 rounded-md px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50"
                    >
                      Remove
                    </button>
                  </div>
                  <div>
                    <label
                      htmlFor={`new_gross_floor_area_${key}`}
                      className="text-sm font-medium text-slate-700"
                    >
                      Gross Floor Area (sq ft)
                    </label>
                    <input
                      id={`new_gross_floor_area_${key}`}
                      name={`new_gross_floor_area_${key}`}
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`new_weekly_operating_hours_${key}`}
                      className="text-sm font-medium text-slate-700"
                    >
                      Weekly Operating Hours
                    </label>
                    <input
                      id={`new_weekly_operating_hours_${key}`}
                      name={`new_weekly_operating_hours_${key}`}
                      type="number"
                      min="0"
                      max="168"
                      step="0.01"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`new_percent_heated_${key}`}
                      className="text-sm font-medium text-slate-700"
                    >
                      Percent Heated (%)
                    </label>
                    <input
                      id={`new_percent_heated_${key}`}
                      name={`new_percent_heated_${key}`}
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`new_percent_cooled_${key}`}
                      className="text-sm font-medium text-slate-700"
                    >
                      Percent Cooled (%)
                    </label>
                    <input
                      id={`new_percent_cooled_${key}`}
                      name={`new_percent_cooled_${key}`}
                      type="number"
                      min="0"
                      max="100"
                      step="0.01"
                      className={inputClass}
                    />
                  </div>
                </div>
              ))}

              {visiblePropertyUses.length === 0 && newPropertyUses.length === 0 && (
                <p className="text-sm text-slate-500 sm:col-span-2">
                  No property use rows. Add a row if this property has a use type.
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="year_built"
              className="text-sm font-semibold text-slate-700"
            >
              Year Built
            </label>

            <input
              id="year_built"
              name="year_built"
              type="number"
              min="1800"
              defaultValue={property.yearBuilt ?? ""}
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="occupancy_percent"
              className="text-sm font-semibold text-slate-700"
            >
              Occupancy (%)
            </label>

            <input
              id="occupancy_percent"
              name="occupancy_percent"
              type="number"
              min="0"
              max="100"
              step="0.01"
              defaultValue={
                property.occupancyPercent ?? ""
              }
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="number_of_buildings"
              className="text-sm font-semibold text-slate-700"
            >
              Number of Buildings
            </label>

            <input
              id="number_of_buildings"
              name="number_of_buildings"
              type="number"
              min="0"
              defaultValue={
                property.numberOfBuildings ?? ""
              }
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="irrigated_area"
              className="text-sm font-semibold text-slate-700"
            >
              Irrigated Area
            </label>

            <input
              id="irrigated_area"
              name="irrigated_area"
              type="number"
              min="0"
              step="0.01"
              defaultValue={property.irrigatedArea ?? ""}
              className={inputClass}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
          <Link
            href={`/property/${property.propertyId}`}
            className="rounded-md bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-100"
          >
            Dashboard
          </Link>

          <div className="flex justify-end gap-3">
            <Link
              href="/property/manage"
              className="rounded-md bg-slate-100 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-200"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={saving || deleting}
              className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      </form>
    </main>
  );
}