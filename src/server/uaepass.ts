import { randomBytes, randomUUID } from "crypto";
import { mkdir, readFile, writeFile } from "fs/promises";
import path from "path";
import { prisma } from "@/server/db";
import { ApiError } from "@/server/http";
import { signToken } from "@/server/jwt";
import { safeCallbackUrl } from "@/lib/roles";
import type { Roles } from "@/types/user.type";

export const UAE_PASS_INELIGIBLE =
  "You are not eligible to access this service. Your account is either not upgraded or you have a visitor account. Please contact UAE PASS to access the services.";

export const UAE_PASS_LOGIN_CANCELLED = "User cancelled the login.";

export const UAE_PASS_STAGING_NOTICE =
  "UAE PASS is on the staging environment. A live UAE PASS phone number will not work here. Use a staging UAE PASS account, enter the mobile as 9715XXXXXXXX, complete the reCaptcha, then approve the request in the UAE PASS staging app.";

export function isUaePassStaging() {
  return (process.env.UAEPASS_ENV || "staging") !== "production";
}

const SCOPE = "urn:uae:digitalid:profile:general";
const ACR = "urn:safelayer:tws:policies:authentication:level:low";
const SIGN_SCOPE = "urn:safelayer:eidas:sign:process:document";

export type UaePassProfile = {
  sub?: string;
  uuid?: string;
  firstnameEN?: string;
  lastnameEN?: string;
  fullnameEN?: string;
  email?: string;
  mobile?: string;
  userType?: string;
};

function requestBase(request?: Request) {
  if (!request) return "";

  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || request.headers.get("host")?.trim() || "";
  if (!host) return "";

  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const proto =
    forwardedProto ||
    (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");
  return `${proto}://${host}`.replace(/\/$/, "");
}

export function appBase(request?: Request) {
  const fromRequest = requestBase(request);
  if (fromRequest) return fromRequest;

  const configured = (process.env.NEXTAUTH_URL || "").replace(/\/$/, "");
  if (configured) return configured;

  const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.replace(/^https?:\/\//, "");
  if (productionHost) return `https://${productionHost}`.replace(/\/$/, "");

  return "http://localhost:3002";
}

function redirectUriFor(request?: Request) {
  const base = appBase(request);
  const configured = process.env.UAEPASS_REDIRECT_URI?.trim();
  if (configured) {
    try {
      if (new URL(configured).host === new URL(base).host) return configured;
    } catch {
      // Fall through to the current site callback.
    }
  }
  return `${base}/api/uaepass/callback`;
}

export function uaePassConfig(request?: Request) {
  const staging = (process.env.UAEPASS_ENV || "staging") !== "production";
  const host = staging ? "https://stg-id.uaepass.ae" : "https://id.uaepass.ae";
  const clientId = process.env.UAEPASS_CLIENT_ID || (staging ? "sandbox_stage" : "");
  const clientSecret = process.env.UAEPASS_CLIENT_SECRET || (staging ? "sandbox_stage" : "");

  if (!clientId || !clientSecret) {
    throw new ApiError("UAE PASS credentials are not configured.", 500);
  }

  return {
    clientId,
    clientSecret,
    redirectUri: redirectUriFor(request),
    authorize: `${host}/idshub/authorize`,
    token: `${host}/idshub/token`,
    userinfo: `${host}/idshub/userinfo`,
    logout: `${host}/idshub/logout`,
    signToken: `${host}/trustedx-authserver/oauth/main-as/token`,
    signerProcesses: `${host}/trustedx-resources/esignsp/v2/signer_processes`,
  };
}

function basicAuth(request?: Request) {
  const { clientId, clientSecret } = uaePassConfig(request);
  return Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
}

export function authorizationUrl(state: string, request?: Request) {
  const config = uaePassConfig(request);
  const url = new URL(config.authorize);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("scope", SCOPE);
  url.searchParams.set("state", state);
  url.searchParams.set("redirect_uri", config.redirectUri);
  url.searchParams.set("acr_values", ACR);
  url.searchParams.set("ui_locales", "en");
  return url.toString();
}

export function logoutUrl(request?: Request) {
  const url = new URL(uaePassConfig(request).logout);
  url.searchParams.set("redirect_uri", appBase(request));
  return url.toString();
}

export function createLoginState() {
  return randomBytes(16).toString("hex");
}

async function readJson(response: Response) {
  const text = await response.text();
  if (!text) return {};
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return { error_description: text.slice(0, 300) };
  }
}

export async function exchangeAuthorizationCode(code: string, request?: Request) {
  const config = uaePassConfig(request);
  const form = new URLSearchParams({
    grant_type: "authorization_code",
    redirect_uri: config.redirectUri,
    code,
  });

  const response = await fetch(config.token, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth(request)}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form,
    cache: "no-store",
  });
  const body = await readJson(response);
  const accessToken = typeof body.access_token === "string" ? body.access_token : "";
  if (!response.ok || !accessToken) {
    const reason = String(body.error_description || body.error || "UAE PASS did not return an access token.");
    throw new ApiError(reason, 400);
  }
  return accessToken;
}

export async function fetchUserInfo(accessToken: string, request?: Request): Promise<UaePassProfile> {
  const response = await fetch(uaePassConfig(request).userinfo, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  const body = await readJson(response);
  if (!response.ok) {
    throw new ApiError(String(body.error_description || "UAE PASS did not return a profile."), 400);
  }
  return body as UaePassProfile;
}

function isKnownRole(name: string): name is Roles {
  return name === "User" || name === "Admin";
}

async function rolesFor(userId: string): Promise<Roles[]> {
  const links = await prisma.userRole.findMany({
    where: { userId },
    include: { role: true },
  });
  return links.map((link) => link.role.name).filter(isKnownRole);
}

export async function upsertUaePassUser(profile: UaePassProfile) {
  const uuid = profile.uuid?.trim();
  const email = profile.email?.trim();
  if (!uuid) throw new ApiError("UAE PASS did not return a user id.", 400);
  if (!email) throw new ApiError("UAE PASS did not return an email address.", 400);

  const normalizedEmail = email.toUpperCase();
  const byUuid = await prisma.user.findUnique({ where: { uaePassUuid: uuid } });
  const byEmail = await prisma.user.findUnique({ where: { normalizedEmail } });
  const existing = byUuid ?? byEmail;

  const firstName = profile.firstnameEN?.trim() || existing?.firstName || "UAE PASS";
  const lastName = profile.lastnameEN?.trim() || existing?.lastName || "User";
  const phoneNumber = profile.mobile?.trim() || existing?.phoneNumber || "";

  if (!existing) {
    const userRole = await prisma.role.findUnique({ where: { name: "User" } });
    if (!userRole) throw new ApiError("Default role is missing. Run the database seed.", 500);

    return prisma.user.create({
      data: {
        id: randomUUID(),
        email,
        normalizedEmail,
        userName: email,
        normalizedUserName: normalizedEmail,
        firstName,
        lastName,
        phoneNumber,
        uaePassUuid: uuid,
        uaePassUserType: profile.userType || null,
        emailConfirmed: true,
        securityStamp: randomUUID(),
        concurrencyStamp: randomUUID(),
        roles: { create: { roleId: userRole.id } },
      },
    });
  }

  if (byEmail && byUuid && byEmail.id !== byUuid.id) {
    throw new ApiError("This UAE PASS account is already linked to another user.", 409);
  }

  return prisma.user.update({
    where: { id: existing.id },
    data: {
      firstName,
      lastName,
      phoneNumber,
      uaePassUuid: uuid,
      uaePassUserType: profile.userType || existing.uaePassUserType,
    },
  });
}

export async function issueUaePassTicket(userId: string, nextUrl: string) {
  const id = randomBytes(24).toString("hex");
  await prisma.uaePassTicket.create({
    data: {
      id,
      userId,
      nextUrl: safeCallbackUrl(nextUrl),
      expiresAt: new Date(Date.now() + 2 * 60 * 1000),
    },
  });
  return id;
}

const recentTickets = new Map<string, { value: Awaited<ReturnType<typeof loadTicketUser>>; expires: number }>();

async function loadTicketUser(userId: string, nextUrl: string) {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user?.email) return null;
  const roles = await rolesFor(user.id);
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    phoneNumber: user.phoneNumber,
    businessName: user.businessName,
    roles,
    token: signToken({ id: user.id, email: user.email, roles }),
    uaePass: true as const,
    nextUrl,
  };
}

export async function consumeUaePassTicket(ticket: string) {
  const cached = recentTickets.get(ticket);
  if (cached && cached.expires > Date.now()) return cached.value;

  if (process.env.VERCEL) {
    const { expireRemoteDatabaseCache } = await import("@/server/database-store");
    expireRemoteDatabaseCache();
  }

  const row = await prisma.uaePassTicket.findUnique({ where: { id: ticket } });
  if (!row || row.expiresAt.getTime() < Date.now()) return null;
  await prisma.uaePassTicket.delete({ where: { id: ticket } }).catch(() => undefined);

  const value = await loadTicketUser(row.userId, row.nextUrl);
  if (!value) return null;
  recentTickets.set(ticket, { value, expires: Date.now() + 15_000 });
  return value;
}

export async function signingAccessToken(request?: Request) {
  const config = uaePassConfig(request);
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    scope: SIGN_SCOPE,
  });
  const response = await fetch(config.signToken, {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth(request)}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body,
    cache: "no-store",
  });
  const payload = await readJson(response);
  const token = typeof payload.access_token === "string" ? payload.access_token : "";
  if (!response.ok || !token) {
    throw new ApiError(
      String(payload.error_description || payload.error || "UAE PASS did not issue a signing token."),
      502
    );
  }
  return token;
}

function contractDir() {
  return path.join(process.cwd(), "storage", "contracts");
}

export function contractFile(bookingId: string, kind: "unsigned" | "signed") {
  if (!/^[0-9a-f-]{36}$/i.test(bookingId)) {
    throw new ApiError("Invalid booking.", 400);
  }
  return path.join(contractDir(), `${bookingId}-${kind}.pdf`);
}

export async function saveContractFile(bookingId: string, kind: "unsigned" | "signed", bytes: Uint8Array) {
  await mkdir(contractDir(), { recursive: true });
  const file = contractFile(bookingId, kind);
  await writeFile(file, bytes);
  return file;
}

export async function readContractFile(bookingId: string, kind: "unsigned" | "signed") {
  return readFile(contractFile(bookingId, kind));
}

export async function getRentalForActor(bookingId: string, actorId: string) {
  const actor = await prisma.user.findUnique({
    where: { id: actorId },
    include: { roles: { include: { role: true } } },
  });
  if (!actor) throw new ApiError("Forbidden", 403);

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      vehicle: true,
      renter: true,
      contract: true,
      invoice: { include: { lines: true, deposit: true } },
    },
  });
  if (!booking) throw new ApiError("Booking not found", 404);

  const admin = actor.roles.some((link) => link.role.name === "Admin");
  if (!admin && booking.renterId !== actorId) throw new ApiError("Forbidden", 403);
  return { booking, actor, admin };
}

type SignerProcessResponse = {
  id?: string;
  tasks?: { pending?: { url?: string }[] };
  documents?: { url?: string }[];
};

export function signerProcessBody(callbackUrl: string) {
  return {
    process_type: "urn:safelayer:eidas:processes:document:sign:esigp",
    labels: [["digitalid", "server", "qualified"]],
    signer: {
      signature_policy_id: "urn:safelayer:eidas:policies:sign:document:pdf",
      parameters: {
        type: "pades-baseline",
        signature_field: {
          name: "Sign1",
          location: {
            page: { number: "last" },
            rectangle: { x: 100, y: 110, height: 150, width: 400 },
          },
          appearance: {
            signature_details: {
              details: [
                { type: "subject", title: "Signer Name: " },
                { type: "date", title: "Signature Date: " },
              ],
            },
          },
        },
      },
    },
    ui_locales: ["en_US"],
    finish_callback_url: callbackUrl,
    views: { document_agreement: { skip_server_id: "false" } },
    timestamp: { provider_id: "urn:uae:tws:generation:policy:digitalid" },
  };
}

export async function createSignerProcess(pdf: Uint8Array, callbackUrl: string, request?: Request) {
  const token = await signingAccessToken(request);
  const form = new FormData();
  form.append("process", JSON.stringify(signerProcessBody(callbackUrl)));
  form.append("document", new Blob([Buffer.from(pdf)], { type: "application/pdf" }), "rental-contract.pdf");

  const response = await fetch(uaePassConfig(request).signerProcesses, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Cache-Control": "no-cache",
    },
    body: form,
    cache: "no-store",
  });
  const payload = (await readJson(response)) as SignerProcessResponse & {
    error?: string;
    error_description?: string;
  };
  const pendingUrl = payload.tasks?.pending?.[0]?.url;
  if (!response.ok || !payload.id || !pendingUrl) {
    throw new ApiError(
      payload.error_description || payload.error || "UAE PASS could not start the signature.",
      502
    );
  }
  return {
    id: payload.id,
    pendingUrl,
    documentUrl: payload.documents?.[0]?.url || "",
    token,
  };
}

export async function downloadSignedPdf(documentUrl: string, token: string) {
  const response = await fetch(`${documentUrl.replace(/\/$/, "")}/content`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!response.ok) {
    throw new ApiError("UAE PASS did not return the signed contract.", 502);
  }
  return new Uint8Array(await response.arrayBuffer());
}

export async function deleteSignerProcess(processId: string, token: string) {
  await fetch(`${uaePassConfig().signerProcesses}/${processId}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  }).catch(() => undefined);
}
