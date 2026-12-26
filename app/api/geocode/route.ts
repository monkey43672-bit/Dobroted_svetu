import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const place = (searchParams.get("place") || "").trim();
  if (!place || place.length > 100) {
    return NextResponse.json({ error: "Zadejte město nebo oblast." }, { status: 400 });
  }
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(place)}`,
      { headers: { "User-Agent": "DobrokruhCommunity/1.0 (community help map)" }, next: { revalidate: 86400 } }
    );
    if (!response.ok) return NextResponse.json({ error: "Mapu se nepodařilo načíst." }, { status: 502 });
    const results = await response.json();
    if (!results.length) return NextResponse.json({ error: "Místo se nepodařilo najít. Zkuste zadat jen název města." }, { status: 404 });
    const item = results[0];
    return NextResponse.json({
      lat: Number(item.lat),
      lon: Number(item.lon),
      displayName: item.display_name,
    }, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" } });
  } catch {
    return NextResponse.json({ error: "Mapová služba je momentálně nedostupná." }, { status: 502 });
  }
}
