import { NextResponse } from "next/server";
import Stripe from "stripe";

export async function POST(request) {
  try {
    const {
      amount,
      currency = "usd",
      customerEmail,
      customerName,
      savedCustomerId,
      savedPaymentMethodId,
    } = await request.json();

    const stripeSecret = process.env.STRIPE_SECRET_KEY?.trim();

    if (!stripeSecret || stripeSecret.includes("apni_stripe")) {
      return NextResponse.json(
        {
          success: false,
          error: "STRIPE_SECRET_KEY is missing in .env.local",
        },
        { status: 400 }
      );
    }

    const stripe = new Stripe(stripeSecret);
    const amountInCents = Math.max(50, Math.round(Number(amount) * 100));

    // 1-Click Charge using Saved Stripe PaymentMethod from User Profile
    if (savedCustomerId && savedPaymentMethodId) {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: amountInCents,
        currency,
        customer: savedCustomerId,
        payment_method: savedPaymentMethodId,
        off_session: true,
        confirm: true,
        receipt_email: customerEmail,
        description: `Lumina Express Profile Order — ${customerName}`,
      });

      if (paymentIntent.status !== "succeeded") {
        return NextResponse.json(
          {
            success: false,
            error: `Saved card status: ${paymentIntent.status}`,
          },
          { status: 402 }
        );
      }

      return NextResponse.json({
        success: true,
        chargedDirectly: true,
        transactionId: paymentIntent.id,
      });
    }

    // Standard New Card PaymentIntent
    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInCents,
      currency,
      automatic_payment_methods: {
        enabled: true,
      },
      receipt_email: customerEmail,
      description: `Lumina Curated Order — ${customerName}`,
    });

    return NextResponse.json({
      success: true,
      clientSecret: paymentIntent.client_secret,
      transactionId: paymentIntent.id,
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        error: err?.raw?.message || err?.message || "Payment processing failed",
      },
      { status: 400 }
    );
  }
}
