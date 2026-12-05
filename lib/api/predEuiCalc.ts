import { NextRequest, NextResponse } from "next/server.js";

export interface PropertyData {
    property: {
        sqft: number,
        weekly_hours: number,
        workers: number,
        computers: number,
        percent_cooled: number,
        percent_heated: number,
        cdd65: number,
        hdd65: number
    }
}

export async function getPredEui(property: PropertyData) {

  const serviceUrl = process.env.PUI_INTERNAL_URL;
  if (!serviceUrl) {
    return -1;
  }

  let serviceResponse: Response;
  try {
    serviceResponse = await fetch(new URL("predict", `${serviceUrl.replace(/\/+$/, "")}/`), {
      cache: "no-store",
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(property),
    });
  } catch {
    return -1;
  }

  const data = await serviceResponse.json().catch(() => undefined);
  if (data === undefined) {
    return -1;
  }

  if (!serviceResponse.ok) {
    return -1;
  }

  const value = typeof data === "object" && data !== null
    ? (data as { predicted_source_eui?: unknown }).predicted_source_eui
    : undefined;
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return -1;
  }

  return value;
}