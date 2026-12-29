import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";

export async function POST(request) {
  try {
    await connectDB();
    const { step, email, code, newPassword } = await request.json();
    const normalizedEmail = email?.trim().toLowerCase();

    if (!normalizedEmail) {
      return NextResponse.json(
        { success: false, error: "Please enter your email address." },
        { status: 400 }
      );
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return NextResponse.json(
        { success: false, error: "No account found with this email address." },
        { status: 404 }
      );
    }

    if (step === "send-code") {
      const otpCode = String(Math.floor(100000 + Math.random() * 900000));
      user.resetCode = otpCode;
      user.resetCodeExpiry = new Date(Date.now() + 15 * 60 * 1000);
      await user.save();

      const smtpEmail = process.env.SMTP_EMAIL?.trim();
      const smtpPass = process.env.SMTP_APP_PASSWORD?.trim();

      if (smtpEmail && smtpPass && !smtpEmail.includes("apna_gmail")) {
        const transporter = nodemailer.createTransport({
          service: "gmail",
          auth: {
            user: smtpEmail,
            pass: smtpPass,
          },
        });

        await transporter.sendMail({
          from: `"Lumina Curated" <${smtpEmail}>`,
          to: normalizedEmail,
          subject: "Your Lumina Password Reset Code",
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 480px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px;">
              <h2 style="color: #0f172a; margin-bottom: 8px;">LUMINA // CURATED</h2>
              <p style="color: #475569; font-size: 14px;">Hi ${user.name},</p>
              <p style="color: #475569; font-size: 14px;">Use the 6-digit verification code below to reset your password. This code expires in 15 minutes:</p>
              <div style="background: #eff6ff; border: 1px solid #bfdbfe; color: #1d4ed8; font-size: 28px; font-weight: bold; letter-spacing: 6px; text-align: center; padding: 16px; border-radius: 12px; margin: 20px 0;">
                ${otpCode}
              </div>
              <p style="color: #94a3b8; font-size: 12px;">If you did not request a password reset, you can safely ignore this email.</p>
            </div>
          `,
        });

        return NextResponse.json({
          success: true,
          message: `Verification code sent to ${normalizedEmail}`,
        });
      }

      return NextResponse.json({
        success: true,
        message: `Reset code generated for ${normalizedEmail}`,
        devCode: otpCode,
      });
    }

    if (step === "reset-password") {
      if (!code || !newPassword) {
        return NextResponse.json(
          { success: false, error: "Enter the 6-digit code and your new password." },
          { status: 400 }
        );
      }

      if (user.resetCode !== String(code).trim()) {
        return NextResponse.json(
          { success: false, error: "Invalid verification code." },
          { status: 400 }
        );
      }

      if (user.resetCodeExpiry && new Date() > new Date(user.resetCodeExpiry)) {
        return NextResponse.json(
          { success: false, error: "Verification code expired. Request a new code." },
          { status: 400 }
        );
      }

      user.password = newPassword;
      user.resetCode = null;
      user.resetCodeExpiry = null;
      await user.save();

      return NextResponse.json({
        success: true,
        message: "Password updated successfully! You can now sign in.",
      });
    }

    return NextResponse.json(
      { success: false, error: "Invalid request step" },
      { status: 400 }
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message || "Failed to process reset request" },
      { status: 500 }
    );
  }
}
