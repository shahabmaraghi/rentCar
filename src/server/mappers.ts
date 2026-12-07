import type { Payment, Subscription, SubscriptionTier, User } from "@prisma/client";

export function toUser(user: User) {
  return {
    id: user.id,
    userName: user.userName,
    normalizedUserName: user.normalizedUserName,
    email: user.email,
    normalizedEmail: user.normalizedEmail,
    emailConfirmed: user.emailConfirmed,
    passwordHash: null,
    securityStamp: user.securityStamp,
    concurrencyStamp: user.concurrencyStamp,
    phoneNumber: user.phoneNumber,
    phoneNumberConfirmed: user.phoneNumberConfirmed,
    twoFactorEnabled: user.twoFactorEnabled,
    lockoutEnd: user.lockoutEnd,
    lockoutEnabled: user.lockoutEnabled,
    accessFailedCount: user.accessFailedCount,
    businessCoordinatesString: user.businessCoordinatesString,
    businessName: user.businessName,
    firstName: user.firstName,
    lastName: user.lastName,
  };
}

export function toPayment(payment: Payment) {
  return {
    id: payment.id,
    mediumTypeId: payment.mediumTypeId,
    providerName: payment.providerName,
    amount: payment.amount,
    receiptImageLink: payment.receiptImageLink,
    transactionId: payment.transactionId,
  };
}

export function toTier(tier: SubscriptionTier) {
  return {
    id: tier.id,
    tierName: tier.tierName,
    tierDescription: tier.tierDescription,
    price: tier.price,
  };
}

export function toSubscription(
  subscription: Subscription & {
    paymentDetails?: Payment | null;
    subscriptionTier?: SubscriptionTier | null;
  },
  include: { payment?: boolean; tier?: boolean } = {}
) {
  return {
    id: subscription.id,
    startTime: subscription.startTime,
    endTime: subscription.endTime,
    userId: subscription.userId,
    paymentId: subscription.paymentId,
    subscriptionTierId: subscription.subscriptionTierId,
    isVerified: subscription.isVerified,
    ...(include.payment
      ? {
          paymentDetails: subscription.paymentDetails
            ? toPayment(subscription.paymentDetails)
            : null,
        }
      : {}),
    ...(include.tier
      ? {
          subscriptionTier: subscription.subscriptionTier
            ? toTier(subscription.subscriptionTier)
            : null,
        }
      : {}),
  };
}
