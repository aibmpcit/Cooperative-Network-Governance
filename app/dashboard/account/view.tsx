"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useStore } from "@/lib/store";
import { changePasswordSchema, type ChangePasswordInput } from "@/lib/schemas";
import { fmtDateTime } from "@/lib/utils";
import { Avatar, Button, DetailList, Field, Input, PageHeader, Panel, run } from "@/components/ui";

export function AccountView() {
  const { user, roleName, session, actions } = useStore();
  const router = useRouter();
  const form = useForm<ChangePasswordInput>({ resolver: zodResolver(changePasswordSchema), defaultValues: { current: "", password: "", confirm: "" } });
  const e = form.formState.errors;
  const submit = form.handleSubmit(async (d) => {
    if (!(await run(() => actions.changePassword(d), "Password changed. Sign in with your new password."))) return;
    await actions.logout().catch(() => {});
    router.replace("/login");
  });

  return (
    <>
      <PageHeader title="My account" description="Your profile and sign-in details." />
      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Profile">
          <div className="mb-5 flex items-center gap-4">
            <Avatar name={user.fullName} size={56} />
            <div>
              <div className="font-serif text-lg font-semibold">{user.fullName}</div>
              <div className="text-sm text-ink-soft">{roleName}</div>
            </div>
          </div>
          <DetailList
            items={[
              { label: "Username", value: <code>{user.username}</code> },
              { label: "Email", value: user.email },
              { label: "Signed in", value: fmtDateTime(session.loginAt) },
              { label: "Session expires", value: fmtDateTime(session.expiresAt) },
            ]}
          />
          <p className="mt-5 text-[13px] text-ink-soft">To change your name, email, or role, ask the Super Admin.</p>
        </Panel>
        <Panel title="Change password" description="You'll be signed out on every device and asked to sign in again.">
          <form onSubmit={submit} noValidate className="max-w-sm space-y-4">
            <Field label="Current password" required error={e.current?.message}>
              <Input type="password" autoComplete="current-password" {...form.register("current")} aria-invalid={!!e.current} />
            </Field>
            <Field label="New password" required error={e.password?.message} hint="At least 8 characters">
              <Input type="password" autoComplete="new-password" {...form.register("password")} aria-invalid={!!e.password} />
            </Field>
            <Field label="Confirm new password" required error={e.confirm?.message}>
              <Input type="password" autoComplete="new-password" {...form.register("confirm")} aria-invalid={!!e.confirm} />
            </Field>
            <Button type="submit" loading={form.formState.isSubmitting}>Change password</Button>
          </form>
        </Panel>
      </div>
    </>
  );
}
