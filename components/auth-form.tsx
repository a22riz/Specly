"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { unlockAction } from "@/app/actions";

/** Password gate, shown only when the server sets SPECLY_PASSWORD. */
export function AuthForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (!(await unlockAction(password))) {
        toast.error("Password salah");
        return;
      }
      router.push("/");
      router.refresh();
    } catch (err) {
      // Server action failures arrive masked in production (React #441 family).
      // Show the real message only when it is ours — otherwise a friendly hint.
      const raw = err instanceof Error ? err.message : "";
      const masked = /Minified React error|Server Components render/.test(raw);
      toast.error(masked ? "Terjadi kendala di server. Coba lagi sebentar." : raw || "Terjadi kesalahan");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="password"
          required
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password Specly"
          autoComplete="current-password"
        />
      </div>
      <Button type="submit" variant="cta" disabled={busy}>
        {busy ? "Memproses..." : "Login"}
      </Button>
    </form>
  );
}
