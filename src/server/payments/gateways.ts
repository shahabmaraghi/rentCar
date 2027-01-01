import type { GatewayId } from "@/lib/payment-gateways";

/**
 * Environment variables. A gateway is offered once all of its keys are set.
 *
 * Stripe:   STRIPE_SECRET_KEY
 * PayPal:   PAYPAL_CLIENT_ID, PAYPAL_CLIENT_SECRET, PAYPAL_MODE=live
 * Telr:     TELR_STORE_ID, TELR_AUTH_KEY, TELR_MODE=live
 * PayTabs:  PAYTABS_PROFILE_ID, PAYTABS_SERVER_KEY, PAYTABS_BASE_URL (optional)
 * N-Genius: NGENIUS_API_KEY, NGENIUS_OUTLET_ID, NGENIUS_MODE=live
 *
 * PayPal, Telr and N-Genius use their sandbox unless the mode is "live". Stripe
 * and PayTabs decide this from the key itself.
 */

export type CreatePaymentInput = {
  attemptId: string;
  amount: number;
  currency: string;
  description: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  returnUrl: string;
  cancelUrl: string;
  webhookUrl: string;
};

export type PaymentVerification = {
  state: "paid" | "pending" | "failed" | "cancelled";
  amount?: number;
  currency?: string;
  transactionId?: string;
  reason?: string;
};

type GatewayAdapter = {
  isConfigured: () => boolean;
  isSandbox: () => boolean;
  create: (input: CreatePaymentInput) => Promise<{ ref: string; url: string }>;
  verify: (
    ref: string,
    context: { attemptId: string; customerCancelled: boolean }
  ) => Promise<PaymentVerification>;
};

export class GatewayError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly body: string
  ) {
    super(message);
  }
}

function env(name: string) {
  return (process.env[name] ?? "").trim();
}

function isLive(name: string) {
  return env(name).toLowerCase() === "live";
}

function minorUnits(amount: number) {
  return Math.round(amount * 100);
}

async function requestJson<T>(gateway: string, url: string, init: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  const body = await response.text();
  if (!response.ok) {
    throw new GatewayError(`${gateway} returned HTTP ${response.status}`, response.status, body.slice(0, 1000));
  }
  try {
    return JSON.parse(body) as T;
  } catch {
    throw new GatewayError(`${gateway} returned an unreadable response`, response.status, body.slice(0, 1000));
  }
}

function created(gateway: string, ref: string | undefined, url: string | undefined, body: unknown) {
  if (!ref || !url?.startsWith("https://")) {
    throw new GatewayError(`${gateway} did not return a payment page`, 502, JSON.stringify(body).slice(0, 1000));
  }
  return { ref, url };
}

// Stripe Checkout

type StripeSession = {
  id?: string;
  url?: string;
  status?: string;
  payment_status?: string;
  amount_total?: number;
  currency?: string;
  payment_intent?: string;
};

const stripe: GatewayAdapter = {
  isConfigured: () => Boolean(env("STRIPE_SECRET_KEY")),
  isSandbox: () => env("STRIPE_SECRET_KEY").includes("_test_"),
  async create(input) {
    const form = new URLSearchParams({
      mode: "payment",
      success_url: input.returnUrl,
      cancel_url: input.cancelUrl,
      client_reference_id: input.attemptId,
      "line_items[0][quantity]": "1",
      "line_items[0][price_data][currency]": input.currency.toLowerCase(),
      "line_items[0][price_data][unit_amount]": String(minorUnits(input.amount)),
      "line_items[0][price_data][product_data][name]": input.description,
      "metadata[attemptId]": input.attemptId,
      "payment_intent_data[metadata][attemptId]": input.attemptId,
    });
    if (input.customerEmail) form.set("customer_email", input.customerEmail);

    const session = await requestJson<StripeSession>(
      "Stripe",
      "https://api.stripe.com/v1/checkout/sessions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env("STRIPE_SECRET_KEY")}`,
          "Content-Type": "application/x-www-form-urlencoded",
          "Idempotency-Key": input.attemptId,
        },
        body: form.toString(),
      }
    );
    return created("Stripe", session.id, session.url, session);
  },
  async verify(ref) {
    const session = await requestJson<StripeSession>(
      "Stripe",
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(ref)}`,
      { headers: { Authorization: `Bearer ${env("STRIPE_SECRET_KEY")}` } }
    );
    if (session.payment_status === "paid") {
      return {
        state: "paid",
        amount: (session.amount_total ?? 0) / 100,
        currency: session.currency,
        transactionId: session.payment_intent ?? ref,
      };
    }
    if (session.status === "expired") {
      return { state: "failed", reason: "The payment page expired." };
    }
    return { state: "pending" };
  },
};

// PayPal Orders v2

type PayPalOrder = {
  id?: string;
  status?: string;
  links?: { rel: string; href: string }[];
  purchase_units?: {
    payments?: {
      captures?: {
        id: string;
        status: string;
        amount: { currency_code: string; value: string };
      }[];
    };
  }[];
};

function paypalBase() {
  return isLive("PAYPAL_MODE") ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";
}

async function paypalToken() {
  const credentials = Buffer.from(`${env("PAYPAL_CLIENT_ID")}:${env("PAYPAL_CLIENT_SECRET")}`).toString("base64");
  const token = await requestJson<{ access_token: string }>("PayPal", `${paypalBase()}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  return token.access_token;
}

const paypal: GatewayAdapter = {
  isConfigured: () => Boolean(env("PAYPAL_CLIENT_ID") && env("PAYPAL_CLIENT_SECRET")),
  isSandbox: () => !isLive("PAYPAL_MODE"),
  async create(input) {
    const order = await requestJson<PayPalOrder>("PayPal", `${paypalBase()}/v2/checkout/orders`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${await paypalToken()}`,
        "Content-Type": "application/json",
        "PayPal-Request-Id": input.attemptId,
      },
      body: JSON.stringify({
        intent: "CAPTURE",
        purchase_units: [
          {
            reference_id: input.attemptId,
            custom_id: input.attemptId,
            description: input.description.slice(0, 127),
            amount: { currency_code: input.currency, value: input.amount.toFixed(2) },
          },
        ],
        payment_source: {
          paypal: {
            experience_context: {
              user_action: "PAY_NOW",
              shipping_preference: "NO_SHIPPING",
              return_url: input.returnUrl,
              cancel_url: input.cancelUrl,
            },
          },
        },
      }),
    });
    const link = order.links?.find((item) => item.rel === "payer-action" || item.rel === "approve");
    return created("PayPal", order.id, link?.href, order);
  },
  async verify(ref, { attemptId, customerCancelled }) {
    const url = `${paypalBase()}/v2/checkout/orders/${encodeURIComponent(ref)}`;
    const headers = {
      Authorization: `Bearer ${await paypalToken()}`,
      "Content-Type": "application/json",
    };
    let order = await requestJson<PayPalOrder>("PayPal", url, { headers });

    // Approval only reserves the order. The money moves when it is captured.
    if (order.status === "APPROVED" && !customerCancelled) {
      try {
        order = await requestJson<PayPalOrder>("PayPal", `${url}/capture`, {
          method: "POST",
          headers: {
            ...headers,
            Prefer: "return=representation",
            "PayPal-Request-Id": `${attemptId}-capture`,
          },
        });
      } catch (error) {
        if (error instanceof GatewayError && error.body.includes("INSTRUMENT_DECLINED")) {
          return { state: "failed", reason: "PayPal declined the payment method." };
        }
        throw error;
      }
    }

    const capture = order.purchase_units?.[0]?.payments?.captures?.[0];
    if (capture?.status === "COMPLETED") {
      return {
        state: "paid",
        amount: Number(capture.amount.value),
        currency: capture.amount.currency_code,
        transactionId: capture.id,
      };
    }
    if (capture?.status === "DECLINED" || capture?.status === "FAILED") {
      return { state: "failed", reason: "PayPal declined the payment." };
    }
    if (order.status === "VOIDED") return { state: "failed", reason: "The PayPal order expired." };
    return { state: "pending" };
  },
};

// Telr hosted payment page

type TelrResponse = {
  order?: {
    ref?: string;
    url?: string;
    amount?: string;
    currency?: string;
    status?: { code: number; text: string };
    transaction?: { ref?: string; message?: string };
  };
  error?: { message?: string; note?: string };
};

async function telrRequest(payload: Record<string, unknown>) {
  const result = await requestJson<TelrResponse>("Telr", "https://secure.telr.com/gateway/order.json", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      store: Number(env("TELR_STORE_ID")),
      authkey: env("TELR_AUTH_KEY"),
      ...payload,
    }),
  });
  if (result.error) {
    throw new GatewayError("Telr rejected the request", 400, JSON.stringify(result.error));
  }
  return result;
}

const telr: GatewayAdapter = {
  isConfigured: () => Boolean(env("TELR_STORE_ID") && env("TELR_AUTH_KEY")),
  isSandbox: () => !isLive("TELR_MODE"),
  async create(input) {
    const [forenames, ...rest] = input.customerName.split(" ");
    const result = await telrRequest({
      method: "create",
      framed: 0,
      order: {
        cartid: input.attemptId,
        test: isLive("TELR_MODE") ? "0" : "1",
        amount: input.amount.toFixed(2),
        currency: input.currency,
        description: input.description.slice(0, 63),
      },
      return: {
        authorised: input.returnUrl,
        declined: input.returnUrl,
        cancelled: input.cancelUrl,
      },
      customer: {
        email: input.customerEmail,
        name: { forenames, surname: rest.join(" ") || forenames },
        phone: input.customerPhone,
      },
    });
    return created("Telr", result.order?.ref, result.order?.url, result);
  },
  async verify(ref) {
    const { order } = await telrRequest({ method: "check", order: { ref } });
    switch (order?.status?.code) {
      case 3:
        return {
          state: "paid",
          amount: Number(order.amount),
          currency: order.currency,
          transactionId: order.transaction?.ref ?? ref,
        };
      case -1:
        return { state: "failed", reason: "The payment page expired." };
      case -2:
        return { state: "cancelled" };
      case -3:
        return { state: "failed", reason: order.transaction?.message || "The bank declined the payment." };
      default:
        return { state: "pending" };
    }
  },
};

// PayTabs hosted payment page

type PayTabsResponse = {
  tran_ref?: string;
  redirect_url?: string;
  cart_id?: string;
  cart_amount?: string;
  cart_currency?: string;
  payment_result?: { response_status?: string; response_message?: string };
};

function paytabsRequest(path: string, payload: Record<string, unknown>) {
  const base = (env("PAYTABS_BASE_URL") || "https://secure.paytabs.com").replace(/\/$/, "");
  return requestJson<PayTabsResponse>("PayTabs", `${base}${path}`, {
    method: "POST",
    headers: { authorization: env("PAYTABS_SERVER_KEY"), "Content-Type": "application/json" },
    body: JSON.stringify({ profile_id: Number(env("PAYTABS_PROFILE_ID")), ...payload }),
  });
}

const paytabs: GatewayAdapter = {
  isConfigured: () => Boolean(env("PAYTABS_PROFILE_ID") && env("PAYTABS_SERVER_KEY")),
  // PayTabs test profiles use the same address and key format as live ones.
  isSandbox: () => false,
  async create(input) {
    const result = await paytabsRequest("/payment/request", {
      tran_type: "sale",
      tran_class: "ecom",
      cart_id: input.attemptId,
      cart_currency: input.currency,
      cart_amount: input.amount,
      cart_description: input.description,
      hide_shipping: true,
      customer_details: {
        name: input.customerName,
        email: input.customerEmail,
        phone: input.customerPhone,
      },
      return: input.returnUrl,
      // PayTabs can only reach a public address.
      ...(input.webhookUrl.startsWith("https://") ? { callback: input.webhookUrl } : {}),
    });
    return created("PayTabs", result.tran_ref, result.redirect_url, result);
  },
  async verify(ref, { attemptId }) {
    const result = await paytabsRequest("/payment/query", { tran_ref: ref });
    switch (result.payment_result?.response_status) {
      case "A":
        if (result.cart_id !== attemptId) return { state: "pending" };
        return {
          state: "paid",
          amount: Number(result.cart_amount),
          currency: result.cart_currency,
          transactionId: result.tran_ref ?? ref,
        };
      case "C":
        return { state: "cancelled" };
      case "D":
      case "E":
      case "V":
      case "X":
        // PayTabs asks merchants not to show its decline messages to customers.
        return { state: "failed", reason: "The bank declined the payment." };
      default:
        return { state: "pending" };
    }
  },
};

// Network International N-Genius Online

type NGeniusOrder = {
  reference?: string;
  amount?: { currencyCode: string; value: number };
  _links?: { payment?: { href?: string } };
  _embedded?: {
    payment?: {
      reference?: string;
      state?: string;
      authResponse?: { resultMessage?: string };
    }[];
  };
};

const NGENIUS_TYPE = "application/vnd.ni-payment.v2+json";

function ngeniusBase() {
  return isLive("NGENIUS_MODE")
    ? "https://api-gateway.ngenius-payments.com"
    : "https://api-gateway.sandbox.ngenius-payments.com";
}

async function ngeniusRequest(path: string, body?: Record<string, unknown>) {
  const token = await requestJson<{ access_token: string }>(
    "N-Genius",
    `${ngeniusBase()}/identity/auth/access-token`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${env("NGENIUS_API_KEY")}`,
        "Content-Type": "application/vnd.ni-identity.v1+json",
      },
    }
  );
  return requestJson<NGeniusOrder>(
    "N-Genius",
    `${ngeniusBase()}/transactions/outlets/${encodeURIComponent(env("NGENIUS_OUTLET_ID"))}/orders${path}`,
    {
      method: body ? "POST" : "GET",
      headers: {
        Authorization: `Bearer ${token.access_token}`,
        Accept: NGENIUS_TYPE,
        ...(body ? { "Content-Type": NGENIUS_TYPE } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    }
  );
}

const ngenius: GatewayAdapter = {
  isConfigured: () => Boolean(env("NGENIUS_API_KEY") && env("NGENIUS_OUTLET_ID")),
  isSandbox: () => !isLive("NGENIUS_MODE"),
  async create(input) {
    const order = await ngeniusRequest("", {
      action: "PURCHASE",
      amount: { currencyCode: input.currency, value: minorUnits(input.amount) },
      emailAddress: input.customerEmail,
      merchantOrderReference: input.attemptId,
      merchantAttributes: {
        redirectUrl: input.returnUrl,
        cancelUrl: input.cancelUrl,
        skipConfirmationPage: true,
      },
    });
    return created("N-Genius", order.reference, order._links?.payment?.href, order);
  },
  async verify(ref) {
    const order = await ngeniusRequest(`/${encodeURIComponent(ref)}`);
    const payment = order._embedded?.payment?.[0];
    switch (payment?.state) {
      case "PURCHASED":
      case "CAPTURED":
        return {
          state: "paid",
          amount: (order.amount?.value ?? 0) / 100,
          currency: order.amount?.currencyCode,
          transactionId: payment.reference ?? ref,
        };
      case "FAILED":
      case "REVERSED":
        return {
          state: "failed",
          reason: payment.authResponse?.resultMessage || "The bank declined the payment.",
        };
      default:
        return { state: "pending" };
    }
  },
};

export const gatewayAdapters: Record<GatewayId, GatewayAdapter> = {
  stripe,
  paypal,
  telr,
  paytabs,
  ngenius,
};
