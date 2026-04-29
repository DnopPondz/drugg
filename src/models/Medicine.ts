import {
  Schema,
  model,
  models,
  type Model,
  type Types,
} from "mongoose";

export type MedicineCategory =
  | "Medicine"
  | "Supplement"
  | "First aid"
  | "Device"
  | "General product";

export type StockMoveType = "check-in" | "check-out" | "adjustment";

export interface IStockMove {
  _id?: Types.ObjectId;
  type: StockMoveType;
  quantity: number;
  previousQuantity: number;
  nextQuantity: number;
  note: string;
  createdAt: Date;
}

export interface IMedicine {
  _id: Types.ObjectId;
  name: string;
  genericName: string;
  brandName: string;
  category: MedicineCategory;
  medicineType: string;
  className: string;
  classType: string;
  classSource: string;
  sku: string;
  ndc: string;
  rxcui: string;
  price: number;
  quantity: number;
  reorderPoint: number;
  shelf: string;
  batchNumber: string;
  expirationDate: Date | null;
  imageUrl: string;
  activeIngredient: string;
  purpose: string;
  use: string;
  directions: string;
  storage: string;
  warnings: string;
  manufacturer: string;
  sourceName: string;
  sourceUrl: string;
  labelUpdated: string;
  notes: string;
  stockHistory: IStockMove[];
  createdAt: Date;
  updatedAt: Date;
}

const StockMoveSchema = new Schema<IStockMove>(
  {
    type: {
      type: String,
      enum: ["check-in", "check-out", "adjustment"],
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
    },
    previousQuantity: {
      type: Number,
      required: true,
      min: 0,
    },
    nextQuantity: {
      type: Number,
      required: true,
      min: 0,
    },
    note: {
      type: String,
      default: "",
      maxlength: 240,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    _id: true,
  },
);

const MedicineSchema = new Schema<IMedicine>(
  {
    name: {
      type: String,
      required: [true, "Medicine name is required"],
      trim: true,
      maxlength: [160, "Medicine name must be 160 characters or fewer"],
      index: true,
    },
    genericName: {
      type: String,
      default: "",
      trim: true,
      index: true,
    },
    brandName: {
      type: String,
      default: "",
      trim: true,
    },
    category: {
      type: String,
      enum: ["Medicine", "Supplement", "First aid", "Device", "General product"],
      default: "Medicine",
      index: true,
    },
    medicineType: {
      type: String,
      default: "",
      trim: true,
      index: true,
    },
    className: {
      type: String,
      default: "",
      trim: true,
    },
    classType: {
      type: String,
      default: "",
      trim: true,
    },
    classSource: {
      type: String,
      default: "",
      trim: true,
    },
    sku: {
      type: String,
      default: "",
      trim: true,
      index: true,
    },
    ndc: {
      type: String,
      default: "",
      trim: true,
      index: true,
    },
    rxcui: {
      type: String,
      default: "",
      trim: true,
    },
    price: {
      type: Number,
      default: 0,
      min: [0, "Price cannot be negative"],
    },
    quantity: {
      type: Number,
      default: 0,
      min: [0, "Quantity cannot be negative"],
    },
    reorderPoint: {
      type: Number,
      default: 10,
      min: [0, "Reorder point cannot be negative"],
    },
    shelf: {
      type: String,
      default: "",
      trim: true,
    },
    batchNumber: {
      type: String,
      default: "",
      trim: true,
    },
    expirationDate: {
      type: Date,
      default: null,
    },
    imageUrl: {
      type: String,
      default: "",
      trim: true,
    },
    activeIngredient: {
      type: String,
      default: "",
      trim: true,
    },
    purpose: {
      type: String,
      default: "",
      trim: true,
    },
    use: {
      type: String,
      default: "",
      trim: true,
    },
    directions: {
      type: String,
      default: "",
      trim: true,
    },
    storage: {
      type: String,
      default: "",
      trim: true,
    },
    warnings: {
      type: String,
      default: "",
      trim: true,
    },
    manufacturer: {
      type: String,
      default: "",
      trim: true,
    },
    sourceName: {
      type: String,
      default: "Manual",
      trim: true,
    },
    sourceUrl: {
      type: String,
      default: "",
      trim: true,
    },
    labelUpdated: {
      type: String,
      default: "",
      trim: true,
    },
    notes: {
      type: String,
      default: "",
      trim: true,
      maxlength: [1000, "Notes must be 1000 characters or fewer"],
    },
    stockHistory: {
      type: [StockMoveSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

MedicineSchema.index({ name: "text", genericName: "text", brandName: "text" });

const Medicine =
  (models.Medicine as Model<IMedicine> | undefined) ??
  model<IMedicine>("Medicine", MedicineSchema);

export default Medicine;
