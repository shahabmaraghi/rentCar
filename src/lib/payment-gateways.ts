export const GATEWAY_IDS = ["stripe", "paypal", "telr", "paytabs", "ngenius"] as const;

export type GatewayId = (typeof GATEWAY_IDS)[number];

export type GatewayInfo = {
  id: GatewayId;
  name: string;
  region: "uae" | "international";
  description: string;
  currency: "AED" | "USD";
};

export const GATEWAYS: GatewayInfo[] = [
  {
    id: "telr",
    name: "Telr",
    region: "uae",
    description: "Visa, Mastercard and local cards",
    currency: "AED",
  },
  {
    id: "paytabs",
    name: "PayTabs",
    region: "uae",
    description: "Visa, Mastercard and local cards",
    currency: "AED",
  },
  {
    id: "ngenius",
    name: "Network International (N-Genius)",
    region: "uae",
    description: "Visa, Mastercard and local cards",
    currency: "AED",
  },
  {
    id: "stripe",
    name: "Stripe",
    region: "international",
    description: "International cards and wallets",
    currency: "AED",
  },
  {
    id: "paypal",
    name: "PayPal",
    region: "international",
    description: "PayPal balance or card, charged in US dollars",
    currency: "USD",
  },
];

/** The dirham is pegged to the US dollar at this rate. PayPal does not accept AED. */
export const AED_PER_USD = 3.6725;

export const TEST_PROVIDER_SUFFIX = "_test";

export function isGatewayId(value: string): value is GatewayId {
  return (GATEWAY_IDS as readonly string[]).includes(value);
}

export function gatewayName(id: string) {
  return GATEWAYS.find((gateway) => gateway.id === id)?.name ?? id;
}

/** Gateway name for online payments, or null for payments recorded by the rental desk. */
export function onlineProviderLabel(provider: string) {
  const simulated = provider.endsWith(TEST_PROVIDER_SUFFIX);
  const id = simulated ? provider.slice(0, -TEST_PROVIDER_SUFFIX.length) : provider;
  if (!isGatewayId(id)) return null;
  return simulated ? `${gatewayName(id)} (test)` : gatewayName(id);
}
