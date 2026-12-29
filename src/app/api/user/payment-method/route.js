import { NextResponse } from "next/server";
import Stripe from "stripe";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";

export async function POST(request) {
  try {
    const body = await request.json();
    const { action, email, name, setupIntentId, paymentMethodId } = body;
    const stripeSecret = process.env.STRIPE_SECRET_KEY?.trim();

    if (!stripeSecret || stripeSecret.includes("apni_stripe")) {
      return NextResponse.json(
        { success: false, error: "STRIPE_SECRET_KEY missing in .env.local" },
        { status: 400 }
      );
    }

    const stripe = new Stripe(stripeSecret);
    await connectDB();

    const user = await User.findOne({ email: email?.trim().toLowerCase() });
    if (!user) {
      return NextResponse.json(
        { success: false, error: "User not found" },
        { status: 404 }
      );
    }

    // 1. Finalize / Save Verified Card (matches finalize, save-card, confirm, or when setupIntentId/paymentMethodId is passed)
    if (
      setupIntentId ||
      paymentMethodId ||
      action === "finalize" ||
      action === "save-card" ||
      action === "confirm"
    ) {
      let pm = null;

      if (setupIntentId) {
        const intent = await stripe.setupIntents.retrieve(setupIntentId, {
          expand: ["payment_method"],
        });
        pm = intent.payment_method;
      } else if (paymentMethodId) {
        pm = await stripe.paymentMethods.retrieve(paymentMethodId);
      }

      if (!pm || typeof pm === "string") {
        return NextResponse.json(
          { success: false, error: "Could not retrieve verified card details" },
          { status: 400 }
        );
      }

      const savedCard = {
        paymentMethodId: pm.id,
        brand: (pm.card?.brand || "card").toUpperCase(),
        last4: pm.card?.last4 || "4242",
        expMonth: pm.card?.exp_month || 12,
        expYear: pm.card?.exp_year || 2029,
      };

      user.savedCard = savedCard;
      await user.save();

      return NextResponse.json({
        success: true,
        savedCard,
      });
    }

    // 2. Create Stripe SetupIntent (default when no setupIntentId is sent)
    let customerId = user.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        name: name || user.name,
      });
      customerId = customer.id;
      user.stripeCustomerId = customerId;
      await user.save();
    }

    const setupIntent = await stripe.setupIntents.create({
      customer: customerId,
      automatic_payment_methods: {
        enabled: true,
      },
      usage: "off_session",
    });

    return NextResponse.json({
      success: true,
      clientSecret: setupIntent.client_secret,
      customerId,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error?.raw?.message || error?.message || "Stripe card setup failed",
      },
      { status: 400 }
    );
  }
}
