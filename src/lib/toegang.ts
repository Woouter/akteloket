import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/**
 * Wachtwoord voor de hele website (beide domeinen), zolang Akteloket nog niet
 * openbaar is.
 *
 * - Standaard geldt het afgesproken wachtwoord. In de code staat alleen een gezouten
 *   hash, niet het wachtwoord zelf.
 * - SITE_PASSWORD=<nieuw wachtwoord> (Vercel) vervangt het; SITE_PASSWORD=uit zet de
 *   beveiliging uit.
 * - Na het invoeren krijgt de bezoeker een cookie (30 dagen), geldig op akte-loket.nl
 *   én demo.akte-loket.nl. Een nieuw wachtwoord maakt oude cookies ongeldig.
 * - Dit is een voorlopige afscherming van de site; portaal, notaris en beheer hebben
 *   daarnaast hun eigen inlog.
 */
export const TOEGANG_COOKIE = "ak_toegang";
const SALT = "akteloket-toegang:";
const DEFAULT_HASH = "24f3cedff3de6afa44997838370ce134b5768cc8353c9ed9e6e14477ec670a0e";

/** Paden die zonder wachtwoord bereikbaar blijven. */
const OPEN = [
  "/toegang", // het invoerscherm zelf
  "/api/toegang",
  "/api/cron", // Vercel Cron (beveiligd met CRON_SECRET)
  "/api/health", // monitoring
  "/afmelden", // afmelden voor e-mail moet altijd kunnen
  "/api/afmelden",
];

const hash = (pw: string) => createHash("sha256").update(SALT + pw).digest("hex");

export function toegangActief(): boolean {
  return (process.env.SITE_PASSWORD ?? "").trim().toLowerCase() !== "uit";
}

function expectedHash(): string {
  const pw = (process.env.SITE_PASSWORD ?? "").trim();
  return pw ? hash(pw) : DEFAULT_HASH;
}

export function wachtwoordKlopt(input: string): boolean {
  const a = Buffer.from(hash(input ?? ""));
  const b = Buffer.from(expectedHash());
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Cookiewaarde: afgeleid van het geldende wachtwoord, zodat de website en de demo
 * (twee Vercel-projecten met elk eigen geheimen) dezelfde cookie accepteren. Een nieuw
 * wachtwoord geeft een nieuwe waarde, dus oude cookies vervallen dan vanzelf.
 */
export function toegangToken(): string {
  return createHmac("sha256", expectedHash()).update("akteloket-toegang-cookie:v1").digest("base64url");
}

export function cookieGeldig(value: string | undefined): boolean {
  if (!value) return false;
  const a = Buffer.from(value);
  const b = Buffer.from(toegangToken());
  return a.length === b.length && timingSafeEqual(a, b);
}

export function padIsOpen(pathname: string): boolean {
  return OPEN.some((p) => pathname === p || pathname.startsWith(p + "/"));
}

/** Eén cookie voor akte-loket.nl en alle subdomeinen (zoals demo.). */
export function cookieDomein(host: string | null): string | undefined {
  const h = (host ?? "").split(":")[0].toLowerCase();
  return h === "akte-loket.nl" || h.endsWith(".akte-loket.nl") ? ".akte-loket.nl" : undefined;
}
