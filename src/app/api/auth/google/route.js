import { NextResponse } from "next/server";
import { google } from "googleapis";

const SCOPES = ["openid", "email", "profile"];

export async function GET() {
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() || "http://localhost:3000";

  try {
    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

    if (!clientId || !clientSecret) {
      return NextResponse.redirect(
        `${baseUrl}/auth?error=${encodeURIComponent(
          "GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET missing in .env.local"
        )}`
      );
    }

    const oauth2Client = new google.auth.OAuth2(
      clientId,
      clientSecret,
      `${baseUrl}/api/auth/google/callback`
    );

    const authorizationUrl = oauth2Client.generateAuthUrl({
      access_type: "offline",
      scope: SCOPES,
      include_granted_scopes: true,
      prompt: "select_account",
    });

    return NextResponse.redirect(authorizationUrl);
  } catch (error) {
    return NextResponse.redirect(
      `${baseUrl}/auth?error=${encodeURIComponent(error.message)}`
    );
  }
}
