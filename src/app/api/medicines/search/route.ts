import { NextResponse, type NextRequest } from "next/server";

export const dynamic = "force-dynamic";

const OPENFDA_LABEL_URL = "https://api.fda.gov/drug/label.json";
const DAILYMED_ORIGIN = "https://dailymed.nlm.nih.gov";
const DAILYMED_SERVICE_URL =
  "https://dailymed.nlm.nih.gov/dailymed/services/v2";
const RXNAV_DRUGS_URL = "https://rxnav.nlm.nih.gov/REST/drugs.json";
const RXNAV_PRESCRIBE_DRUGS_URL =
  "https://rxnav.nlm.nih.gov/REST/Prescribe/drugs.json";
const RXNAV_DISPLAY_NAMES_URL =
  "https://rxnav.nlm.nih.gov/REST/displaynames.json";
const RXNAV_APPROXIMATE_TERM_URL =
  "https://rxnav.nlm.nih.gov/REST/approximateTerm.json";
const RXCLASS_DRUG_NAME_URL =
  "https://rxnav.nlm.nih.gov/REST/rxclass/class/byDrugName.json";
const REQUEST_TIMEOUT_MS = 3500;
const ALL_DRUG_REQUEST_TIMEOUT_MS = 15000;
const ALL_DRUG_LIMIT = "50";
const RXNAV_SEARCH_LIMIT = 80;

type OpenFdaRecord = {
  id?: string;
  set_id?: string;
  effective_time?: string;
  active_ingredient?: string[];
  dosage_and_administration?: string[];
  indications_and_usage?: string[];
  purpose?: string[];
  storage_and_handling?: string[];
  warnings?: string[];
  openfda?: {
    brand_name?: string[];
    generic_name?: string[];
    manufacturer_name?: string[];
    package_ndc?: string[];
    pharm_class_epc?: string[];
    product_ndc?: string[];
    product_type?: string[];
    route?: string[];
    rxcui?: string[];
    spl_set_id?: string[];
  };
};

type OpenFdaResponse = {
  meta?: {
    disclaimer?: string;
    last_updated?: string;
  };
  results?: OpenFdaRecord[];
};

type DailyMedMediaResponse = {
  data?: {
    media?: Array<{
      mime_type?: string;
      url?: string;
      name?: string;
    }>;
  };
};

type DailyMedSplResponse = {
  data?: Array<{
    published_date?: string;
    setid?: string;
    title?: string;
  }>;
};

type RxClassResponse = {
  rxclassDrugInfoList?: {
    rxclassDrugInfo?: Array<{
      rxclassMinConceptItem?: {
        className?: string;
        classType?: string;
      };
      relaSource?: string;
    }>;
  };
};

type RxNavConcept = {
  rxcui?: string;
  name?: string;
  synonym?: string;
  tty?: string;
};

type RxNavDrugsResponse = {
  drugGroup?: {
    conceptGroup?: Array<{
      tty?: string;
      conceptProperties?: RxNavConcept[];
    }>;
  };
};

type RxNavDisplayNamesResponse = {
  displayTermsList?: {
    term?: string[];
  };
};

type RxNavApproximateResponse = {
  approximateGroup?: {
    candidate?: RxNavCandidate[];
  };
};

type RxNavCandidate = {
  rxcui?: string;
  name?: string;
  source?: string;
  score?: string;
  rank?: string;
};

type MedicineClass = {
  medicineType: string;
  className: string;
  classType: string;
  classSource: string;
};

const fallbackMedicines = [
  {
    id: "fallback-acetaminophen",
    name: "Pain Reliever Extra Strength (Acetaminophen)",
    genericName: "ACETAMINOPHEN",
    brandName: "Pain Reliever Extra Strength",
    manufacturer: "Valu Merchandisers Company",
    productType: "HUMAN OTC DRUG",
    route: "ORAL",
    ndc: "63941-519",
    rxcui: "",
    activeIngredient: "Acetaminophen 500 mg",
    purpose: "Pain reliever/fever reducer",
    medicineType: "Pain reliever/fever reducer",
    className: "Analgesics",
    classType: "Starter",
    classSource: "Starter",
    use: "Temporarily relieves minor aches and pains and temporarily reduces fever.",
    directions: "Follow the current product label.",
    storage: "Store at controlled room temperature and avoid high humidity.",
    warnings:
      "Contains acetaminophen. Severe liver damage may occur if more than the labeled dose is taken.",
    pharmacologicClass: "",
    imageUrl: "/medicine-placeholder.svg",
    labelUpdated: "20260102",
    sourceName: "Starter label data",
    sourceUrl:
      "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=0005aafa-08f8-4990-a54d-cc097195708f",
  },
  {
    id: "fallback-ibuprofen",
    name: "Ibuprofen Dye Free 200 mg",
    genericName: "IBUPROFEN",
    brandName: "Ibuprofen Dye Free",
    manufacturer: "CVS Pharmacy",
    productType: "HUMAN OTC DRUG",
    route: "ORAL",
    ndc: "59779-438",
    rxcui: "310965",
    activeIngredient: "Ibuprofen USP 200 mg",
    purpose: "Pain reliever/fever reducer",
    medicineType: "Nonsteroidal Anti-inflammatory Drug",
    className: "Nonsteroidal Anti-inflammatory Drug",
    classType: "EPC",
    classSource: "openFDA",
    use: "Temporarily relieves minor aches and pains and temporarily reduces fever.",
    directions: "Use the smallest effective dose and follow the current product label.",
    storage: "Avoid excessive heat.",
    warnings:
      "NSAIDs may cause stomach bleeding and can increase risk of heart attack, heart failure, and stroke.",
    pharmacologicClass: "Nonsteroidal Anti-inflammatory Drug [EPC]",
    imageUrl: "/medicine-placeholder.svg",
    labelUpdated: "20250401",
    sourceName: "Starter label data",
    sourceUrl:
      "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=00653b7c-7099-487e-9a01-e89781c21323",
  },
  {
    id: "fallback-aspirin",
    name: "Low Dose Aspirin 81 mg",
    genericName: "ASPIRIN",
    brandName: "Low Dose Aspirin",
    manufacturer: "P & L Development, LLC",
    productType: "HUMAN OTC DRUG",
    route: "ORAL",
    ndc: "59726-065",
    rxcui: "308416",
    activeIngredient: "Aspirin 81 mg (NSAID)",
    purpose: "Pain reliever",
    medicineType: "Nonsteroidal Anti-inflammatory Drug",
    className: "Nonsteroidal Anti-inflammatory Drug",
    classType: "EPC",
    classSource: "openFDA",
    use: "Temporary relief of minor aches and pains or as recommended by your doctor.",
    directions: "Follow the current product label.",
    storage: "Store between 15-30 C (59-86 F).",
    warnings:
      "Aspirin may cause severe allergic reaction and NSAID stomach bleeding risk. Check the full label before use.",
    pharmacologicClass: "Nonsteroidal Anti-inflammatory Drug [EPC]",
    imageUrl: "/medicine-placeholder.svg",
    labelUpdated: "20240416",
    sourceName: "Starter label data",
    sourceUrl:
      "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=0058175f-3474-40c3-a046-6cfaec86d84b",
  },
  {
    id: "fallback-amoxicillin",
    name: "Amoxicillin 500 mg",
    genericName: "AMOXICILLIN",
    brandName: "Amoxicillin",
    manufacturer: "Starter data",
    productType: "HUMAN PRESCRIPTION DRUG",
    route: "ORAL",
    ndc: "",
    rxcui: "723",
    activeIngredient: "Amoxicillin 500 mg",
    purpose: "Penicillin-class antibacterial",
    medicineType: "Penicillin-class Antibacterial",
    className: "Penicillin-class Antibacterial",
    classType: "EPC",
    classSource: "Starter",
    use: "Prescription antibiotic used under clinician direction for susceptible bacterial infections.",
    directions: "Use only as prescribed and follow the current product label.",
    storage: "Store as directed on the dispensed product label.",
    warnings:
      "May cause allergic reactions, including serious reactions in people with penicillin allergy. Use only with clinician guidance.",
    pharmacologicClass: "Penicillin-class Antibacterial [EPC]",
    imageUrl: "/medicine-placeholder.svg",
    labelUpdated: "starter data",
    sourceName: "Starter label data",
    sourceUrl: "https://dailymed.nlm.nih.gov/dailymed/",
  },
];

function first(values?: string[]) {
  return values?.find((value) => value.trim())?.trim() ?? "";
}

function cleanText(value: string) {
  return value
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function sentence(value: string, maxLength = 360) {
  const cleaned = cleanText(value);

  if (cleaned.length <= maxLength) {
    return cleaned;
  }

  return `${cleaned.slice(0, maxLength - 3).trim()}...`;
}

function safeQuery(value: string) {
  return value
    .replace(/[()"]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
}

function labelSearch(value: string) {
  const phrase = safeQuery(value);

  return [
    `openfda.brand_name:"${phrase}"`,
    `openfda.generic_name:"${phrase}"`,
    `openfda.substance_name:"${phrase}"`,
    `active_ingredient:"${phrase}"`,
  ].join("+OR+");
}

async function fetchJson<T>(url: string, timeoutMs = REQUEST_TIMEOUT_MS) {
  const response = await fetch(url, {
    cache: "no-store",
    headers: {
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error(`Request failed with ${response.status}`);
  }

  return (await response.json()) as T;
}

function dailyMedUrl(value?: string) {
  if (!value) {
    return "";
  }

  try {
    return new URL(value, DAILYMED_ORIGIN).href;
  } catch {
    return "";
  }
}

async function getDailyMedImage(setId: string) {
  if (!setId) {
    return "";
  }

  const url = `${DAILYMED_SERVICE_URL}/spls/${encodeURIComponent(
    setId,
  )}/media.json`;
  const data = await fetchJson<DailyMedMediaResponse>(url);
  const image = data?.data?.media?.find((media) =>
    media.mime_type?.startsWith("image/"),
  );

  return dailyMedUrl(image?.url);
}

function emptyMedicineClass(): MedicineClass {
  return {
    medicineType: "",
    className: "",
    classType: "",
    classSource: "",
  };
}

async function getMedicineClass(name: string): Promise<MedicineClass> {
  const drugName = safeQuery(name);

  if (!drugName) {
    return emptyMedicineClass();
  }

  const params = new URLSearchParams({
    drugName,
    relaSource: "ALL",
  });
  const data = await fetchJson<RxClassResponse>(
    `${RXCLASS_DRUG_NAME_URL}?${params.toString()}`,
  );
  const classes = data?.rxclassDrugInfoList?.rxclassDrugInfo ?? [];
  const priority = ["EPC", "ATC1-4", "CHEM", "VA", "MOA", "PE"];
  const selected =
    priority
      .map((classType) =>
        classes.find(
          (item) => item.rxclassMinConceptItem?.classType === classType,
        ),
      )
      .find(Boolean) ?? classes[0];
  const classItem = selected?.rxclassMinConceptItem;

  if (!classItem?.className) {
    return emptyMedicineClass();
  }

  return {
    medicineType: classItem.className,
    className: classItem.className,
    classType: classItem.classType ?? "",
    classSource: selected?.relaSource ?? "RxClass",
  };
}

function sourceUrl(setId: string) {
  if (!setId) {
    return "";
  }

  return `https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=${setId}`;
}

function rxNavSourceUrl(rxcui: string) {
  if (!rxcui) {
    return "https://rxnav.nlm.nih.gov/";
  }

  return `https://mor.nlm.nih.gov/RxNav/search?searchBy=RXCUI&searchTerm=${rxcui}`;
}

function termTypeLabel(tty?: string) {
  switch (tty) {
    case "BN":
      return "Brand name";
    case "BPCK":
      return "Branded pack";
    case "GPCK":
      return "Generic pack";
    case "IN":
    case "MIN":
    case "PIN":
      return "Ingredient";
    case "SBD":
      return "Semantic branded drug";
    case "SCD":
      return "Semantic clinical drug";
    case "SCDC":
      return "Clinical drug component";
    case "SBDG":
    case "SCDG":
      return "Dose form group";
    default:
      return tty ? `RxNorm ${tty}` : "RxNorm drug";
  }
}

function routeFromName(name: string) {
  const routes = [
    "Oral",
    "Topical",
    "Ophthalmic",
    "Nasal",
    "Inhalation",
    "Injectable",
    "Intravenous",
    "Subcutaneous",
    "Rectal",
    "Vaginal",
  ];
  const matched = routes.find((route) =>
    name.toLowerCase().includes(route.toLowerCase()),
  );

  return matched?.toUpperCase() ?? "";
}

function brandFromName(name: string) {
  return name.match(/\[([^\]]+)\]/)?.[1] ?? "";
}

function genericFromName(name: string, synonym = "") {
  return name
    .replace(/\[[^\]]+\]/g, "")
    .replace(/\b\d+(\.\d+)?\s*(MG|MCG|G|ML|MEQ|UNT|IU|%)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 160) || synonym.slice(0, 160);
}

function rxNavConceptToMedicine(concept: RxNavConcept) {
  const name = concept.name?.trim() ?? "";
  const rxcui = concept.rxcui ?? "";
  const synonym = concept.synonym?.trim() ?? "";
  const tty = concept.tty ?? "";
  const medicineType = termTypeLabel(tty);

  return {
    id: `rxnav-${rxcui || name}`,
    name,
    genericName: genericFromName(name, synonym),
    brandName: brandFromName(name),
    manufacturer: "",
    productType: "RxNorm",
    route: routeFromName(name),
    ndc: "",
    rxcui,
    activeIngredient: genericFromName(name, synonym),
    purpose: "",
    medicineType,
    className: medicineType,
    classType: tty,
    classSource: "RxNav",
    use: synonym || "RxNorm normalized drug concept from the National Library of Medicine.",
    directions: "",
    storage: "",
    warnings: "",
    pharmacologicClass: "",
    imageUrl: "/medicine-placeholder.svg",
    labelUpdated: "",
    sourceName: "RxNav RxNorm",
    sourceUrl: rxNavSourceUrl(rxcui),
  };
}

function rxNavDisplayTermToMedicine(term: string, index: number) {
  const name = term.trim();

  return {
    id: `rxnav-display-${index}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 60)}`,
    name,
    genericName: genericFromName(name),
    brandName: brandFromName(name),
    manufacturer: "",
    productType: "RxNorm display term",
    route: routeFromName(name),
    ndc: "",
    rxcui: "",
    activeIngredient: genericFromName(name),
    purpose: "",
    medicineType: "RxNorm display term",
    className: "RxNorm display term",
    classType: "DISPLAY",
    classSource: "RxNav",
    use: "Display term from the NLM RxNorm API. Search this name to load richer RxNorm product concepts.",
    directions: "",
    storage: "",
    warnings: "",
    pharmacologicClass: "",
    imageUrl: "/medicine-placeholder.svg",
    labelUpdated: "",
    sourceName: "RxNav RxNorm",
    sourceUrl: "https://rxnav.nlm.nih.gov/",
  };
}

function rxNavApproximateToMedicine(candidate: RxNavCandidate) {
  const name = candidate.name?.trim() ?? "";
  const rxcui = candidate.rxcui ?? "";

  return {
    ...rxNavConceptToMedicine({
      name,
      rxcui,
      synonym: "",
      tty: "APPROX",
    }),
    classType: "APPROX",
    medicineType: "RxNorm approximate match",
    className: "RxNorm approximate match",
    use: "Approximate RxNorm match from the National Library of Medicine.",
  };
}

function rxNavConcepts(data: RxNavDrugsResponse | null) {
  const groups = data?.drugGroup?.conceptGroup ?? [];
  const priority = ["SCD", "SBD", "GPCK", "BPCK", "BN", "IN", "MIN", "PIN"];
  const priorityIndex = (tty?: string) => {
    const index = priority.indexOf(tty ?? "");

    return index === -1 ? priority.length : index;
  };

  return groups
    .sort(
      (left, right) =>
        priorityIndex(left.tty) - priorityIndex(right.tty),
    )
    .flatMap((group) => group.conceptProperties ?? []);
}

async function fromRxNav(query: string) {
  const params = new URLSearchParams({ name: safeQuery(query) });
  const [prescribeResult, fullResult] = await Promise.allSettled([
    fetchJson<RxNavDrugsResponse>(
      `${RXNAV_PRESCRIBE_DRUGS_URL}?${params.toString()}`,
    ),
    fetchJson<RxNavDrugsResponse>(`${RXNAV_DRUGS_URL}?${params.toString()}`),
  ]);
  const prescribeConcepts =
    prescribeResult.status === "fulfilled" ? rxNavConcepts(prescribeResult.value) : [];
  const fullConcepts =
    fullResult.status === "fulfilled" ? rxNavConcepts(fullResult.value) : [];
  const conceptMedicines = uniqueMedicines(
    [...prescribeConcepts, ...fullConcepts].map(rxNavConceptToMedicine),
  ).slice(0, RXNAV_SEARCH_LIMIT);

  if (conceptMedicines.length > 0) {
    return conceptMedicines;
  }

  const approximateParams = new URLSearchParams({
    term: safeQuery(query),
    maxEntries: "12",
  });
  const approximate = await fetchJson<RxNavApproximateResponse>(
    `${RXNAV_APPROXIMATE_TERM_URL}?${approximateParams.toString()}`,
  );

  return uniqueMedicines(
    (approximate?.approximateGroup?.candidate ?? [])
      .filter((candidate) => candidate.name)
      .map(rxNavApproximateToMedicine),
  );
}

async function fromRxNavAll() {
  const data = await fetchJson<RxNavDisplayNamesResponse>(
    RXNAV_DISPLAY_NAMES_URL,
    ALL_DRUG_REQUEST_TIMEOUT_MS,
  );
  const terms = data?.displayTermsList?.term ?? [];

  return terms.map(rxNavDisplayTermToMedicine);
}

async function openFdaMedicinesFromRecords(records: OpenFdaRecord[], enrich: boolean) {
  const medicines = await Promise.all(
    records.map(async (record) => {
      const openfda = record.openfda ?? {};
      const setId = record.set_id || first(openfda.spl_set_id);
      const brandName = first(openfda.brand_name);
      const genericName = first(openfda.generic_name);
      const name =
        brandName && genericName && brandName.toLowerCase() !== genericName.toLowerCase()
          ? `${brandName} (${genericName})`
          : brandName || genericName || first(record.active_ingredient);
      const imageUrl = enrich ? await getDailyMedImage(setId).catch(() => "") : "";
      const medicineClass = enrich
        ? await getMedicineClass(genericName || brandName || name).catch(() =>
            emptyMedicineClass(),
          )
        : emptyMedicineClass();
      const pharmacologicClass = first(openfda.pharm_class_epc);

      return {
        id: record.id || setId || name,
        name,
        genericName,
        brandName,
        manufacturer: first(openfda.manufacturer_name),
        productType: first(openfda.product_type),
        route: first(openfda.route),
        ndc: first(openfda.product_ndc) || first(openfda.package_ndc),
        rxcui: first(openfda.rxcui),
        activeIngredient: sentence(first(record.active_ingredient), 220),
        purpose: sentence(first(record.purpose), 240),
        use: sentence(first(record.indications_and_usage), 360),
        directions: sentence(first(record.dosage_and_administration), 320),
        storage: sentence(first(record.storage_and_handling), 220),
        warnings: sentence(first(record.warnings), 520),
        pharmacologicClass,
        medicineType: medicineClass.medicineType || pharmacologicClass,
        className: medicineClass.className || pharmacologicClass,
        classType: medicineClass.classType || (pharmacologicClass ? "EPC" : ""),
        classSource: medicineClass.classSource || (pharmacologicClass ? "openFDA" : ""),
        imageUrl,
        labelUpdated: record.effective_time ?? "",
        sourceName: "openFDA + DailyMed",
        sourceUrl: sourceUrl(setId),
      };
    }),
  );

  return medicines.filter((medicine) => medicine.name);
}

function uniqueMedicines<T extends { id: string; name: string }>(medicines: T[]) {
  const seen = new Set<string>();

  return medicines.filter((medicine) => {
    const key = `${medicine.name || medicine.id}`.toLowerCase();

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

async function fromOpenFda(query: string) {
  const params = new URLSearchParams({
    limit: "8",
    search: labelSearch(query),
  });
  const apiKey = process.env.OPENFDA_API_KEY;

  if (apiKey) {
    params.set("api_key", apiKey);
  }

  const data = await fetchJson<OpenFdaResponse>(
    `${OPENFDA_LABEL_URL}?${params.toString()}`,
  );
  const records = data?.results ?? [];

  return {
    medicines: await openFdaMedicinesFromRecords(records, true),
    meta: data?.meta ?? {},
  };
}

async function fromOpenFdaAll() {
  const params = new URLSearchParams({
    limit: ALL_DRUG_LIMIT,
  });
  const apiKey = process.env.OPENFDA_API_KEY;

  if (apiKey) {
    params.set("api_key", apiKey);
  }

  const data = await fetchJson<OpenFdaResponse>(
    `${OPENFDA_LABEL_URL}?${params.toString()}`,
  );

  return {
    medicines: await openFdaMedicinesFromRecords(data?.results ?? [], false),
    meta: data?.meta ?? {},
  };
}

async function fromDailyMed(query: string) {
  const params = new URLSearchParams({
    drug_name: safeQuery(query),
    pagesize: "8",
  });
  const data = await fetchJson<DailyMedSplResponse>(
    `${DAILYMED_SERVICE_URL}/spls.json?${params.toString()}`,
  );
  const records = data?.data ?? [];

  const medicines = await Promise.all(
    records.map(async (record) => {
      const setId = record.setid ?? "";
      const imageUrl = await getDailyMedImage(setId).catch(() => "");
      const medicineClass = await getMedicineClass(query).catch(() =>
        emptyMedicineClass(),
      );
      const title = record.title ?? "DailyMed medicine label";

      return {
        id: setId || title,
        name: title,
        genericName: "",
        brandName: "",
        manufacturer: "",
        productType: "Drug label",
        route: "",
        ndc: "",
        rxcui: "",
        activeIngredient: "",
        purpose: "",
        use: "Open the DailyMed source for the full structured product label.",
        directions: "",
        storage: "",
        warnings: "",
        pharmacologicClass: "",
        medicineType: medicineClass.medicineType,
        className: medicineClass.className,
        classType: medicineClass.classType,
        classSource: medicineClass.classSource,
        imageUrl,
        labelUpdated: record.published_date ?? "",
        sourceName: "DailyMed",
        sourceUrl: sourceUrl(setId),
      };
    }),
  );

  return medicines.filter((medicine) => medicine.name);
}

function fromFallback(query: string) {
  const needle = query.toLowerCase();

  return fallbackMedicines.filter((medicine) =>
    [
      medicine.name,
      medicine.genericName,
      medicine.brandName,
      medicine.activeIngredient,
      medicine.purpose,
      medicine.medicineType,
      medicine.className,
    ]
      .join(" ")
      .toLowerCase()
      .includes(needle),
  );
}

export async function GET(request: NextRequest) {
  const showAll = request.nextUrl.searchParams.get("all") === "true";
  const query = safeQuery(request.nextUrl.searchParams.get("query") ?? "");

  if (!showAll && query.length < 2) {
    return NextResponse.json(
      { medicines: [], message: "Search with at least 2 characters." },
      { status: 400 },
    );
  }

  if (showAll) {
    const [rxNavResult, openFdaResult] = await Promise.allSettled([
      fromRxNavAll(),
      fromOpenFdaAll(),
    ]);
    const rxNav =
      rxNavResult.status === "fulfilled" ? rxNavResult.value : [];
    const openFda =
      openFdaResult.status === "fulfilled" ? openFdaResult.value : null;

    if (rxNav.length) {
      return NextResponse.json({
        medicines: uniqueMedicines(rxNav),
        message: `Showing ${rxNav.length} drug names from the live RxNav API.`,
        meta: {
          lastUpdated: "RxNav live",
          disclaimer:
            "RxNorm drug names are for inventory reference and are not medical advice.",
        },
      });
    }

    if (openFda?.medicines.length) {
      return NextResponse.json({
        medicines: uniqueMedicines(openFda.medicines),
        message: "Showing the available live drug list from the lookup API.",
        meta: {
          lastUpdated: openFda.meta.last_updated ?? "",
          disclaimer:
            openFda.meta.disclaimer ??
            "Drug label data is for inventory reference and is not medical advice.",
        },
      });
    }

    return NextResponse.json({
      medicines: fallbackMedicines,
      message:
        "Live medicine APIs are unreachable, so all available starter label data is shown.",
      meta: {
        lastUpdated: "starter data",
        disclaimer:
          "Drug label data is for inventory reference and is not medical advice.",
      },
    });
  }

  const rxNavResult = await Promise.allSettled([fromRxNav(query)]);
  const rxNav =
    rxNavResult[0].status === "fulfilled" ? rxNavResult[0].value : [];

  if (rxNav.length) {
    return NextResponse.json({
      medicines: rxNav,
      message: "Showing live RxNorm data from RxNav.",
      meta: {
        lastUpdated: "RxNav live",
        disclaimer:
          "RxNorm drug names are for inventory reference and are not medical advice.",
      },
    });
  }

  const [openFdaResult, dailyMedResult] = await Promise.allSettled([
    fromOpenFda(query),
    fromDailyMed(query),
  ]);
  const openFda =
    openFdaResult.status === "fulfilled" ? openFdaResult.value : null;
  const dailyMed =
    dailyMedResult.status === "fulfilled" ? dailyMedResult.value : [];

  if (openFda?.medicines.length || dailyMed.length) {
    const medicines = openFda?.medicines.length ? openFda.medicines : dailyMed;

    return NextResponse.json({
      medicines,
      meta: {
        lastUpdated: openFda?.meta.last_updated ?? "",
        disclaimer:
          openFda?.meta.disclaimer ??
          "Drug label data is for inventory reference and is not medical advice.",
      },
    });
  }

  const medicines = fromFallback(query);

  return NextResponse.json({
    medicines,
    message:
      medicines.length > 0
        ? "Showing starter label data. You can use and save these records while live lookup is unreachable."
        : "No starter label matched that search. Try aspirin, ibuprofen, acetaminophen, or amoxicillin.",
    meta: {
      lastUpdated: "starter data",
      disclaimer:
        "Drug label data is for inventory reference and is not medical advice.",
    },
  });
}
