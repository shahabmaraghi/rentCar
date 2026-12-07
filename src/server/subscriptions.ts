import { randomUUID } from "crypto";
import { prisma } from "@/server/db";
import { ApiError } from "@/server/http";
import { toSubscription, toTier } from "@/server/mappers";

export async function listSubscriptions() {
  const subscriptions = await prisma.subscription.findMany({
    include: { paymentDetails: true },
    orderBy: { startTime: "desc" },
  });

  return subscriptions.map((subscription) =>
    toSubscription(subscription, { payment: true })
  );
}

export async function getSubscriptionById(id: string) {
  const subscription = await prisma.subscription.findUnique({ where: { id } });

  return subscription ? toSubscription(subscription) : null;
}

export async function getSubscriptionsByUserId(userId: string) {
  const subscriptions = await prisma.subscription.findMany({
    where: { userId },
    include: { paymentDetails: true, subscriptionTier: true },
    orderBy: { startTime: "desc" },
  });

  return subscriptions.map((subscription) =>
    toSubscription(subscription, { payment: true, tier: true })
  );
}

export async function getLatestSubscription(userId: string) {
  const subscription = await prisma.subscription.findFirst({
    where: { userId },
    include: { paymentDetails: true },
    orderBy: { startTime: "desc" },
  });

  if (!subscription) {
    throw new ApiError(`No subscription found for user ${userId}.`, 404);
  }

  return toSubscription(subscription, { payment: true });
}

export async function createSubscription(input: {
  startTime?: string;
  endTime?: string;
  userId?: string;
  subscriptionTierId?: number;
  payment?: {
    mediumTypeId?: number;
    providerName?: string;
    receiptImageLink?: string;
    transactionId?: string;
  };
}) {
  if (!input.userId || !input.subscriptionTierId || !input.payment?.mediumTypeId) {
    throw new ApiError("Subscription payment details are incomplete.", 400);
  }

  const [user, tier, medium] = await Promise.all([
    prisma.user.findUnique({ where: { id: input.userId } }),
    prisma.subscriptionTier.findUnique({
      where: { id: Number(input.subscriptionTierId) },
    }),
    prisma.mediumType.findUnique({
      where: { id: Number(input.payment.mediumTypeId) },
    }),
  ]);

  if (!user) throw new ApiError("User not found", 400);
  if (!tier) throw new ApiError("Subscription tier not found.", 404);
  if (!medium) throw new ApiError("Medium type not found.", 400);

  const payment = await prisma.payment.create({
    data: {
      id: randomUUID(),
      mediumTypeId: medium.id,
      providerName: input.payment.providerName ?? "",
      amount: tier.price,
      receiptImageLink: input.payment.receiptImageLink ?? "",
      transactionId: input.payment.transactionId ?? "",
    },
  });

  const subscription = await prisma.subscription.create({
    data: {
      id: randomUUID(),
      startTime: input.startTime ? new Date(input.startTime) : null,
      endTime: input.endTime ? new Date(input.endTime) : null,
      userId: input.userId,
      subscriptionTierId: tier.id,
      paymentId: payment.id,
    },
  });

  return toSubscription(subscription);
}

export async function listTiers() {
  const tiers = await prisma.subscriptionTier.findMany({ orderBy: { price: "asc" } });
  return tiers.map(toTier);
}

export async function getTierById(id: number) {
  const tier = await prisma.subscriptionTier.findUnique({ where: { id } });
  return tier ? toTier(tier) : null;
}

export async function createTier(input: {
  tierName?: string;
  tierDescription?: string;
  price?: number;
}) {
  if (!input.tierName || !input.tierDescription || input.price === undefined) {
    throw new ApiError("Tier name, description, and price are required.", 400);
  }

  const tier = await prisma.subscriptionTier.create({
    data: {
      tierName: input.tierName,
      tierDescription: input.tierDescription,
      price: Number(input.price),
    },
  });

  return toTier(tier);
}

export async function listMediumTypes() {
  const types = await prisma.mediumType.findMany({ orderBy: { id: "asc" } });
  return types.map((type) => ({ id: type.id, name: type.name }));
}

export async function getMediumTypeById(id: number) {
  const type = await prisma.mediumType.findUnique({ where: { id } });
  return type ? { id: type.id, name: type.name } : null;
}

export async function createMediumType(name?: string) {
  if (!name?.trim()) throw new ApiError("Name is required.", 400);

  const type = await prisma.mediumType.create({ data: { name: name.trim() } });
  return { id: type.id, name: type.name };
}

export async function updateMediumType(id: number, name?: string) {
  const existing = await prisma.mediumType.findUnique({ where: { id } });

  if (!existing) throw new ApiError("Medium type not found", 404);
  if (!name?.trim()) throw new ApiError("Name is required.", 400);

  await prisma.mediumType.update({
    where: { id },
    data: { name: name.trim() },
  });
}

export async function deleteMediumType(id: number) {
  const existing = await prisma.mediumType.findUnique({ where: { id } });

  if (!existing) throw new ApiError(`Medium Type with ID: ${id} not found`, 404);

  const inUse = await prisma.payment.count({ where: { mediumTypeId: id } });

  if (inUse > 0) {
    throw new ApiError("Medium type is used by existing payments.", 400);
  }

  await prisma.mediumType.delete({ where: { id } });
}
