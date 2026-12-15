import Link from "next/link";
import { getSessionUser, passwordRequired } from "@/lib/auth";
import { logoutAction } from "@/app/actions";
import { Button } from "@/components/ui/button";

export async function AppHeader() {
  // The only account control left: sign out, when a password gate is configured.
  const showLogout = passwordRequired() && Boolean(await getSessionUser());
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-card/85 backdrop-blur supports-[backdrop-filter]:bg-card/70">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2" aria-label="Specly — halaman utama">
          <svg viewBox="0 0 48 48" className="size-6" aria-hidden="true">
            <rect width="48" height="48" rx="12" fill="#2563eb" />
            <path
              d="M29 12.5H18.5a5.75 5.75 0 0 0 0 11.5h9a5.75 5.75 0 0 1 0 11.5H13"
              stroke="#ffffff"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="none"
            />
            <circle cx="36" cy="12.5" r="3.2" fill="#ea580c" />
          </svg>
          <span className="font-heading text-lg font-bold tracking-tight">Specly</span>
        </Link>
        {showLogout && (
          <form action={logoutAction}>
            <Button type="submit" variant="outline" size="sm">
              Logout
            </Button>
          </form>
        )}
      </div>
    </header>
  );
}
