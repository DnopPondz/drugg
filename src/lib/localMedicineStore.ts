import { randomBytes } from "crypto";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import type { NormalizedMedicineInput } from "@/lib/medicine";
import type { StockMoveType } from "@/models/Medicine";

type LocalStockMove = {
  id: string;
  type: StockMoveType;
  quantity: number;
  previousQuantity: number;
  nextQuantity: number;
  note: string;
  createdAt: string;
};

export type LocalMedicine = Omit<NormalizedMedicineInput, "expirationDate"> & {
  id: string;
  expirationDate: string;
  stockHistory: LocalStockMove[];
  createdAt: string;
  updatedAt: string;
};

type StoreFile = {
  medicines?: unknown;
};

const storeDirectory = path.join(process.cwd(), "data");
const storePath = path.join(storeDirectory, "medicine-store.json");

function objectId() {
  return randomBytes(12).toString("hex");
}

function dateValue(value: unknown) {
  if (value instanceof Date) {
    return value.toISOString();
  }

  if (typeof value === "string") {
    return value;
  }

  return "";
}

function stringValue(value: unknown) {
  return typeof value === "string" ? value : "";
}

function numberValue(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function stockMoveValue(value: unknown): LocalStockMove | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const raw = value as Partial<LocalStockMove>;

  if (
    raw.type !== "check-in" &&
    raw.type !== "check-out" &&
    raw.type !== "adjustment"
  ) {
    return null;
  }

  return {
    id: stringValue(raw.id) || objectId(),
    type: raw.type,
    quantity: numberValue(raw.quantity),
    previousQuantity: numberValue(raw.previousQuantity),
    nextQuantity: numberValue(raw.nextQuantity),
    note: stringValue(raw.note),
    createdAt: dateValue(raw.createdAt) || new Date().toISOString(),
  };
}

function isLocalStockMove(value: LocalStockMove | null): value is LocalStockMove {
  return Boolean(value);
}

function medicineValue(value: unknown): LocalMedicine | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const raw = value as Partial<LocalMedicine>;

  if (!raw.id || !raw.name) {
    return null;
  }

  return {
    id: stringValue(raw.id),
    name: stringValue(raw.name),
    genericName: stringValue(raw.genericName),
    brandName: stringValue(raw.brandName),
    category: raw.category ?? "Medicine",
    medicineType: stringValue(raw.medicineType),
    className: stringValue(raw.className),
    classType: stringValue(raw.classType),
    classSource: stringValue(raw.classSource),
    sku: stringValue(raw.sku),
    ndc: stringValue(raw.ndc),
    rxcui: stringValue(raw.rxcui),
    price: numberValue(raw.price),
    quantity: Math.floor(numberValue(raw.quantity)),
    reorderPoint: Math.floor(numberValue(raw.reorderPoint)),
    shelf: stringValue(raw.shelf),
    batchNumber: stringValue(raw.batchNumber),
    expirationDate: dateValue(raw.expirationDate),
    imageUrl: stringValue(raw.imageUrl),
    activeIngredient: stringValue(raw.activeIngredient),
    purpose: stringValue(raw.purpose),
    use: stringValue(raw.use),
    directions: stringValue(raw.directions),
    storage: stringValue(raw.storage),
    warnings: stringValue(raw.warnings),
    manufacturer: stringValue(raw.manufacturer),
    sourceName: stringValue(raw.sourceName) || "Local",
    sourceUrl: stringValue(raw.sourceUrl),
    labelUpdated: stringValue(raw.labelUpdated),
    notes: stringValue(raw.notes),
    stockHistory: Array.isArray(raw.stockHistory)
      ? raw.stockHistory.map(stockMoveValue).filter(isLocalStockMove)
      : [],
    createdAt: dateValue(raw.createdAt) || new Date().toISOString(),
    updatedAt: dateValue(raw.updatedAt) || new Date().toISOString(),
  };
}

function isLocalMedicine(value: LocalMedicine | null): value is LocalMedicine {
  return Boolean(value);
}

async function readMedicines() {
  try {
    const raw = await readFile(storePath, "utf8");
    const parsed = JSON.parse(raw) as StoreFile | unknown[];
    const medicines = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed.medicines)
        ? parsed.medicines
        : [];

    return medicines.map(medicineValue).filter(isLocalMedicine);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return [];
    }

    throw error;
  }
}

async function writeMedicines(medicines: LocalMedicine[]) {
  await mkdir(storeDirectory, { recursive: true });
  await writeFile(storePath, `${JSON.stringify({ medicines }, null, 2)}\n`, "utf8");
}

function matchesQuery(medicine: LocalMedicine, query: string) {
  if (!query) {
    return true;
  }

  const needle = query.toLowerCase();

  return [
    medicine.name,
    medicine.genericName,
    medicine.brandName,
    medicine.sku,
    medicine.ndc,
    medicine.medicineType,
    medicine.shelf,
  ]
    .join(" ")
    .toLowerCase()
    .includes(needle);
}

export async function listLocalMedicines(query = "") {
  const medicines = await readMedicines();

  return medicines
    .filter((medicine) => matchesQuery(medicine, query))
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
    .slice(0, 200);
}

export async function getLocalMedicine(id: string) {
  const medicines = await readMedicines();

  return medicines.find((medicine) => medicine.id === id) ?? null;
}

export async function createLocalMedicine(input: NormalizedMedicineInput) {
  const now = new Date().toISOString();
  const openingHistory =
    input.quantity > 0
      ? [
          {
            id: objectId(),
            type: "check-in" as const,
            quantity: input.quantity,
            previousQuantity: 0,
            nextQuantity: input.quantity,
            note: "Opening stock",
            createdAt: now,
          },
        ]
      : [];
  const medicine: LocalMedicine = {
    ...input,
    id: objectId(),
    expirationDate: dateValue(input.expirationDate),
    stockHistory: openingHistory,
    createdAt: now,
    updatedAt: now,
  };
  const medicines = await readMedicines();

  await writeMedicines([medicine, ...medicines]);

  return medicine;
}

export async function updateLocalMedicine(
  id: string,
  input: NormalizedMedicineInput,
) {
  const medicines = await readMedicines();
  const index = medicines.findIndex((medicine) => medicine.id === id);

  if (index === -1) {
    return null;
  }

  const current = medicines[index];
  const medicine: LocalMedicine = {
    ...current,
    ...input,
    id: current.id,
    quantity: current.quantity,
    expirationDate: dateValue(input.expirationDate),
    stockHistory: current.stockHistory,
    createdAt: current.createdAt,
    updatedAt: new Date().toISOString(),
  };

  medicines[index] = medicine;
  await writeMedicines(medicines);

  return medicine;
}

export async function deleteLocalMedicine(id: string) {
  const medicines = await readMedicines();
  const nextMedicines = medicines.filter((medicine) => medicine.id !== id);

  if (nextMedicines.length === medicines.length) {
    return false;
  }

  await writeMedicines(nextMedicines);

  return true;
}

export async function moveLocalStock(
  id: string,
  type: StockMoveType,
  quantity: number,
  note: string,
) {
  const medicines = await readMedicines();
  const index = medicines.findIndex((medicine) => medicine.id === id);

  if (index === -1) {
    return null;
  }

  const current = medicines[index];
  const previousQuantity = current.quantity;
  const nextQuantity =
    type === "check-in" ? previousQuantity + quantity : previousQuantity - quantity;

  if (nextQuantity < 0) {
    throw new Error("Stock cannot go below zero.");
  }

  const fallbackNote =
    type === "check-in"
      ? "Stock checked in"
      : type === "check-out"
        ? "Stock checked out"
        : "Stock adjusted";
  const medicine: LocalMedicine = {
    ...current,
    quantity: nextQuantity,
    stockHistory: [
      {
        id: objectId(),
        type,
        quantity,
        previousQuantity,
        nextQuantity,
        note: note || fallbackNote,
        createdAt: new Date().toISOString(),
      },
      ...current.stockHistory,
    ].slice(0, 50),
    updatedAt: new Date().toISOString(),
  };

  medicines[index] = medicine;
  await writeMedicines(medicines);

  return medicine;
}
