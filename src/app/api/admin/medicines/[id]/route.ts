import { Types } from "mongoose";
import { NextResponse, type NextRequest } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { connectToDatabase, isDatabaseUnavailable } from "@/lib/db";
import {
  deleteLocalMedicine,
  getLocalMedicine,
  updateLocalMedicine,
} from "@/lib/localMedicineStore";
import {
  normalizeMedicineInput,
  toPublicMedicine,
  type MedicineInput,
} from "@/lib/medicine";
import Medicine from "@/models/Medicine";

type RouteParams = {
  params: Promise<{
    id: string;
  }>;
};

async function readBody(request: NextRequest) {
  try {
    return (await request.json()) as MedicineInput;
  } catch {
    return null;
  }
}

async function localMedicineResponse(id: string) {
  const medicine = await getLocalMedicine(id);

  if (!medicine) {
    return NextResponse.json(
      { message: "Medicine not found." },
      { status: 404 },
    );
  }

  return NextResponse.json({ medicine });
}

async function updateLocalMedicineResponse(id: string, body: MedicineInput) {
  const current = await getLocalMedicine(id);

  if (!current) {
    return NextResponse.json(
      { message: "Medicine not found." },
      { status: 404 },
    );
  }

  const nextMedicine = normalizeMedicineInput(body, current.quantity);

  if (!nextMedicine.name || nextMedicine.name.length < 2) {
    return NextResponse.json(
      { message: "Medicine name must be at least 2 characters." },
      { status: 400 },
    );
  }

  const medicine = await updateLocalMedicine(id, nextMedicine);

  return NextResponse.json({
    message: "Medicine updated locally because MongoDB is unavailable.",
    medicine,
  });
}

export async function GET(request: NextRequest, { params }: RouteParams) {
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

  try {
    await connectToDatabase();
    const medicine = await Medicine.findById(id);

    if (!medicine) {
      return localMedicineResponse(id);
    }

    return NextResponse.json({ medicine: toPublicMedicine(medicine) });
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      return localMedicineResponse(id);
    }

    return NextResponse.json(
      { message: "Unable to load medicine." },
      { status: 500 },
    );
  }
}

export async function PUT(request: NextRequest, { params }: RouteParams) {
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

  if (!body) {
    return NextResponse.json(
      { message: "Invalid medicine payload." },
      { status: 400 },
    );
  }

  try {
    await connectToDatabase();
    const current = await Medicine.findById(id);

    if (!current) {
      return updateLocalMedicineResponse(id, body);
    }

    const nextMedicine = normalizeMedicineInput(body, current.quantity);

    if (!nextMedicine.name || nextMedicine.name.length < 2) {
      return NextResponse.json(
        { message: "Medicine name must be at least 2 characters." },
        { status: 400 },
      );
    }

    current.set(nextMedicine);
    await current.save();

    return NextResponse.json({
      message: "Medicine updated.",
      medicine: toPublicMedicine(current),
    });
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      return updateLocalMedicineResponse(id, body);
    }

    return NextResponse.json(
      { message: "Unable to update medicine." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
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

  try {
    await connectToDatabase();
    const medicine = await Medicine.findByIdAndDelete(id);

    if (!medicine) {
      const removed = await deleteLocalMedicine(id);

      if (!removed) {
        return NextResponse.json(
          { message: "Medicine not found." },
          { status: 404 },
        );
      }

      return NextResponse.json({ message: "Medicine removed from local storage." });
    }

    return NextResponse.json({ message: "Medicine removed." });
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      const removed = await deleteLocalMedicine(id);

      if (!removed) {
        return NextResponse.json(
          { message: "Medicine not found." },
          { status: 404 },
        );
      }

      return NextResponse.json({ message: "Medicine removed from local storage." });
    }

    return NextResponse.json(
      { message: "Unable to remove medicine." },
      { status: 500 },
    );
  }
}
