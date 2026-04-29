"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

const categories = ["Medicine", "Supplement", "First aid", "Device", "General product"] as const;

type Category = (typeof categories)[number];
type StockMoveType = "check-in" | "check-out" | "adjustment";

type StockMove = {
  id: string;
  type: StockMoveType;
  quantity: number;
  previousQuantity: number;
  nextQuantity: number;
  note: string;
  createdAt: string;
};

type Medicine = {
  id: string;
  name: string;
  genericName: string;
  brandName: string;
  category: Category;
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
  expirationDate: string;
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
  stockHistory: StockMove[];
  createdAt: string;
  updatedAt: string;
};

type MedicineDraft = {
  id: string;
  name: string;
  genericName: string;
  brandName: string;
  category: Category;
  medicineType: string;
  className: string;
  classType: string;
  classSource: string;
  sku: string;
  ndc: string;
  rxcui: string;
  price: string;
  quantity: string;
  reorderPoint: string;
  shelf: string;
  batchNumber: string;
  expirationDate: string;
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
};

type SearchItem = Omit<
  Medicine,
  | "category"
  | "price"
  | "quantity"
  | "reorderPoint"
  | "shelf"
  | "batchNumber"
  | "expirationDate"
  | "notes"
  | "stockHistory"
  | "createdAt"
  | "updatedAt"
> & {
  productType: string;
  pharmacologicClass: string;
};

type ApiResponse = {
  authenticated?: boolean;
  medicines?: Medicine[];
  medicine?: Medicine;
  message?: string;
  meta?: {
    lastUpdated?: string;
  };
};

type SearchResponse = {
  medicines?: SearchItem[];
  message?: string;
  meta?: {
    lastUpdated?: string;
  };
};

function blankDraft(): MedicineDraft {
  return {
    id: "",
    name: "",
    genericName: "",
    brandName: "",
    category: "Medicine",
    medicineType: "",
    className: "",
    classType: "",
    classSource: "",
    sku: "",
    ndc: "",
    rxcui: "",
    price: "",
    quantity: "0",
    reorderPoint: "10",
    shelf: "",
    batchNumber: "",
    expirationDate: "",
    imageUrl: "",
    activeIngredient: "",
    purpose: "",
    use: "",
    directions: "",
    storage: "",
    warnings: "",
    manufacturer: "",
    sourceName: "Manual",
    sourceUrl: "",
    labelUpdated: "",
    notes: "",
  };
}

function money(value: number) {
  return new Intl.NumberFormat("en-US", {
    currency: "USD",
    style: "currency",
  }).format(value);
}

function dateOnly(value: string) {
  if (!value) {
    return "";
  }

  if (/^\d{8}$/.test(value)) {
    return `${value.slice(0, 4)}-${value.slice(4, 6)}-${value.slice(6, 8)}`;
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return parsed.toISOString().slice(0, 10);
}

function displayDate(value: string) {
  const normalized = dateOnly(value);

  if (!normalized) {
    return "No date";
  }

  return normalized;
}

function makeSku(name: string, ndc: string) {
  if (ndc) {
    return `NDC-${ndc}`;
  }

  const key = name
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 16);

  return `MED-${key || "ITEM"}`;
}

function toDraft(medicine: Medicine): MedicineDraft {
  return {
    id: medicine.id,
    name: medicine.name,
    genericName: medicine.genericName,
    brandName: medicine.brandName,
    category: medicine.category,
    medicineType: medicine.medicineType,
    className: medicine.className,
    classType: medicine.classType,
    classSource: medicine.classSource,
    sku: medicine.sku,
    ndc: medicine.ndc,
    rxcui: medicine.rxcui,
    price: String(medicine.price),
    quantity: String(medicine.quantity),
    reorderPoint: String(medicine.reorderPoint),
    shelf: medicine.shelf,
    batchNumber: medicine.batchNumber,
    expirationDate: dateOnly(medicine.expirationDate),
    imageUrl: medicine.imageUrl,
    activeIngredient: medicine.activeIngredient,
    purpose: medicine.purpose,
    use: medicine.use,
    directions: medicine.directions,
    storage: medicine.storage,
    warnings: medicine.warnings,
    manufacturer: medicine.manufacturer,
    sourceName: medicine.sourceName,
    sourceUrl: medicine.sourceUrl,
    labelUpdated: medicine.labelUpdated,
    notes: medicine.notes,
  };
}

function ProductImage({ imageUrl, name }: { imageUrl: string; name: string }) {
  const [failedImageUrl, setFailedImageUrl] = useState("");
  const visibleImageUrl = imageUrl && failedImageUrl !== imageUrl ? imageUrl : "";

  return (
    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-200 bg-white">
      {visibleImageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={visibleImageUrl}
          alt={name}
          className="h-full w-full object-contain p-1"
          onError={() => setFailedImageUrl(visibleImageUrl)}
        />
      ) : (
        <span className="text-xs font-bold text-emerald-700">MED</span>
      )}
    </div>
  );
}

export default function AdminMedicineManager() {
  const [checkingSession, setCheckingSession] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [pin, setPin] = useState("");
  const [loginMessage, setLoginMessage] = useState("");
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [draft, setDraft] = useState<MedicineDraft>(() => blankDraft());
  const [filter, setFilter] = useState("");
  const [lookup, setLookup] = useState("");
  const [lookupResults, setLookupResults] = useState<SearchItem[]>([]);
  const [lookupPreviewId, setLookupPreviewId] = useState("");
  const [message, setMessage] = useState("");
  const [lookupMessage, setLookupMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [stockQuantities, setStockQuantities] = useState<Record<string, string>>({});
  const [stockNotes, setStockNotes] = useState<Record<string, string>>({});
  const [alertTime, setAlertTime] = useState(0);

  async function loadMedicines(query = "") {
    setLoading(true);
    try {
      const response = await fetch(
        `/api/admin/medicines${query ? `?query=${encodeURIComponent(query)}` : ""}`,
        { cache: "no-store" },
      );
      const data = (await response.json()) as ApiResponse;

      if (response.status === 401) {
        setAuthenticated(false);
        setMedicines([]);
        return;
      }

      if (!response.ok) {
        setMessage(data.message ?? "Unable to load medicines.");
        return;
      }

      const nextMedicines = data.medicines ?? [];
      setMedicines(nextMedicines);
      setSelectedId((current) =>
        nextMedicines.some((medicine) => medicine.id === current)
          ? current
          : nextMedicines[0]?.id ?? "",
      );
    } catch {
      setMessage("Unable to load medicines.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const response = await fetch("/api/admin/session", { cache: "no-store" });
        const data = (await response.json()) as ApiResponse;

        if (!active) {
          return;
        }

        setAuthenticated(Boolean(data.authenticated));
        setAlertTime(Date.now());

        if (data.authenticated) {
          await loadMedicines();
        }
      } catch {
        if (active) {
          setLoginMessage("Unable to check admin session.");
        }
      } finally {
        if (active) {
          setCheckingSession(false);
        }
      }
    }

    checkSession();

    return () => {
      active = false;
    };
  }, []);

  const selectedMedicine =
    medicines.find((medicine) => medicine.id === selectedId) ?? medicines[0] ?? null;
  const lookupPreview =
    lookupResults.find((item) => item.id === lookupPreviewId) ?? lookupResults[0] ?? null;

  const stats = useMemo(() => {
    const stockValue = medicines.reduce(
      (total, medicine) => total + medicine.price * medicine.quantity,
      0,
    );
    const units = medicines.reduce((total, medicine) => total + medicine.quantity, 0);
    const lowStock = medicines.filter(
      (medicine) => medicine.quantity <= medicine.reorderPoint,
    ).length;
    const expiring = medicines.filter((medicine) => {
      if (!medicine.expirationDate) {
        return false;
      }

      const expires = new Date(medicine.expirationDate).getTime();
      const limit = alertTime + 1000 * 60 * 60 * 24 * 45;
      return expires <= limit;
    }).length;

    return { expiring, lowStock, stockValue, units };
  }, [alertTime, medicines]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoginMessage("");

    if (!/^\d{4,6}$/.test(pin)) {
      setLoginMessage("PIN must be 4 to 6 numbers.");
      return;
    }

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const data = (await response.json()) as ApiResponse;

      if (!response.ok) {
        setLoginMessage(data.message ?? "PIN login failed.");
        return;
      }

      setAuthenticated(true);
      setPin("");
      await loadMedicines();
    } catch {
      setLoginMessage("PIN login failed.");
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false);
    setMedicines([]);
    setSelectedId("");
    setDraft(blankDraft());
  }

  async function handleLookup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = lookup.trim();
    setLookupMessage("");

    if (query.length < 2) {
      setLookupResults([]);
      setLookupPreviewId("");
      setLookupMessage("Search with at least 2 characters.");
      return;
    }

    setLookupLoading(true);

    try {
      const response = await fetch(`/api/medicines/search?query=${encodeURIComponent(query)}`, {
        cache: "no-store",
      });
      const data = (await response.json()) as SearchResponse;

      if (!response.ok) {
        setLookupResults([]);
        setLookupPreviewId("");
        setLookupMessage(data.message ?? "No medicine data found.");
        return;
      }

      const nextResults = data.medicines ?? [];
      setLookupResults(nextResults);
      setLookupPreviewId(nextResults[0]?.id ?? "");
      setLookupMessage(data.message ?? "");
    } catch {
      setLookupResults([]);
      setLookupPreviewId("");
      setLookupMessage("Medicine lookup is unavailable right now.");
    } finally {
      setLookupLoading(false);
    }
  }

  async function handleSeeAllDrugs() {
    setLookupMessage("");
    setLookupLoading(true);

    try {
      const response = await fetch("/api/medicines/search?all=true", {
        cache: "no-store",
      });
      const data = (await response.json()) as SearchResponse;

      if (!response.ok) {
        setLookupResults([]);
        setLookupPreviewId("");
        setLookupMessage(data.message ?? "Unable to load all drugs.");
        return;
      }

      const nextResults = data.medicines ?? [];
      setLookupResults(nextResults);
      setLookupPreviewId(nextResults[0]?.id ?? "");
      setLookupMessage(
        data.message ?? `Showing ${nextResults.length} available drugs.`,
      );
    } catch {
      setLookupResults([]);
      setLookupPreviewId("");
      setLookupMessage("Unable to load all drugs right now.");
    } finally {
      setLookupLoading(false);
    }
  }

  function applyLookup(item: SearchItem) {
    setDraft({
      ...blankDraft(),
      name: item.name,
      genericName: item.genericName,
      brandName: item.brandName,
      medicineType: item.medicineType || item.pharmacologicClass,
      className: item.className,
      classType: item.classType,
      classSource: item.classSource,
      sku: makeSku(item.name, item.ndc),
      ndc: item.ndc,
      rxcui: item.rxcui,
      imageUrl: item.imageUrl,
      activeIngredient: item.activeIngredient,
      purpose: item.purpose,
      use: item.use,
      directions: item.directions,
      storage: item.storage,
      warnings: item.warnings,
      manufacturer: item.manufacturer,
      sourceName: item.sourceName,
      sourceUrl: item.sourceUrl,
      labelUpdated: item.labelUpdated,
    });
    setMessage(`${item.name} is ready to save to MongoDB.`);
  }

  async function saveMedicine(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");

    if (!draft.name.trim()) {
      setMessage("Medicine name is required.");
      return;
    }

    setSaving(true);

    try {
      const method = draft.id ? "PUT" : "POST";
      const url = draft.id
        ? `/api/admin/medicines/${encodeURIComponent(draft.id)}`
        : "/api/admin/medicines";
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(draft),
      });
      const data = (await response.json()) as ApiResponse;

      if (!response.ok || !data.medicine) {
        setMessage(data.message ?? "Unable to save medicine.");
        return;
      }

      setMedicines((current) => {
        if (draft.id) {
          return current.map((medicine) =>
            medicine.id === data.medicine?.id ? data.medicine : medicine,
          );
        }

        return [data.medicine as Medicine, ...current];
      });
      setSelectedId(data.medicine.id);
      setDraft(blankDraft());
      setMessage(data.message ?? "Medicine saved.");
    } catch {
      setMessage("Unable to save medicine.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteMedicine(id: string) {
    const target = medicines.find((medicine) => medicine.id === id);

    if (!target || !window.confirm(`Remove ${target.name} from storage records?`)) {
      return;
    }

    const response = await fetch(`/api/admin/medicines/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    const data = (await response.json()) as ApiResponse;

    if (!response.ok) {
      setMessage(data.message ?? "Unable to remove medicine.");
      return;
    }

    setMedicines((current) => current.filter((medicine) => medicine.id !== id));
    setSelectedId((current) => (current === id ? "" : current));
    setMessage("Medicine removed.");
  }

  async function moveStock(id: string, type: StockMoveType) {
    const quantity = stockQuantities[id] || "1";
    const note = stockNotes[id] || "";
    const response = await fetch(`/api/admin/medicines/${encodeURIComponent(id)}/stock`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note, quantity, type }),
    });
    const data = (await response.json()) as ApiResponse;

    if (!response.ok || !data.medicine) {
      setMessage(data.message ?? "Unable to update stock.");
      return;
    }

    setMedicines((current) =>
      current.map((medicine) =>
        medicine.id === data.medicine?.id ? data.medicine : medicine,
      ),
    );
    setSelectedId(data.medicine.id);
    setStockQuantities((current) => ({ ...current, [id]: "1" }));
    setStockNotes((current) => ({ ...current, [id]: "" }));
    setMessage(data.message ?? "Stock updated.");
  }

  if (checkingSession) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 p-4 text-white">
        <div className="rounded-lg border border-white/10 bg-white/10 px-6 py-5 text-sm">
          Checking admin session...
        </div>
      </main>
    );
  }

  if (!authenticated) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10 text-white">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-sm rounded-lg border border-white/10 bg-white p-6 text-slate-950 shadow-2xl"
        >
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-emerald-700">
            Admin panel
          </p>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">
            Medicine storage
          </h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Enter the 4-6 number PIN to manage MongoDB storage records.
          </p>
          <label htmlFor="adminPin" className="mt-6 block text-sm font-medium">
            Admin PIN
          </label>
          <input
            id="adminPin"
            value={pin}
            onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            type="password"
            className="mt-2 h-12 w-full rounded-md border border-slate-300 px-3 text-center text-xl tracking-[0.4em]"
            autoFocus
          />
          {loginMessage ? (
            <p className="mt-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
              {loginMessage}
            </p>
          ) : null}
          <button
            type="submit"
            className="mt-5 h-11 w-full rounded-md bg-emerald-700 text-sm font-semibold text-white transition hover:bg-emerald-800"
          >
            Enter management
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 text-slate-950">
      <header className="border-b border-slate-200 bg-slate-950 text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
              Admin management
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight">
              Medicine Storage Panel
            </h1>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={() => {
                setDraft(blankDraft());
                setMessage("");
              }}
              className="h-10 rounded-md border border-white/20 px-4 text-sm font-semibold text-white transition hover:bg-white/10"
            >
              New medicine
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="h-10 rounded-md bg-white px-4 text-sm font-semibold text-slate-950 transition hover:bg-slate-100"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="grid gap-3 md:grid-cols-4">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold uppercase text-slate-500">Items</p>
            <p className="mt-2 text-2xl font-semibold">{medicines.length}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold uppercase text-slate-500">Units</p>
            <p className="mt-2 text-2xl font-semibold">{stats.units}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold uppercase text-slate-500">Storage value</p>
            <p className="mt-2 text-2xl font-semibold">{money(stats.stockValue)}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <p className="text-xs font-semibold uppercase text-slate-500">Alerts</p>
            <p className="mt-2 text-2xl font-semibold">
              {stats.lowStock} low / {stats.expiring} expiring
            </p>
          </div>
        </div>

        {message ? (
          <p className="mt-4 rounded-md border border-sky-200 bg-sky-50 px-3 py-2 text-sm text-sky-900">
            {message}
          </p>
        ) : null}

        <div className="mt-6 grid gap-6 xl:grid-cols-[420px_1fr]">
          <aside className="space-y-6">
            <section className="rounded-lg border border-slate-200 bg-white p-5">
              <h2 className="text-lg font-semibold">Free medicine lookup</h2>
              <p className="mt-1 text-sm leading-6 text-slate-600">
                Import basic name, image, details, and medicine type, then add your own price and storage data.
              </p>
              <form onSubmit={handleLookup} className="mt-4 space-y-2">
                <div className="flex gap-2">
                  <input
                    value={lookup}
                    onChange={(event) => {
                      setLookup(event.target.value);
                      setLookupMessage("");
                    }}
                    className="h-10 min-w-0 flex-1 rounded-md border border-slate-300 px-3 text-sm"
                    placeholder="aspirin, amoxicillin..."
                  />
                  <button
                    type="submit"
                    disabled={lookupLoading}
                    className="h-10 rounded-md bg-emerald-700 px-4 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:bg-slate-400"
                  >
                    {lookupLoading ? "..." : "Find"}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={handleSeeAllDrugs}
                  disabled={lookupLoading}
                  className="h-10 w-full rounded-md border border-emerald-700 px-4 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50 disabled:border-slate-300 disabled:text-slate-400"
                >
                  See all drugs
                </button>
              </form>
              {lookupResults.length > 0 ? (
                <div className="mt-4 space-y-3">
                  <div>
                    <label
                      htmlFor="lookupResult"
                      className="text-sm font-medium text-slate-700"
                    >
                      Matched medicine
                    </label>
                    <select
                      id="lookupResult"
                      value={lookupPreview?.id ?? ""}
                      onChange={(event) => setLookupPreviewId(event.target.value)}
                      className="mt-1 h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm"
                    >
                      {lookupResults.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {lookupPreview ? (
                    <article className="rounded-md border border-slate-200 bg-slate-50 p-3">
                      <div className="flex gap-3">
                        <ProductImage
                          imageUrl={lookupPreview.imageUrl}
                          name={lookupPreview.name}
                        />
                        <div className="min-w-0 flex-1">
                          <h3 className="break-words text-sm font-semibold">
                            {lookupPreview.name}
                          </h3>
                          <p className="mt-1 text-xs text-slate-500">
                            {lookupPreview.medicineType ||
                              lookupPreview.productType ||
                              "Medicine data"}
                          </p>
                          <p className="mt-2 line-clamp-3 text-xs leading-5 text-slate-600">
                            {lookupPreview.use ||
                              lookupPreview.purpose ||
                              lookupPreview.activeIngredient ||
                              "No details available."}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => applyLookup(lookupPreview)}
                        className="mt-3 h-8 rounded-md border border-emerald-700 px-3 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-50"
                      >
                        Use this data
                      </button>
                    </article>
                  ) : null}

                  <div className="rounded-md border border-slate-200 bg-white">
                    <div className="border-b border-slate-100 px-3 py-2">
                      <p className="text-xs font-semibold uppercase text-slate-500">
                        All API results ({lookupResults.length})
                      </p>
                    </div>
                    <div className="max-h-56 divide-y divide-slate-100 overflow-y-auto">
                      {lookupResults.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setLookupPreviewId(item.id)}
                          className={`flex w-full items-start gap-3 px-3 py-2 text-left transition hover:bg-emerald-50 ${
                            lookupPreview?.id === item.id ? "bg-emerald-50" : ""
                          }`}
                        >
                          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-600" />
                          <span className="min-w-0">
                            <span className="block break-words text-sm font-semibold text-slate-900">
                              {item.name}
                            </span>
                            <span className="mt-1 block truncate text-xs text-slate-500">
                              {item.genericName ||
                                item.medicineType ||
                                item.productType ||
                                "Medicine data"}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null}
              {lookupMessage ? (
                <p className="mt-3 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                  {lookupMessage}
                </p>
              ) : null}
            </section>

            <section className="rounded-lg border border-slate-200 bg-white p-5">
              <h2 className="text-lg font-semibold">
                {draft.id ? "Edit storage record" : "Add storage record"}
              </h2>
              <form onSubmit={saveMedicine} className="mt-4 space-y-4">
                <div>
                  <label htmlFor="medicineName" className="text-sm font-medium">
                    Medicine name
                  </label>
                  <input
                    id="medicineName"
                    value={draft.name}
                    onChange={(event) => setDraft({ ...draft, name: event.target.value })}
                    className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="category" className="text-sm font-medium">
                      Category
                    </label>
                    <select
                      id="category"
                      value={draft.category}
                      onChange={(event) =>
                        setDraft({ ...draft, category: event.target.value as Category })
                      }
                      className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                    >
                      {categories.map((category) => (
                        <option key={category}>{category}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="medicineType" className="text-sm font-medium">
                      Medicine type
                    </label>
                    <input
                      id="medicineType"
                      value={draft.medicineType}
                      onChange={(event) =>
                        setDraft({ ...draft, medicineType: event.target.value })
                      }
                      className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="price" className="text-sm font-medium">
                      Store price
                    </label>
                    <input
                      id="price"
                      type="number"
                      min="0"
                      step="0.01"
                      value={draft.price}
                      onChange={(event) => setDraft({ ...draft, price: event.target.value })}
                      className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="quantity" className="text-sm font-medium">
                      {draft.id ? "Current stock" : "Opening stock"}
                    </label>
                    <input
                      id="quantity"
                      type="number"
                      min="0"
                      step="1"
                      value={draft.quantity}
                      onChange={(event) =>
                        setDraft({ ...draft, quantity: event.target.value })
                      }
                      disabled={Boolean(draft.id)}
                      className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm disabled:bg-slate-100"
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="reorderPoint" className="text-sm font-medium">
                      Reorder point
                    </label>
                    <input
                      id="reorderPoint"
                      type="number"
                      min="0"
                      step="1"
                      value={draft.reorderPoint}
                      onChange={(event) =>
                        setDraft({ ...draft, reorderPoint: event.target.value })
                      }
                      className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="shelf" className="text-sm font-medium">
                      Shelf / location
                    </label>
                    <input
                      id="shelf"
                      value={draft.shelf}
                      onChange={(event) => setDraft({ ...draft, shelf: event.target.value })}
                      className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                    />
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="batchNumber" className="text-sm font-medium">
                      Batch
                    </label>
                    <input
                      id="batchNumber"
                      value={draft.batchNumber}
                      onChange={(event) =>
                        setDraft({ ...draft, batchNumber: event.target.value })
                      }
                      className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                    />
                  </div>
                  <div>
                    <label htmlFor="expirationDate" className="text-sm font-medium">
                      Expiration
                    </label>
                    <input
                      id="expirationDate"
                      type="date"
                      value={draft.expirationDate}
                      onChange={(event) =>
                        setDraft({ ...draft, expirationDate: event.target.value })
                      }
                      className="mt-1 h-10 w-full rounded-md border border-slate-300 px-3 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="details" className="text-sm font-medium">
                    Basic details
                  </label>
                  <textarea
                    id="details"
                    rows={3}
                    value={draft.use}
                    onChange={(event) => setDraft({ ...draft, use: event.target.value })}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="notes" className="text-sm font-medium">
                    Storage notes
                  </label>
                  <textarea
                    id="notes"
                    rows={3}
                    value={draft.notes}
                    onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
                    className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    type="submit"
                    disabled={saving}
                    className="h-10 rounded-md bg-slate-950 px-4 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:bg-slate-400"
                  >
                    {saving ? "Saving..." : draft.id ? "Save changes" : "Save medicine"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraft(blankDraft())}
                    className="h-10 rounded-md border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition hover:border-slate-500"
                  >
                    Clear
                  </button>
                </div>
              </form>
            </section>
          </aside>

          <section className="rounded-lg border border-slate-200 bg-white">
            <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="text-lg font-semibold">Storage records</h2>
                <p className="text-sm text-slate-600">
                  MongoDB-backed inventory, prices, stock, and medicine basics.
                </p>
              </div>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  loadMedicines(filter);
                }}
                className="flex gap-2"
              >
                <input
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                  className="h-10 w-full rounded-md border border-slate-300 px-3 text-sm lg:w-72"
                  placeholder="Filter name, type, shelf..."
                />
                <button
                  type="submit"
                  className="h-10 rounded-md border border-slate-300 px-4 text-sm font-semibold"
                >
                  Filter
                </button>
              </form>
            </div>

            {loading ? (
              <p className="p-4 text-sm text-slate-600">Loading storage records...</p>
            ) : medicines.length === 0 ? (
              <p className="p-4 text-sm text-slate-600">
                No medicine storage records yet. Search a medicine or add one manually.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {medicines.map((medicine) => {
                  const lowStock = medicine.quantity <= medicine.reorderPoint;

                  return (
                    <article
                      key={medicine.id}
                      className={`p-4 ${selectedId === medicine.id ? "bg-emerald-50/50" : ""}`}
                    >
                      <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
                        <div className="flex min-w-0 gap-3">
                          <ProductImage imageUrl={medicine.imageUrl} name={medicine.name} />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="break-words text-base font-semibold">
                                {medicine.name}
                              </h3>
                              {lowStock ? (
                                <span className="rounded bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-900">
                                  Low stock
                                </span>
                              ) : null}
                            </div>
                            <p className="mt-1 text-sm text-slate-600">
                              {medicine.medicineType || medicine.category} /{" "}
                              {medicine.sku || "No SKU"}
                            </p>
                            <div className="mt-2 grid gap-2 text-xs text-slate-600 sm:grid-cols-4">
                              <span>Stock: {medicine.quantity}</span>
                              <span>Price: {money(medicine.price)}</span>
                              <span>Shelf: {medicine.shelf || "Open"}</span>
                              <span>Exp: {displayDate(medicine.expirationDate)}</span>
                            </div>
                            <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">
                              {medicine.use || medicine.purpose || medicine.activeIngredient || "No details saved."}
                            </p>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <div className="grid grid-cols-[72px_1fr] gap-2">
                            <input
                              aria-label={`Move stock for ${medicine.name}`}
                              type="number"
                              min="1"
                              step="1"
                              value={stockQuantities[medicine.id] ?? "1"}
                              onChange={(event) =>
                                setStockQuantities((current) => ({
                                  ...current,
                                  [medicine.id]: event.target.value,
                                }))
                              }
                              className="h-9 rounded-md border border-slate-300 px-2 text-sm"
                            />
                            <input
                              aria-label={`Stock note for ${medicine.name}`}
                              value={stockNotes[medicine.id] ?? ""}
                              onChange={(event) =>
                                setStockNotes((current) => ({
                                  ...current,
                                  [medicine.id]: event.target.value,
                                }))
                              }
                              className="h-9 rounded-md border border-slate-300 px-2 text-sm"
                              placeholder="Note"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => moveStock(medicine.id, "check-in")}
                              className="h-9 rounded-md bg-emerald-700 text-xs font-semibold text-white transition hover:bg-emerald-800"
                            >
                              Check in
                            </button>
                            <button
                              type="button"
                              onClick={() => moveStock(medicine.id, "check-out")}
                              className="h-9 rounded-md bg-sky-700 text-xs font-semibold text-white transition hover:bg-sky-800"
                            >
                              Check out
                            </button>
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedId(medicine.id)}
                              className="h-8 rounded-md border border-slate-300 text-xs font-semibold"
                            >
                              Detail
                            </button>
                            <button
                              type="button"
                              onClick={() => setDraft(toDraft(medicine))}
                              className="h-8 rounded-md border border-slate-300 text-xs font-semibold"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteMedicine(medicine.id)}
                              className="h-8 rounded-md border border-rose-200 text-xs font-semibold text-rose-700"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {selectedMedicine ? (
          <section className="mt-6 grid gap-6 rounded-lg border border-slate-200 bg-white p-5 xl:grid-cols-[1fr_420px]">
            <div>
              <h2 className="text-lg font-semibold">Selected medicine detail</h2>
              <dl className="mt-4 grid gap-4 text-sm md:grid-cols-2">
                <div>
                  <dt className="font-semibold text-slate-700">Active ingredient</dt>
                  <dd className="mt-1 text-slate-600">
                    {selectedMedicine.activeIngredient || "Not saved"}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-700">Medicine type</dt>
                  <dd className="mt-1 text-slate-600">
                    {selectedMedicine.medicineType || "Not saved"}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-700">Manufacturer</dt>
                  <dd className="mt-1 text-slate-600">
                    {selectedMedicine.manufacturer || "Not saved"}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-slate-700">NDC / RxCUI</dt>
                  <dd className="mt-1 text-slate-600">
                    {selectedMedicine.ndc || "No NDC"} / {selectedMedicine.rxcui || "No RxCUI"}
                  </dd>
                </div>
                <div className="md:col-span-2">
                  <dt className="font-semibold text-slate-700">Warnings</dt>
                  <dd className="mt-1 text-slate-600">
                    {selectedMedicine.warnings || "Not saved"}
                  </dd>
                </div>
                <div className="md:col-span-2">
                  <dt className="font-semibold text-slate-700">Storage notes</dt>
                  <dd className="mt-1 text-slate-600">
                    {selectedMedicine.notes || selectedMedicine.storage || "Not saved"}
                  </dd>
                </div>
              </dl>
            </div>
            <div>
              <h2 className="text-lg font-semibold">Stock history</h2>
              <div className="mt-4 max-h-[360px] space-y-2 overflow-y-auto pr-1">
                {selectedMedicine.stockHistory.length > 0 ? (
                  selectedMedicine.stockHistory.map((move) => (
                    <div
                      key={move.id}
                      className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-sm"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-semibold">
                          {move.type} {move.quantity}
                        </p>
                        <time className="text-xs text-slate-500">
                          {displayDate(move.createdAt)}
                        </time>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {move.previousQuantity} to {move.nextQuantity} / {move.note}
                      </p>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-slate-600">No stock movement yet.</p>
                )}
              </div>
            </div>
          </section>
        ) : null}
      </section>
    </main>
  );
}
