import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

const TARGET_COLORS = [
  { name: "Cobalt Blue", hex: "#2563eb", promptColor: "deep cobalt blue" },
  { name: "Crimson Red", hex: "#dc2626", promptColor: "rich crimson red" },
  { name: "Emerald Olive", hex: "#059669", promptColor: "deep emerald green" },
];

export async function POST(request) {
  try {
    const { imageBase64, productName } = await request.json();
    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      return NextResponse.json(
        { success: false, error: "GEMINI_API_KEY is missing in .env.local" },
        { status: 400 }
      );
    }

    const match = imageBase64?.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
    if (!match) {
      return NextResponse.json(
        { success: false, error: "Please upload an image file from your device" },
        { status: 400 }
      );
    }

    const mimeType = match[1];
    const rawBase64 = match[2];
    const ai = new GoogleGenAI({ apiKey });

    const generated = await Promise.all(
      TARGET_COLORS.map(async (target) => {
        const response = await ai.models.generateContent({
          model: "gemini-2.5-flash-image",
          contents: [
            {
              text: `Edit this product photo (${productName || "shirt/apparel"}). Change ONLY the color of the main shirt or product to ${target.promptColor}. Keep the person's skin tone, hands, wall, background, fabric folds, shadows, and lighting 100% identical.`,
            },
            {
              inlineData: {
                mimeType,
                data: rawBase64,
              },
            },
          ],
          config: {
            responseModalities: ["IMAGE"],
          },
        });

        const parts = response?.candidates?.[0]?.content?.parts || [];
        const imgPart = parts.find((p) => p.inlineData?.data);

        if (!imgPart?.inlineData?.data) {
          throw new Error(`No image returned for ${target.name}`);
        }

        return {
          name: target.name,
          hex: target.hex,
          image: `data:${imgPart.inlineData.mimeType || "image/png"};base64,${imgPart.inlineData.data}`,
          filterCss: "none",
        };
      })
    );

    return NextResponse.json({
      success: true,
      variants: [
        {
          name: "Original",
          hex: "#0f172a",
          image: imageBase64,
          filterCss: "none",
        },
        ...generated,
      ],
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message || "AI recolor failed" },
      { status: 500 }
    );
  }
}
