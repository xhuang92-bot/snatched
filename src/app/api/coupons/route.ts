import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const store = req.nextUrl.searchParams.get("store") ?? "nike";
  const apiKey = process.env.RAPIDAPI_KEY;

  if (!apiKey) {
    return NextResponse.json({ error: "RAPIDAPI_KEY not set" }, { status: 500 });
  }

  const now = new Date();
  const month = now.toLocaleString("en-US", { month: "long", timeZone: "UTC" });
  const year = now.getUTCFullYear();
  const query = `${store} "promo code" OR "discount code" ${year} ${month}`;

  const url = new URL("https://get-promo-codes.p.rapidapi.com/data/get-stores/");
  url.searchParams.set("page", "1");

  try {
    const res = await fetch(url.toString(), {
      method: "GET",
      headers: {
        "x-rapidapi-key": apiKey,
        "x-rapidapi-host": "get-promo-codes.p.rapidapi.com",
        "Content-Type": "application/json",
      },
    });
    if (!res.ok) {
      const errorText = await res.text();
      return NextResponse.json({ error: errorText }, { status: res.status });
    }
    const data = await res.json();
    return NextResponse.json({ coupons: data, query });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
