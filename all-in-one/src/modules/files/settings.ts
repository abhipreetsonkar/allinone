import { prisma } from "@/lib/database/prisma";

export interface TransferLimits {
  maxUploadMb: number;
  allowedExpirationsHours: number[];
  maintenanceMode: boolean;
}

export async function getTransferLimits(): Promise<TransferLimits> {
  const envMax = Number(process.env.MAX_UPLOAD_MB || "50");
  const fallbackMax = Number.isFinite(envMax) && envMax > 0 ? envMax : 50;

  try {
    const rows = await prisma.siteSetting.findMany({
      where: {
        key: {
          in: [
            "global_max_upload_mb",
            "allowed_expirations_hours",
            "maintenance_mode",
          ],
        },
      },
    });
    const map = new Map(rows.map((r) => [r.key, r.value]));

    const dbMax = (map.get("global_max_upload_mb") as { value?: number } | undefined)?.value;
    const dbExpirations = (
      map.get("allowed_expirations_hours") as { values?: number[] } | undefined
    )?.values;
    const maintenanceMode = Boolean(
      (map.get("maintenance_mode") as { enabled?: boolean } | undefined)?.enabled,
    );

    return {
      maxUploadMb: typeof dbMax === "number" && dbMax > 0 ? dbMax : fallbackMax,
      allowedExpirationsHours:
        Array.isArray(dbExpirations) && dbExpirations.length > 0
          ? dbExpirations
          : [1, 6, 24, 72, 168],
      maintenanceMode,
    };
  } catch {
    return {
      maxUploadMb: fallbackMax,
      allowedExpirationsHours: [1, 6, 24, 72, 168],
      maintenanceMode: false,
    };
  }
}
