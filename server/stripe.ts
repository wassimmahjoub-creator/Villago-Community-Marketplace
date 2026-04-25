import Stripe from "stripe";
import { storage } from "./storage";

if (!process.env.STRIPE_SECRET_KEY) {
  console.warn("STRIPE_SECRET_KEY not set — Stripe features will be unavailable");
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2025-04-30.basil" as any,
});

const TIER_PRICES: Record<string, { amount: number; name: string }> = {
  pro: { amount: 4900, name: "VillaGo Pro" },
  premium: { amount: 9900, name: "VillaGo Premium" },
};

const PROMOTION_PRICES: Record<string, { amount: number; name: string; durationDays: number }> = {
  search_boost: { amount: 1900, name: "Search Boost (48h)", durationDays: 2 },
  community_spotlight: { amount: 2900, name: "Community Spotlight (1 week)", durationDays: 7 },
  newcomer_priority: { amount: 3900, name: "Newcomer Priority (1 week)", durationDays: 7 },
  review_accelerator: { amount: 900, name: "Review Accelerator", durationDays: 30 },
};

function getBaseUrl(): string {
  if (process.env.REPLIT_DEV_DOMAIN) {
    return `https://${process.env.REPLIT_DEV_DOMAIN}`;
  }
  if (process.env.REPLIT_DOMAINS) {
    const first = process.env.REPLIT_DOMAINS.split(",")[0]?.trim();
    if (first) return `https://${first}`;
  }
  return `http://localhost:${process.env.PORT || 5000}`;
}

async function getOrCreateStripeCustomer(userId: string, email: string): Promise<string> {
  const sub = await storage.getSubscription(userId);
  if (sub?.stripeCustomerId) return sub.stripeCustomerId;

  const customer = await stripe.customers.create({
    email,
    metadata: { userId },
  });

  if (sub) {
    await storage.updateSubscription(userId, { stripeCustomerId: customer.id });
  } else {
    await storage.createSubscription({
      userId,
      stripeCustomerId: customer.id,
      tier: "basic",
      status: "active",
    });
  }

  return customer.id;
}

export async function createCheckoutSession(userId: string, email: string, tier: string): Promise<string> {
  const priceInfo = TIER_PRICES[tier];
  if (!priceInfo) throw new Error(`Invalid tier: ${tier}`);

  const customerId = await getOrCreateStripeCustomer(userId, email);
  const baseUrl = getBaseUrl();

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "subscription",
    line_items: [
      {
        price_data: {
          currency: "gbp",
          product_data: { name: priceInfo.name },
          unit_amount: priceInfo.amount,
          recurring: { interval: "month" },
        },
        quantity: 1,
      },
    ],
    subscription_data: {
      metadata: { userId, tier },
    },
    success_url: `${baseUrl}/vendor/dashboard?session_id={CHECKOUT_SESSION_ID}&success=true`,
    cancel_url: `${baseUrl}/vendor/dashboard?canceled=true`,
    metadata: { userId, tier },
  });

  return session.url!;
}

export async function createPromotionCheckout(vendorId: string, email: string, type: string): Promise<string> {
  const promoInfo = PROMOTION_PRICES[type];
  if (!promoInfo) throw new Error(`Invalid promotion type: ${type}`);

  const customerId = await getOrCreateStripeCustomer(vendorId, email);
  const baseUrl = getBaseUrl();

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: "gbp",
          product_data: { name: promoInfo.name },
          unit_amount: promoInfo.amount,
        },
        quantity: 1,
      },
    ],
    success_url: `${baseUrl}/vendor/dashboard?promo_success=true`,
    cancel_url: `${baseUrl}/vendor/dashboard?canceled=true`,
    metadata: { vendorId, promotionType: type },
  });

  return session.url!;
}

export async function createEventTicketCheckout(
  userId: string,
  email: string,
  eventId: number,
  eventTitle: string,
  price: number,
  platformFeePercent: number
): Promise<string> {
  const customerId = await getOrCreateStripeCustomer(userId, email);
  const baseUrl = getBaseUrl();
  const feeAmount = Math.round(price * platformFeePercent);
  const unitAmount = Math.round(price * 100);

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: "gbp",
          product_data: {
            name: `Ticket: ${eventTitle}`,
            description: `Event ticket for ${eventTitle}`,
          },
          unit_amount: unitAmount,
        },
        quantity: 1,
      },
    ],
    success_url: `${baseUrl}/events/checkout-success?session_id={CHECKOUT_SESSION_ID}&event_id=${eventId}`,
    cancel_url: `${baseUrl}/events/${eventId}`,
    metadata: {
      userId,
      eventId: eventId.toString(),
      type: "event_ticket",
      platformFeePercent: platformFeePercent.toString(),
    },
  });

  return session.url!;
}

export async function getCheckoutSession(sessionId: string): Promise<Stripe.Checkout.Session> {
  return stripe.checkout.sessions.retrieve(sessionId);
}

export async function createCustomerPortalSession(userId: string, email: string): Promise<string> {
  const customerId = await getOrCreateStripeCustomer(userId, email);
  const baseUrl = getBaseUrl();

  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${baseUrl}/vendor/dashboard`,
  });

  return session.url;
}

export async function handleWebhookEvent(event: Stripe.Event): Promise<void> {
  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;

      if (session.mode === "subscription" && session.metadata?.userId) {
        const subId = typeof session.subscription === "string"
          ? session.subscription
          : (session.subscription as any)?.id;

        await storage.updateSubscription(session.metadata.userId, {
          stripeSubscriptionId: subId,
          tier: session.metadata.tier as "pro" | "premium",
          status: "active",
        });

        await storage.updateVendorProfile(session.metadata.userId, {
          subscriptionTier: session.metadata.tier as "pro" | "premium",
        });
      }

      if (session.mode === "payment" && session.metadata?.vendorId) {
        const promoType = session.metadata.promotionType;
        const promoInfo = PROMOTION_PRICES[promoType];
        if (promoInfo) {
          const now = new Date();
          const endDate = new Date(now.getTime() + promoInfo.durationDays * 24 * 60 * 60 * 1000);

          await storage.createPromotion({
            vendorId: session.metadata.vendorId,
            type: promoType as any,
            amount: promoInfo.amount,
            status: "active",
            startDate: now,
            endDate,
            stripePaymentId: session.payment_intent as string,
          });
        }
      }
      break;
    }

    case "customer.subscription.updated": {
      const sub = event.data.object as Stripe.Subscription;

      const status = sub.status === "active" ? "active"
        : sub.status === "past_due" ? "past_due"
        : sub.status === "trialing" ? "trialing"
        : "canceled";

      let updated = await storage.updateSubscriptionByStripeId(sub.id, {
        status,
        currentPeriodStart: new Date(sub.current_period_start * 1000),
        currentPeriodEnd: new Date(sub.current_period_end * 1000),
      });

      if (!updated && sub.metadata?.userId) {
        await storage.updateSubscription(sub.metadata.userId, {
          stripeSubscriptionId: sub.id,
          status,
          currentPeriodStart: new Date(sub.current_period_start * 1000),
          currentPeriodEnd: new Date(sub.current_period_end * 1000),
        });
      }
      break;
    }

    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      await storage.updateSubscriptionByStripeId(sub.id, {
        status: "canceled",
        tier: "basic",
      });

      const userSub = await storage.getSubscriptionByStripeId(sub.id);
      if (userSub) {
        await storage.updateVendorProfile(userSub.userId, {
          subscriptionTier: "basic",
        });
      }
      break;
    }

    case "invoice.paid": {
      const invoice = event.data.object as Stripe.Invoice;
      const customerId = typeof invoice.customer === "string" ? invoice.customer : (invoice.customer as any)?.id;
      const userSub = await storage.getSubscriptionByCustomerId(customerId);

      if (userSub) {
        await storage.createInvoice({
          userId: userSub.userId,
          stripeInvoiceId: invoice.id,
          amount: invoice.amount_paid,
          description: invoice.lines?.data?.[0]?.description || "Subscription payment",
          status: "paid",
          paidAt: new Date(),
        });
      }
      break;
    }

    case "invoice.payment_failed": {
      const invoice = event.data.object as Stripe.Invoice;
      const customerId = typeof invoice.customer === "string" ? invoice.customer : (invoice.customer as any)?.id;
      const userSub = await storage.getSubscriptionByCustomerId(customerId);

      if (userSub) {
        await storage.updateSubscription(userSub.userId, { status: "past_due" });
      }
      break;
    }
  }
}

export function constructWebhookEvent(payload: Buffer, signature: string): Stripe.Event {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.warn("STRIPE_WEBHOOK_SECRET not set — webhook verification skipped (development only)");
    if (process.env.NODE_ENV === "production") {
      throw new Error("Webhook secret is required in production");
    }
    return JSON.parse(payload.toString()) as Stripe.Event;
  }
  return stripe.webhooks.constructEvent(payload, signature, webhookSecret);
}

export { stripe, TIER_PRICES, PROMOTION_PRICES };
