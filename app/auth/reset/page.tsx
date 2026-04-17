"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export default function ResetPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = useMemo(() => createClient(), []);

  const code = searchParams.get("code");
  const errorDescription = searchParams.get("error_description");

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        if (errorDescription) {
          toast.error(decodeURIComponent(errorDescription));
        }

        // Newer Supabase recovery links may include a ?code=... that needs exchanging.
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        }

        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;
        if (!data.session) {
          toast.error("Reset link is invalid or expired");
        } else {
          setReady(true);
        }
      } catch (e: unknown) {
        const message = e instanceof Error ? e.message : "An error occurred";
        toast.error(message);
      }
    })();
  }, [code, errorDescription, supabase]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    if (!password || password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    if (password !== confirm) {
      toast.error("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      toast.success("Password updated");
      router.push("/login");
      router.refresh();
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : "An error occurred";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center px-6">
      <div className="w-full max-w-sm">
        <h1 className="text-3xl font-bold tracking-tight mb-2">
          Reset password
        </h1>
        <p className="text-sm text-muted-foreground mb-6">
          Choose a new password for your account.
        </p>

        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="password">New password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="********"
              autoComplete="new-password"
              disabled={!ready}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm">Confirm password</Label>
            <Input
              id="confirm"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="********"
              autoComplete="new-password"
              disabled={!ready}
            />
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={!ready || loading}
          >
            {loading ? "..." : "Update password"}
          </Button>
        </form>
      </div>
    </div>
  );
}

