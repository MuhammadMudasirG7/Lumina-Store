import { NextResponse } from "next/server";
import dns from "node:dns/promises";

const COUNTRY_PHONE_RULES = {
  "+92": {
    name: "Pakistan",
    digits: 10,
    regex: /^(30[0-9]|31[0-9]|32[0-9]|33[0-9]|34[0-9]|355|370)\d{7}$/,
    example: "+92 300 8451920",
  },
  "+1": {
    name: "US / Canada",
    digits: 10,
    regex: /^[2-9]\d{9}$/,
    example: "+1 415 5552671",
  },
  "+44": {
    name: "United Kingdom",
    digits: 10,
    regex: /^7\d{9}$/,
    example: "+44 7911 123456",
  },
  "+971": {
    name: "UAE",
    digits: 9,
    regex: /^5[024568]\d{7}$/,
    example: "+971 50 1234567",
  },
  "+966": {
    name: "Saudi Arabia",
    digits: 9,
    regex: /^5\d{8}$/,
    example: "+966 50 1234567",
  },
  "+49": {
    name: "Germany",
    digits: 11,
    regex: /^1[567]\d{8,9}$/,
    example: "+49 151 23456789",
  },
};

async function verifyEmailDomain(domain) {
  try {
    const dohRes = await fetch(
      `https://dns.google{encodeURIComponent(domain)}&type=MX`,
      { cache: "no-store" }
    );
    if (dohRes.ok) {
      const dohData = await dohRes.json();
      if (
        dohData.Status === 0 &&
        Array.isArray(dohData.Answer) &&
        dohData.Answer.length > 0
      ) {
        return true;
      }
      if (dohData.Status === 3) {
        return false;
      }
    }
  } catch {}

  try {
    const mxRecords = await dns.resolveMx(domain);
    return Array.isArray(mxRecords) && mxRecords.length > 0;
  } catch {
    return false;
  }
}

function validatePhoneNumber(dialCode, localDigitsRaw) {
  const rule = COUNTRY_PHONE_RULES[dialCode] || COUNTRY_PHONE_RULES["+92"];
  let digits = String(localDigitsRaw || "").replace(/\D/g, "");

  if (dialCode === "+92" && digits.startsWith("0")) {
    digits = digits.slice(1);
  }

  if (digits.length !== rule.digits) {
    return {
      valid: false,
      error: `Enter an exact ${rule.digits}-digit mobile number for ${rule.name} (e.g. ${rule.example}).`,
    };
  }

  if (!rule.regex.test(digits)) {
    return {
      valid: false,
      error: `Invalid mobile operator prefix for ${rule.name} (e.g. ${rule.example}).`,
    };
  }

  const tail = digits.slice(3);
  if (
    /^(\d)\1+$/.test(tail) ||
    tail === "1234567" ||
    tail === "7654321" ||
    tail === "0123456"
  ) {
    return {
      valid: false,
      error: "Dummy or repeated mobile number detected. Enter your real active number.",
    };
  }

  const formatted =
    digits.length === 10
      ? `${dialCode} ${digits.slice(0, 3)} ${digits.slice(3)}`
      : `${dialCode} ${digits.slice(0, 2)} ${digits.slice(2)}`;

  return { valid: true, formatted };
}

export async function POST(request) {
  try {
    const {
      email,
      dialCode = "+92",
      phoneDigits,
      city,
      postalCode,
      country = "PK",
    } = await request.json();

    const fieldErrors = {};

    const phoneCheck = validatePhoneNumber(dialCode, phoneDigits);
    if (!phoneCheck.valid) {
      fieldErrors.phone = phoneCheck.error;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    if (!email || !emailRegex.test(email.trim())) {
      fieldErrors.email = "Enter a valid email address (e.g. name@gmail.com).";
    } else {
      const domain = email.trim().split("@")[1].toLowerCase();
      const isValidDomain = await verifyEmailDomain(domain);
      if (!isValidDomain) {
        fieldErrors.email = `Email domain "@${domain}" does not exist or cannot receive emails.`;
      }
    }

    const cleanPostal = String(postalCode || "")
      .replace(/^[A-Za-z]{2}\s+/, "")
      .trim();
    const cleanCity = String(city || "").trim().toLowerCase();

    if (!cleanCity) {
      fieldErrors.city = "City name is required.";
    }

    if (!cleanPostal) {
      fieldErrors.postalCode = "Postal / ZIP code is required.";
    } else {
      try {
        const countryCode = country.toLowerCase();
        const geoRes = await fetch(
          `https://zippopotam.us{countryCode}/${encodeURIComponent(cleanPostal)}`,
          { cache: "no-store" }
        );

        if (!geoRes.ok) {
          fieldErrors.postalCode = `Postal code "${cleanPostal}" is not valid for ${country.toUpperCase()}.`;
        } else {
          const geoData = await geoRes.json();
          const validPlaces = (geoData.places || []).map((p) =>
            p["place name"].toLowerCase()
          );

          const cityMatches = validPlaces.some(
            (place) => place.includes(cleanCity) || cleanCity.includes(place)
          );

          if (cleanCity && validPlaces.length > 0 && !cityMatches) {
            fieldErrors.postalCode = `Postal code ${cleanPostal} belongs to ${geoData.places[0]["place name"]}, not "${city}".`;
          }
        }
      } catch {
        if (!/^[A-Za-z0-9\s-]{4,10}$/.test(cleanPostal)) {
          fieldErrors.postalCode = "Invalid postal code format.";
        }
      }
    }

    if (Object.keys(fieldErrors).length > 0) {
      return NextResponse.json(
        { success: false, fieldErrors },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      formattedPhone: phoneCheck.formatted,
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
