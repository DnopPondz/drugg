import { Types } from "mongoose";
import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { connectToDatabase, isDatabaseUnavailable } from "@/lib/db";
import { moveLocalStock } from "@/lib/localMedicineStore";
import { toPublicMedicine } from "@/lib/medicine";
import Medicine, { type StockMoveType } from "@/models/Medicine";

type RouteParams = {
  params: Promise<{
    id: string;
  }>;
};

type StockBody = {
  type?: unknown;
  quantity?: unknown;
  note?: unknown;
};

async function readBody(request: NextRequest) {
  try {
    return (await request.json()) as StockBody;
  } catch {
    return null;
  }
}

function stockType(value: unknown): StockMoveType | null {
  if (value === "check-in" || value === "check-out" || value === "adjustment") {
    return value;
  }

  return null;
}

function quantityValue(value: unknown) {
  const parsed = typeof value === "string" ? Number(value) : value;

  if (typeof parsed !== "number" || !Number.isFinite(parsed) || parsed <= 0) {
    return 0;
  }

  return Math.floor(parsed);
}

async function moveLocalStockResponse(
  id: string,
  type: StockMoveType,
  quantity: number,
  note: string,
) {
  try {
    const medicine = await moveLocalStock(id, type, quantity, note);

    if (!medicine) {
      return NextResponse.json(
        { message: "Medicine not found." },
        { status: 404 },
      );
    }

    return NextResponse.json({
      message: "Stock updated locally because MongoDB is unavailable.",
      medicine,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Stock cannot go below zero.") {
      return NextResponse.json({ message: error.message }, { status: 400 });
    }

    throw error;
  }
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  const blocked = requireAdmin(request);

  if (blocked) {
    return blocked;
  }

  const { id } = await params;

  if (!Types.ObjectId.isValid(id)) {
    return NextResponse.json(
      { message: "Invalid medicine ID." },
      { status: 400 },
    );
  }

  const body = await readBody(request);
  const type = stockType(body?.type);
  const quantity = quantityValue(body?.quantity);
  const note = typeof body?.note === "string" ? body.note.trim().slice(0, 240) : "";

  if (!type) {
    return NextResponse.json(
      { message: "Stock movement type is required." },
      { status: 400 },
    );
  }

  if (quantity <= 0) {
    return NextResponse.json(
      { message: "Quantity must be greater than zero." },
      { status: 400 },
    );
  }

  try {
    await connectToDatabase();
    const medicine = await Medicine.findById(id);

    if (!medicine) {
      return moveLocalStockResponse(id, type, quantity, note);
    }

    const previousQuantity = medicine.quantity;
    const nextQuantity =
      type === "check-in" ? previousQuantity + quantity : previousQuantity - quantity;

    if (nextQuantity < 0) {
      return NextResponse.json(
        { message: "Stock cannot go below zero." },
        { status: 400 },
      );
    }

    medicine.quantity = nextQuantity;
    medicine.stockHistory.unshift({
      type,
      quantity,
      previousQuantity,
      nextQuantity,
      note:
        note ||
        (type === "check-in"
          ? "Stock checked in"
          : type === "check-out"
            ? "Stock checked out"
            : "Stock adjusted"),
      createdAt: new Date(),
    });
    medicine.stockHistory = medicine.stockHistory.slice(0, 50);
    await medicine.save();

    return NextResponse.json({
      message: "Stock updated.",
      medicine: toPublicMedicine(medicine),
    });
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      return moveLocalStockResponse(id, type, quantity, note);
    }

    return NextResponse.json(
      { message: "Unable to update stock." },
      { status: 500 },
    );
  }
}
