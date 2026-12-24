import type { Metadata } from "next";
import { Logo } from "@/components/ui/logo";
import { Glyph } from "@/components/icons/glyphs";
import { safePath } from "@/lib/util/site";

export const metadata: Metadata = { title: "Toegang", robots: { index: false, follow: false } };

/** Invoerscherm voor het websitewachtwoord (zie src/lib/toegang.ts). */
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; fout?: string }> }) {
  const sp = await searchParams;
  const next = safePath(sp.next);
  return (
    <main className="flex min-h-[80vh] items-center justify-center bg-paper px-4 py-16">
      <div className="w-full max-w-md border-t-[3px] border-brass-500 bg-white p-8 shadow-lift">
        <Logo href="/toegang" />
        <div className="mt-8 flex items-start gap-4">
          <Glyph name="lock" size={40} />
          <div>
            <h1 className="text-2xl text-ink-900">Deze website is nog besloten</h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-600">Vul het wachtwoord in dat je van ons hebt gekregen.</p>
          </div>
        </div>
        <form action="/api/toegang" method="post" className="mt-8">
          <input type="hidden" name="next" value={next} />
          <label className="block">
            <span className="label">Wachtwoord</span>
            <input name="wachtwoord" type="password" required autoFocus autoComplete="current-password" className="input" data-state={sp.fout ? "missing" : undefined} aria-invalid={sp.fout ? true : undefined} />
          </label>
          {sp.fout && <p className="mt-2 text-sm text-bad-700">Dat wachtwoord klopt niet. Probeer het nog eens.</p>}
          <button className="btn btn-primary mt-6 w-full">Doorgaan</button>
        </form>
      </div>
    </main>
  );
}
