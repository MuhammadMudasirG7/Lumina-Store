import { NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import User from "@/models/User";

export async function POST(request) {
  try {
    await connectDB();
    const { mode, name, email, password, provider } = await request.json();
    const normalizedEmail = email?.trim().toLowerCase();

    if (mode === "oauth") {
      if (!normalizedEmail) {
        return NextResponse.json(
          { success: false, error: "Social account email is required" },
          { status: 400 }
        );
      }

      let user = await User.findOne({ email: normalizedEmail });
      if (!user) {
        user = await User.create({
          name: name?.trim() || normalizedEmail.split("@")[0],
          email: normalizedEmail,
          password: `oauth_${provider}_${Date.now()}`,
          provider: provider || "google",
          cart: [],
          wishlist: [],
        });
      }

      return NextResponse.json({
        success: true,
        user: {
          id: String(user._id),
          name: user.name,
          email: user.email,
          points: user.points,
          cart: user.cart || [],
          wishlist: user.wishlist || [],
        },
      });
    }

    if (!normalizedEmail || !password) {
      return NextResponse.json(
        { success: false, error: "Email and password are required" },
        { status: 400 }
      );
    }

    if (mode === "signup") {
      if (!name?.trim()) {
        return NextResponse.json(
          { success: false, error: "Full name is required" },
          { status: 400 }
        );
      }

      const existing = await User.findOne({ email: normalizedEmail });
      if (existing) {
        return NextResponse.json(
          { success: false, error: "This email is already registered. Please sign in." },
          { status: 400 }
        );
      }

      const createdUser = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        password,
        provider: "credentials",
        cart: [],
        wishlist: [],
      });

      return NextResponse.json(
        {
          success: true,
          user: {
            id: String(createdUser._id),
            name: createdUser.name,
            email: createdUser.email,
            points: createdUser.points,
            cart: createdUser.cart,
            wishlist: createdUser.wishlist,
          },
        },
        { status: 201 }
      );
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return NextResponse.json(
        { success: false, error: "No account found with this email. Please create an account." },
        { status: 404 }
      );
    }

    if (user.password !== password) {
      return NextResponse.json(
        { success: false, error: "Incorrect password. Please try again." },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        points: user.points,
        cart: user.cart || [],
        wishlist: user.wishlist || [],
      },
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
