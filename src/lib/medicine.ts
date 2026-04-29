import type { IMedicine, IStockMove, MedicineCategory } from "@/models/Medicine";

export const medicineCategories: MedicineCategory[] = [
  "Medicine",
  "Supplement",
  "First aid",
  "Device",
  "General product",
];

export type MedicineInput = {
  name?: unknown;
  genericName?: unknown;
  brandName?: unknown;
  category?: unknown;
  medicineType?: unknown;
  className?: unknown;
  classType?: unknown;
  classSource?: unknown;
  sku?: unknown;
  ndc?: unknown;
  rxcui?: unknown;
  price?: unknown;
  quantity?: unknown;
  reorderPoint?: unknown;
  shelf?: unknown;
  batchNumber?: unknown;
  expirationDate?: unknown;
  imageUrl?: unknown;
  activeIngredient?: unknown;
  purpose?: unknown;
  use?: unknown;
  directions?: unknown;
  storage?: unknown;
  warnings?: unknown;
  manufacturer?: unknown;
  sourceName?: unknown;
  sourceUrl?: unknown;
  labelUpdated?: unknown;
  notes?: unknown;
};

function stringValue(value: unknown, maxLength = 1000) {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim().slice(0, maxLength);
}

function numberValue(value: unknown, fallback = 0) {
  const parsed = typeof value === "string" ? Number(value) : value;

  if (typeof parsed !== "number" || !Number.isFinite(parsed) || parsed < 0) {
    return fallback;
  }

  return parsed;
}

function wholeNumberValue(value: unknown, fallback = 0) {
  return Math.floor(numberValue(value, fallback));
}

function categoryValue(value: unknown) {
  if (typeof value === "string" && medicineCategories.includes(value as MedicineCategory)) {
    return value as MedicineCategory;
  }

  return "Medicine";
}

function nullableDateValue(value: unknown) {
  if (typeof value !== "string" || !value) {
    return null;
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed;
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

export function normalizeMedicineInput(body: MedicineInput, currentQuantity?: number) {
  return {
    name: stringValue(body.name, 160),
    genericName: stringValue(body.genericName, 160),
    brandName: stringValue(body.brandName, 160),
    category: categoryValue(body.category),
    medicineType: stringValue(body.medicineType, 160),
    className: stringValue(body.className, 160),
    classType: stringValue(body.classType, 40),
    classSource: stringValue(body.classSource, 40),
    sku: stringValue(body.sku, 80),
    ndc: stringValue(body.ndc, 80),
    rxcui: stringValue(body.rxcui, 80),
    price: Number(numberValue(body.price).toFixed(2)),
    quantity:
      typeof currentQuantity === "number"
        ? currentQuantity
        : wholeNumberValue(body.quantity),
    reorderPoint: wholeNumberValue(body.reorderPoint, 10),
    shelf: stringValue(body.shelf, 80),
    batchNumber: stringValue(body.batchNumber, 80),
    expirationDate: nullableDateValue(body.expirationDate),
    imageUrl: stringValue(body.imageUrl, 500),
    activeIngredient: stringValue(body.activeIngredient, 800),
    purpose: stringValue(body.purpose, 800),
    use: stringValue(body.use, 1200),
    directions: stringValue(body.directions, 1200),
    storage: stringValue(body.storage, 500),
    warnings: stringValue(body.warnings, 1500),
    manufacturer: stringValue(body.manufacturer, 160),
    sourceName: stringValue(body.sourceName, 120) || "Manual",
    sourceUrl: stringValue(body.sourceUrl, 500),
    labelUpdated: stringValue(body.labelUpdated, 80),
    notes: stringValue(body.notes, 1000),
  };
}

export type NormalizedMedicineInput = ReturnType<typeof normalizeMedicineInput>;

export function toPublicStockMove(move: IStockMove) {
  const raw = move as IStockMove & { _id?: unknown };

  return {
    id: raw._id ? String(raw._id) : "",
    type: move.type,
    quantity: move.quantity,
    previousQuantity: move.previousQuantity,
    nextQuantity: move.nextQuantity,
    note: move.note,
    createdAt: dateValue(move.createdAt),
  };
}

export function toPublicMedicine(medicine: IMedicine) {
  const maybeDocument = medicine as IMedicine & { toObject?: () => IMedicine };
  const raw =
    typeof maybeDocument.toObject === "function" ? maybeDocument.toObject() : medicine;
  const stockHistory = Array.isArray(raw.stockHistory) ? raw.stockHistory : [];

  return {
    id: String(raw._id),
    name: raw.name,
    genericName: raw.genericName,
    brandName: raw.brandName,
    category: raw.category,
    medicineType: raw.medicineType,
    className: raw.className,
    classType: raw.classType,
    classSource: raw.classSource,
    sku: raw.sku,
    ndc: raw.ndc,
    rxcui: raw.rxcui,
    price: raw.price,
    quantity: raw.quantity,
    reorderPoint: raw.reorderPoint,
    shelf: raw.shelf,
    batchNumber: raw.batchNumber,
    expirationDate: raw.expirationDate ? dateValue(raw.expirationDate) : "",
    imageUrl: raw.imageUrl,
    activeIngredient: raw.activeIngredient,
    purpose: raw.purpose,
    use: raw.use,
    directions: raw.directions,
    storage: raw.storage,
    warnings: raw.warnings,
    manufacturer: raw.manufacturer,
    sourceName: raw.sourceName,
    sourceUrl: raw.sourceUrl,
    labelUpdated: raw.labelUpdated,
    notes: raw.notes,
    stockHistory: stockHistory.map(toPublicStockMove),
    createdAt: dateValue(raw.createdAt),
    updatedAt: dateValue(raw.updatedAt),
  };
}
