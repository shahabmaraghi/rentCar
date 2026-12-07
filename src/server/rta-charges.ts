import { prisma } from "@/server/db";
import { money, postExternalCharges } from "@/server/finance";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const AMOUNT_KEYS = ["amount", "fare", "chargeAmount", "tollAmount", "fee", "amountAed", "totalAmount", "value"];

type ChargeSummary = { count: number; amount: number; priced: number };

function rtaConfig() {
  return {
    base: (process.env.RTA_API_BASE || "https://api.stg.rta.ae/tars").replace(/\/$/, ""),
    agencyDid: process.env.RTA_AGENCY_DID || "",
    clientId: process.env.RTA_CLIENT_ID || "",
    clientSecret: process.env.RTA_CLIENT_SECRET || "",
  };
}

function pulseConfig() {
  const host = (process.env.DUBAI_PULSE_API_BASE || "https://api.dubaipulse.gov.ae").replace(/\/$/, "");
  return {
    tokenUrl: `${host}/oauth/client_credential/accesstoken?grant_type=client_credentials`,
    tariffUrl: `${host}/open/rta/rta_salik_tariff-open-api`,
    clientId: process.env.DUBAI_PULSE_CLIENT_ID || "",
    clientSecret: process.env.DUBAI_PULSE_CLIENT_SECRET || "",
  };
}

let pulseToken: { value: string; expiresAt: number } | null = null;

async function readJson(response: Response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

async function tarsGet(path: string) {
  const config = rtaConfig();
  const response = await fetch(`${config.base}${path}`, {
    headers: {
      Accept: "application/json",
      "X-IBM-Client-Id": config.clientId,
      "X-IBM-Client-Secret": config.clientSecret,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  const body = await readJson(response);
  if (!response.ok) {
    throw new Error(`TARS ${response.status}`);
  }
  return body;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function amountOf(value: unknown) {
  const record = asRecord(value);
  if (!record) return null;
  for (const key of AMOUNT_KEYS) {
    const raw = record[key];
    if (typeof raw === "number" && Number.isFinite(raw)) return raw;
    if (typeof raw === "string" && raw.trim() && Number.isFinite(Number(raw))) return Number(raw);
  }
  return null;
}

function recordArray(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) {
    return payload.map(asRecord).filter((row): row is Record<string, unknown> => Boolean(row));
  }
  const record = asRecord(payload);
  if (!record) return [];
  let best: Record<string, unknown>[] = [];
  for (const value of Object.values(record)) {
    if (!Array.isArray(value)) continue;
    const rows = value.map(asRecord).filter((row): row is Record<string, unknown> => Boolean(row));
    if (rows.length > best.length) best = rows;
  }
  return best;
}

function summarize(payload: unknown): ChargeSummary {
  const rows = recordArray(payload);
  if (rows.length > 0) {
    let amount = 0;
    let priced = 0;
    for (const row of rows) {
      const value = amountOf(row);
      if (value == null) continue;
      amount += value;
      priced += 1;
    }
    return { count: rows.length, amount: money(amount), priced };
  }
  const root = amountOf(payload);
  if (root == null) return { count: 0, amount: 0, priced: 0 };
  return { count: 1, amount: money(root), priced: 1 };
}

function chooseSalik(parts: ChargeSummary[]) {
  return parts.find((part) => part.count > 0) ?? { count: 0, amount: 0, priced: 0 };
}

async function salikTariff(when: Date) {
  const config = pulseConfig();
  if (!config.clientId || !config.clientSecret) return null;
  if (!pulseToken || pulseToken.expiresAt < Date.now()) {
    const body = new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
    });
    const response = await fetch(config.tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    const payload = asRecord(await readJson(response));
    const token = typeof payload?.access_token === "string" ? payload.access_token : "";
    if (!response.ok || !token) return null;
    const expiresIn = typeof payload?.expires_in === "number" ? payload.expires_in : 1800;
    pulseToken = { value: token, expiresAt: Date.now() + Math.max(60, expiresIn - 60) * 1000 };
  }

  const filter = `YEAR=${when.getFullYear()} AND MONTH=${MONTHS[when.getMonth()]}`;
  const url = new URL(config.tariffUrl);
  url.searchParams.set("filter", filter);
  url.searchParams.set("limit", "5");
  url.searchParams.set("column", "YEAR,MONTH,FARE");
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${pulseToken.value}`, Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  const payload = await readJson(response);
  if (!response.ok) return null;
  const rows = recordArray(payload);
  for (const row of rows) {
    const fare = row.FARE ?? row.fare;
    if (typeof fare === "number" && Number.isFinite(fare)) return fare;
    if (typeof fare === "string" && Number.isFinite(Number(fare))) return Number(fare);
  }
  return amountOf(payload);
}

export async function syncRentalCharges(invoiceId: string) {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { booking: { include: { vehicle: true } } },
  });
  if (!invoice || invoice.status === "void") return { message: "This invoice cannot be updated." };

  const config = rtaConfig();
  const contractDid = invoice.booking.tarsContractDid;
  const vehicleDid = invoice.booking.vehicle.tarsVehicleDid;
  if (!config.clientId || !config.clientSecret || !config.agencyDid || !contractDid || !vehicleDid) {
    return {
      message:
        "Salik and RTA fines stay at zero until the TARS agency, contract, and vehicle ids are set.",
    };
  }

  const agency = encodeURIComponent(config.agencyDid);
  const contract = encodeURIComponent(contractDid);
  const vehicle = encodeURIComponent(vehicleDid);
  const paths = [
    `/agencies/${agency}/rentals/${contract}/vehicles/${vehicle}/salik`,
    `/agencies/${agency}/rentals/${contract}/salik`,
    `/agencies/${agency}/vehicles/${vehicle}/one-month-salik`,
  ];

  let salik = { count: 0, amount: 0, priced: 0 };
  let fines = { count: 0, amount: 0, priced: 0 };
  try {
    const [first, second, third, finePayload] = await Promise.all([
      tarsGet(paths[0]),
      tarsGet(paths[1]),
      tarsGet(paths[2]),
      tarsGet(`/agencies/${agency}/vehicles/${vehicle}/one-month-fines`),
    ]);
    salik = chooseSalik([summarize(first), summarize(second), summarize(third)]);
    fines = summarize(finePayload);
  } catch {
    return { message: "TARS did not return the rental charges. The invoice amounts were left unchanged." };
  }

  let tariff: number | null = null;
  if (salik.count > 0 && salik.priced === 0) {
    tariff = await salikTariff(invoice.booking.startTime).catch(() => null);
    if (tariff != null) salik = { ...salik, amount: money(salik.count * tariff), priced: salik.count };
  }

  const salikDescription =
    salik.count > 0
      ? `Salik tolls (${salik.count} from TARS${tariff != null ? `, tariff ${tariff} AED` : ""})`
      : "Salik tolls";
  const rtaDescription = fines.count > 0 ? `RTA fines (${fines.count} from TARS)` : "RTA charges";

  await postExternalCharges(invoice.id, {
    salikAed: salik.amount,
    rtaAed: fines.amount,
    salikQuantity: Math.max(1, salik.count),
    rtaQuantity: Math.max(1, fines.count),
    salikDescription,
    rtaDescription,
  });

  return {
    message: `Posted ${salik.amount} AED in Salik tolls and ${fines.amount} AED in RTA fines from TARS.`,
  };
}

export async function saveTarsIds(invoiceId: string, contractDid: string, vehicleDid: string) {
  const invoice = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: { booking: true },
  });
  if (!invoice) return;
  await prisma.booking.update({
    where: { id: invoice.bookingId },
    data: { tarsContractDid: contractDid.trim() || null },
  });
  await prisma.vehicle.update({
    where: { id: invoice.booking.vehicleId },
    data: { tarsVehicleDid: vehicleDid.trim() || null },
  });
}
