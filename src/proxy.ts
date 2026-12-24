import { NextResponse, type NextRequest } from "next/server";
import { SEEN_COOKIE, TOUR_COOKIE, demoPathAllowed, parseSeen, tourByKey } from "@/lib/demo/tours";
import { TOEGANG_COOKIE, cookieGeldig, padIsOpen, toegangActief } from "@/lib/toegang";

/**
 * Voor elke aanvraag:
 * 1. Wachtwoord voor de hele website (beide domeinen), zie src/lib/toegang.ts.
 * 2. Demo-omgeving: alleen te gebruiken via tours. Wie op demo.akte-loket.nl binnenkomt,
 *    belandt op de tourkeuze (/demo). Andere pagina's zijn bereikbaar tijdens een tour en,
 *    na afloop, binnen het deel dat die tour uitlegde. In productie doet dit niets.
 *    Uitzetten (bijv. lokaal ontwikkelen): DEMO_GATE=uit.
 */
export function proxy(req: NextRequest) {
  const { pathname, searchParams } = req.nextUrl;

  // 1. Wachtwoord
  if (toegangActief() && !padIsOpen(pathname) && !cookieGeldig(req.cookies.get(TOEGANG_COOKIE)?.value)) {
    if (pathname.startsWith("/api/") || (req.method !== "GET" && req.method !== "HEAD")) {
      return new NextResponse("Deze website is beveiligd met een wachtwoord.", { status: 401 });
    }
    const url = req.nextUrl.clone();
    url.pathname = "/toegang";
    url.search = pathname === "/" && !req.nextUrl.search ? "" : `?next=${encodeURIComponent(pathname + req.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }

  // 2. Demo alleen via tours
  if (pathname.startsWith("/api/")) return NextResponse.next();
  if (process.env.APP_MODE === "production" || process.env.DEMO_GATE === "uit") return NextResponse.next();
  if (req.method !== "GET" && req.method !== "HEAD") return NextResponse.next();

  const active = tourByKey(req.cookies.get(TOUR_COOKIE)?.value)?.key;
  const seen = parseSeen(req.cookies.get(SEEN_COOKIE)?.value);
  if (demoPathAllowed(pathname, active, seen)) return NextResponse.next();

  // Een directe tourlink (?tour=…) naar een pagina uit die tour: tour starten.
  const linked = tourByKey(searchParams.get("tour"));
  if (linked && demoPathAllowed(pathname, linked.key, [])) {
    const res = NextResponse.next();
    res.cookies.set(TOUR_COOKIE, linked.key, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 30 });
    return res;
  }

  const url = req.nextUrl.clone();
  url.pathname = "/demo";
  url.search = pathname === "/" ? "" : `?van=${encodeURIComponent(pathname)}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Alles behalve Next-bestanden en statische bestanden (alles met een extensie, zoals
  // favicon.ico, icon.svg, robots.txt). API-routes vallen er wel onder (wachtwoord).
  matcher: ["/((?!_next/static|_next/image|.*\\.[a-zA-Z0-9]+$).*)"],
};
