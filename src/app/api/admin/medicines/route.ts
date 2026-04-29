import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { connectToDatabase, isDatabaseUnavailable } from "@/lib/db";
import {
  createLocalMedicine,
  listLocalMedicines,
} from "@/lib/localMedicineStore";
import {
  normalizeMedicineInput,
  toPublicMedicine,
  type MedicineInput,
} from "@/lib/medicine";
import Medicine from "@/models/Medicine";

export const dynamic = "force-dynamic";

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function readBody(request: NextRequest) {
  try {
    return (await request.json()) as MedicineInput;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const blocked = requireAdmin(request);

  if (blocked) {
    return blocked;
  }

  const query = request.nextUrl.searchParams.get("query")?.trim() ?? "";

  try {
    await connectToDatabase();

    const filter = query
      ? {
          $or: [
            { name: new RegExp(escapeRegex(query), "i") },
            { genericName: new RegExp(escapeRegex(query), "i") },
            { brandName: new RegExp(escapeRegex(query), "i") },
            { sku: new RegExp(escapeRegex(query), "i") },
            { ndc: new RegExp(escapeRegex(query), "i") },
            { medicineType: new RegExp(escapeRegex(query), "i") },
            { shelf: new RegExp(escapeRegex(query), "i") },
          ],
        }
      : {};

    const medicines = await Medicine.find(filter).sort({ updatedAt: -1 }).limit(200);
    const localMedicines = await listLocalMedicines(query);
    const localIds = new Set(localMedicines.map((medicine) => medicine.id));

    return NextResponse.json({
      medicines: [
        ...localMedicines,
        ...medicines
          .map(toPublicMedicine)
          .filter((medicine) => !localIds.has(medicine.id)),
      ],
    });
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      const medicines = await listLocalMedicines(query);

      return NextResponse.json({
        medicines,
        message: "Using local storage because MongoDB is unavailable.",
      });
    }

    return NextResponse.json(
      { message: "Unable to load medicine inventory." },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  const blocked = requireAdmin(request);

  if (blocked) {
    return blocked;
  }

  const body = await readBody(request);

  if (!body) {
    return NextResponse.json(
      { message: "Invalid medicine payload." },
      { status: 400 },
    );
  }

  const medicineInput = normalizeMedicineInput(body);

  if (!medicineInput.name || medicineInput.name.length < 2) {
    return NextResponse.json(
      { message: "Medicine name must be at least 2 characters." },
      { status: 400 },
    );
  }

  try {
    const openingHistory =
      medicineInput.quantity > 0
        ? [
            {
              type: "check-in" as const,
              quantity: medicineInput.quantity,
              previousQuantity: 0,
              nextQuantity: medicineInput.quantity,
              note: "Opening stock",
              createdAt: new Date(),
            },
          ]
        : [];

    await connectToDatabase();
    const medicine = await Medicine.create({
      ...medicineInput,
      stockHistory: openingHistory,
    });

    return NextResponse.json(
      {
        message: "Medicine saved.",
        medicine: toPublicMedicine(medicine),
      },
      { status: 201 },
    );
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      const medicine = await createLocalMedicine(medicineInput);

      return NextResponse.json(
        {
          message: "Medicine saved locally because MongoDB is unavailable.",
          medicine,
        },
        { status: 201 },
      );
    }

    return NextResponse.json(
      { message: "Unable to save medicine." },
      { status: 500 },
    );
  }
}
