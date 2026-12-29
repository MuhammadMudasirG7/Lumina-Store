import { NextResponse } from "next/server";
import { google } from "googleapis";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";

function getBaseUrl(req) {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (envUrl) return envUrl.replace(/\/+$/, "");

  const forwardedHost = req.headers.get("x-forwarded-host");
  const forwardedProto = req.headers.get("x-forwarded-proto") || "https";
  if (forwardedHost) return `${forwardedProto}://${forwardedHost}`;

  return new URL(req.url).origin;
}

export async function GET(req) {
  const baseUrl = getBaseUrl(req);

  try {
    await connectDB();

    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID?.trim(),
      process.env.GOOGLE_CLIENT_SECRET?.trim(),
      `${baseUrl}/api/auth/google/callback`
    );

    const { searchParams } = new URL(req.url);
    const code = searchParams.get("code");
    const error = searchParams.get("error");

    if (error) {
      return NextResponse.redirect(
        `${baseUrl}/auth?error=${encodeURIComponent("Google access denied")}`
      );
    }

    if (!code) {
      return NextResponse.redirect(
        `${baseUrl}/auth?error=${encodeURIComponent("Google code not received")}`
      );
    }

    const { tokens } = await oauth2Client.getToken(code);
    if (!tokens.access_token) {
      return NextResponse.redirect(
        `${baseUrl}/auth?error=${encodeURIComponent("Google access token not received")}`
      );
    }

    oauth2Client.setCredentials(tokens);

    const oauth2 = google.oauth2({ auth: oauth2Client, version: "v2" });
    const googleUser = await oauth2.userinfo.get();
    const googleEmail = googleUser.data.email;
    const googleName = googleUser.data.name;

    if (!googleEmail) {
      return NextResponse.redirect(
        `${baseUrl}/auth?error=${encodeURIComponent("Google email not found")}`
      );
    }

    const normalizedEmail = googleEmail.trim().toLowerCase();

    let user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      user = await User.create({
        name: googleName || normalizedEmail.split("@")[0],
        email: normalizedEmail,
        password: `google_oauth_${Date.now()}`,
        provider: "google",
        cart: [],
        wishlist: [],
      });
    }

    const userPayload = encodeURIComponent(
      JSON.stringify({
        id: String(user._id),
        name: user.name,
        email: user.email,
        points: user.points ?? 0,
        cart: Array.isArray(user.cart) ? user.cart : [],
        wishlist: Array.isArray(user.wishlist) ? user.wishlist : [],
      })
    );

    return NextResponse.redirect(`${baseUrl}/auth?googleUser=${userPayload}`);
  } catch (error) {
    return NextResponse.redirect(
      `${baseUrl}/auth?error=${encodeURIComponent(error.message || "OAuth failed")}`
    );
  }
}