import { NextRequest, NextResponse } from "next/server";
import { getJson } from "serpapi";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q") ?? "Nike shoes";
  const location =
    req.nextUrl.searchParams.get("location") ?? "Austin, Texas, United States";
  const apiKey = process.env.SERPAPI_KEY;

  if (!apiKey) {
    return NextResponse.json({ error: "SERPAPI_KEY not set" }, { status: 500 });
  }

  try {
    const data = await new Promise<Record<string, unknown>>((resolve) => {
      getJson(
        {
          engine: "google_shopping",
          q,
          location,
          hl: "en",
          gl: "us",
          api_key: apiKey,
        },
        (json) => resolve((json ?? {}) as Record<string, unknown>)
      );
    });

    if (data.error) {
      return NextResponse.json(
        { error: typeof data.error === "string" ? data.error : JSON.stringify(data.error) },
        { status: 401 }
      );
    }

    return NextResponse.json({ products: data.shopping_results ?? [] });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
