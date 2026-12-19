"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { toast } from "sonner";
import { actions } from "@/lib/store";
import { loginSchema, type LoginInput } from "@/lib/schemas";
import { errorMessage } from "@/lib/utils";
import { Button, Field, Input } from "@/components/ui";
import { Seal } from "@/components/shell/logo";

export function LoginView({ notice, samples }: { notice: string | null; samples: { role: string; username: string; password: string }[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const form = useForm<LoginInput>({ resolver: zodResolver(loginSchema), defaultValues: { identifier: "", password: "" } });
  const { errors } = form.formState;

  const onSubmit = form.handleSubmit(async ({ identifier, password }) => {
    setBusy(true);
    setError(null);
    try {
      await actions.login({ identifier, password });
      toast.success("Signed in");
      router.replace("/dashboard");
    } catch (e) {
      setError(errorMessage(e));
      form.setValue("password", "");
      setBusy(false);
    }
  });

  return (
    <main className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* Identity panel */}
      <aside className="relative hidden overflow-hidden bg-brand-800 px-12 py-12 text-white lg:flex lg:flex-col">
        <div className="flex items-center gap-3">
          <Seal size={44} />
          <div className="leading-tight">
            <div className="font-serif text-lg font-semibold">Barbaza Multi-Purpose Cooperative</div>
            <div className="text-sm text-brand-200">Barbaza, Antique</div>
          </div>
        </div>
        <div className="mt-auto max-w-md">
          <h1 className="font-serif text-[40px] font-semibold leading-[1.1] tracking-[-0.015em]">
            The record of everyone who has served the cooperative.
          </h1>
          <p className="mt-5 text-[15px] leading-relaxed text-brand-100">
            Officers, their terms on the board and committees, and the trainings they attended, kept from the first general assembly to today.
          </p>
        </div>
        {/* term-bar motif: a quiet echo of the leadership timeline */}
        <div className="mt-12 space-y-2" aria-hidden>
          {[
            [0, 38],
            [36, 72],
            [70, 100],
          ].map(([a, b], i) => (
            <div key={i} className="relative h-1.5 rounded-full bg-white/10">
              <div className={i === 2 ? "absolute inset-y-0 rounded-full bg-ochre-400" : "absolute inset-y-0 rounded-full bg-brand-300/70"} style={{ left: `${a}%`, width: `${b! - a!}%` }} />
            </div>
          ))}
          <div className="flex justify-between pt-1 text-xs text-brand-200">
            <span>2010</span>
            <span>2016</span>
            <span>2023</span>
            <span>Today</span>
          </div>
        </div>
      </aside>

      {/* Sign-in form */}
      <section className="flex items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-[400px]">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <Seal size={40} />
            <div className="font-serif text-lg font-semibold">Barbaza MPC</div>
          </div>
          <h2 className="font-serif text-[28px] font-semibold text-ink">Sign in</h2>
          <p className="mt-1 text-sm text-ink-soft">Use the account given to you by the system administrator.</p>

          <form onSubmit={onSubmit} noValidate className="mt-8 space-y-5">
            {notice && !error && <p role="status" className="rounded-md border border-line bg-white px-3 py-2.5 text-sm text-ink">{notice}</p>}
            {error && (
              <div role="alert" className="flex gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-800">
                <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                {error}
              </div>
            )}
            <Field label="Username or email" htmlFor="identifier" error={errors.identifier?.message}>
              <Input id="identifier" autoComplete="username" autoFocus aria-invalid={!!errors.identifier} {...form.register("identifier")} />
            </Field>
            <Field label="Password" htmlFor="password" error={errors.password?.message}>
              <div className="relative">
                <Input id="password" type={show ? "text" : "password"} autoComplete="current-password" aria-invalid={!!errors.password} className="pr-10" {...form.register("password")} />
                <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-ink-soft hover:text-ink" aria-label={show ? "Hide password" : "Show password"}>
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>
            <Button type="submit" className="w-full" loading={busy}>
              Sign in
            </Button>
          </form>

          {samples.length > 0 && <div className="mt-10 rounded-lg border border-dashed border-line bg-white p-4">
            <p className="text-[13px] font-medium text-ink">Development accounts</p>
            <p className="mt-0.5 text-xs text-ink-soft">Password for each is “password”. Change these before production use.</p>
            <div className="mt-3 grid gap-1.5">
              {samples.map((a) => (
                <button
                  key={a.username}
                  type="button"
                  onClick={() => {
                    form.setValue("identifier", a.username, { shouldValidate: true });
                    form.setValue("password", a.password, { shouldValidate: true });
                  }}
                  className="flex items-center justify-between rounded-md px-2.5 py-1.5 text-left text-[13px] hover:bg-brand-50"
                >
                  <span className="text-ink">{a.role}</span>
                  <code className="text-xs text-ink-soft">{a.username}</code>
                </button>
              ))}
            </div>
          </div>}
        </div>
      </section>
    </main>
  );
}
