import { NextResponse } from "next/server";

const PAYPAL_BASE =
  process.env.PAYPAL_MODE === "live"
    ? "https://paypal.com"
    : "https://paypal.com";

async function getPayPalAccessToken() {
  const clientId = process.env.PAYPAL_CLIENT_ID?.trim();
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET?.trim();

  if (!clientId || !clientSecret || clientId.includes("apni_paypal")) {
    throw new Error("PAYPAL_CLIENT_ID or PAYPAL_CLIENT_SECRET missing in .env.local");
  }

  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const res = await fetch(`${PAYPAL_BASE}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

  const data = await res.json();
  if (!data.access_token) {
    throw new Error(data.error_description || "Failed to authenticate with PayPal");
  }
  return data.access_token;
}

export async function POST(request) {
  try {
    const { action, amount, paypalOrderId } = await request.json();
    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";
    const accessToken = await getPayPalAccessToken();

    if (action === "create") {
      const res = await fetch(`${PAYPAL_BASE}/v2/checkout/orders`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          intent: "CAPTURE",
          purchase_units: [
            {
              amount: {
                currency_code: "USD",
                value: Number(amount).toFixed(2),
              },
            },
          ],
          application_context: {
            brand_name: "Lumina Curated",
            return_url: `${appUrl}/checkout?paypalSuccess=true`,
            cancel_url: `${appUrl}/checkout?paypalCancelled=true`,
          },
        }),
      });

      const orderData = await res.json();
      const approveLink = (orderData.links || []).find(
        (l) => l.rel === "approve"
      )?.href;

      if (!approveLink) {
        return NextResponse.json(
          { success: false, error: orderData.message || "PayPal order creation failed" },
          { status: 400 }
        );
      }

      return NextResponse.json({
        success: true,
        paypalOrderId: orderData.id,
        approveUrl: approveLink,
      });
    }

    if (action === "capture" && paypalOrderId) {
      const capRes = await fetch(
        `${PAYPAL_BASE}/v2/checkout/orders/${paypalOrderId}/capture`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
          },
        }
      );
      const capData = await capRes.json();

      if (capData.status !== "COMPLETED") {
        return NextResponse.json(
          { success: false, error: "PayPal payment was not completed." },
          { status: 400 }
        );
      }

      return NextResponse.json({
        success: true,
        transactionId: capData.id,
      });
    }

    return NextResponse.json(
      { success: false, error: "Invalid PayPal action" },
      { status: 400 }
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
