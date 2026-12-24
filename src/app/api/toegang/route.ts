import { NextResponse } from "next/server";
import { TOEGANG_COOKIE, cookieDomein, toegangToken, wachtwoordKlopt } from "@/lib/toegang";
import { safePath } from "@/lib/util/site";

/** Controleert het websitewachtwoord en zet bij succes de toegangscookie (30 dagen). */
export async function POST(req: Request) {
  const fd = await req.formData();
  const next = safePath(String(fd.get("next") ?? "/"));
  const base = new URL(req.url);
  if (!wachtwoordKlopt(String(fd.get("wachtwoord") ?? ""))) {
    await new Promise((r) => setTimeout(r, 800)); // remt raden
    return NextResponse.redirect(new URL(`/toegang?fout=1${next !== "/" ? `&next=${encodeURIComponent(next)}` : ""}`, base), 303);
  }
  const res = NextResponse.redirect(new URL(next, base), 303);
  res.cookies.set(TOEGANG_COOKIE, toegangToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && !process.env.INSECURE_COOKIES,
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
    domain: cookieDomein(req.headers.get("host")),
  });
  return res;
}
