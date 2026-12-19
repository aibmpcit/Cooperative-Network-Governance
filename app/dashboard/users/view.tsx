"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, Pencil, Plus, Power, Trash2, UserCog } from "lucide-react";
import { useStore } from "@/lib/store";
import { resetPasswordSchema, userCreateSchema, userSchema, type ResetPasswordInput, type UserInput } from "@/lib/schemas";
import type { Paging, User } from "@/lib/types";
import { fmtDateTime } from "@/lib/utils";
import { DataTable, FilterBar, FilterSelect, SearchBox, type Col } from "@/components/data-table";
import { StatusBadge } from "@/components/badges";
import { Avatar, Badge, Button, EmptyState, Field, Input, Modal, PageHeader, run, Segmented, Select, useConfirm } from "@/components/ui";

function UserDialog({ user, open, onClose }: { user: User | null; open: boolean; onClose: () => void }) {
  const { db, actions } = useStore();
  const isEdit = !!user;
  const blank: UserInput = { fullName: "", username: "", email: "", roleId: "", status: "ACTIVE", password: "" };
  const form = useForm<UserInput>({ resolver: zodResolver(isEdit ? userSchema : userCreateSchema), defaultValues: blank });
  const e = form.formState.errors;
  useEffect(() => {
    if (open) form.reset(user ? { fullName: user.fullName, username: user.username, email: user.email, roleId: user.roleId, status: user.status, password: "" } : blank);
  }, [open, user]); // eslint-disable-line react-hooks/exhaustive-deps
  const status = useWatch({ control: form.control, name: "status" });
  const submit = form.handleSubmit(async (data) => {
    const ok = await (isEdit ? run(() => actions.updateUser(user.id, data), "User saved") : run(() => actions.createUser(data), "User created"));
    if (ok) onClose();
  });
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit user" : "Create user"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} loading={form.formState.isSubmitting}>{isEdit ? "Save changes" : "Create user"}</Button>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" required error={e.fullName?.message} className="sm:col-span-2">
          <Input {...form.register("fullName")} aria-invalid={!!e.fullName} />
        </Field>
        <Field label="Username" required error={e.username?.message}>
          <Input {...form.register("username")} aria-invalid={!!e.username} autoComplete="off" />
        </Field>
        <Field label="Email" required error={e.email?.message}>
          <Input type="email" {...form.register("email")} aria-invalid={!!e.email} autoComplete="off" />
        </Field>
        <Field label="Role" required error={e.roleId?.message}>
          <Select {...form.register("roleId")} aria-invalid={!!e.roleId} placeholder="Choose…" options={db.roles.map((r) => ({ value: r.id, label: r.name }))} />
        </Field>
        <Field label="Status">
          <div>
            <Segmented label="Status" value={status} onChange={(v) => form.setValue("status", v)} options={[{ value: "ACTIVE", label: "Active" }, { value: "INACTIVE", label: "Inactive", tone: "bg-stone-700 text-white" }]} />
          </div>
        </Field>
        {!isEdit && (
          <Field label="Temporary password" required error={e.password?.message} hint="At least 8 characters. Ask the user to change it after first sign-in." className="sm:col-span-2">
            <Input type="password" {...form.register("password")} aria-invalid={!!e.password} autoComplete="new-password" />
          </Field>
        )}
      </form>
    </Modal>
  );
}

function ResetPasswordDialog({ user, onClose }: { user: User | null; onClose: () => void }) {
  const { actions } = useStore();
  const form = useForm<ResetPasswordInput>({ resolver: zodResolver(resetPasswordSchema), defaultValues: { password: "", confirm: "" } });
  const e = form.formState.errors;
  useEffect(() => {
    if (user) form.reset({ password: "", confirm: "" });
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = form.handleSubmit(async (d) => {
    if (user && (await run(() => actions.resetPassword(user.id, d), `Password reset for ${user.username}`))) onClose();
  });
  return (
    <Modal
      open={!!user}
      onClose={onClose}
      size="sm"
      title="Reset password"
      description={user ? `Set a temporary password for ${user.fullName} (${user.username}).` : ""}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} loading={form.formState.isSubmitting}>Reset password</Button>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Temporary password" required error={e.password?.message}>
          <Input type="password" {...form.register("password")} aria-invalid={!!e.password} autoComplete="new-password" />
        </Field>
        <Field label="Confirm password" required error={e.confirm?.message}>
          <Input type="password" {...form.register("confirm")} aria-invalid={!!e.confirm} autoComplete="new-password" />
        </Field>
      </form>
    </Modal>
  );
}

export function UsersView({ paging }: { paging: Paging }) {
  const { db, user: me, actions } = useStore();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<User | null>(null);
  const [dialog, setDialog] = useState(false);
  const [resetting, setResetting] = useState<User | null>(null);
  const roleName = (id: string) => db.roles.find((r) => r.id === id)?.name ?? "—";

  const columns = useMemo<Col<User>[]>(
    () => [
      {
        id: "name",
        header: "User",
        sortable: true,
        cell: (u) => (
          <div className="flex items-center gap-3">
            <Avatar name={u.fullName} size={32} />
            <div>
              <div className="font-medium">
                {u.fullName} {u.id === me.id && <Badge tone="ochre" className="ml-1">You</Badge>}
              </div>
              <div className="text-xs text-ink-soft">{u.email}</div>
            </div>
          </div>
        ),
      },
      { id: "username", header: "Username", sortable: true, cell: (u) => <code className="text-[13px]">{u.username}</code> },
      { id: "role", header: "Role", sortable: true, cell: (u) => roleName(u.roleId) },
      { id: "status", header: "Status", sortable: true, cell: (u) => <StatusBadge status={u.status} /> },
      { id: "last", header: "Last sign-in", sortable: true, cell: (u) => <span className="text-[13px] text-ink-soft">{u.lastLoginAt ? fmtDateTime(u.lastLoginAt) : "Never"}</span> },
      {
        id: "actions",
        header: "",
        className: "w-[1%] text-right",
        cell: (u) => {
          const self = u.id === me.id;
          return (
            <div className="flex justify-end gap-0.5">
              <button aria-label={`Edit ${u.username}`} className="rounded-md p-2 text-ink-soft hover:bg-brand-50 hover:text-brand-800" onClick={() => { setEditing(u); setDialog(true); }}>
                <Pencil className="h-4 w-4" />
              </button>
              <button
                aria-label={`Reset password for ${u.username}`}
                title={self ? "Change your own password in My account" : undefined}
                disabled={self}
                className="rounded-md p-2 text-ink-soft hover:bg-brand-50 hover:text-brand-800 disabled:cursor-not-allowed disabled:opacity-30"
                onClick={() => setResetting(u)}>
                <KeyRound className="h-4 w-4" />
              </button>
              <button
                aria-label={`${u.status === "ACTIVE" ? "Deactivate" : "Activate"} ${u.username}`}
                title={self ? "You can't deactivate your own account" : undefined}
                disabled={self}
                className="rounded-md p-2 text-ink-soft hover:bg-amber-50 hover:text-amber-800 disabled:cursor-not-allowed disabled:opacity-30"
                onClick={async () => {
                  const next = u.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
                  if (
                    await confirm({
                      title: next === "INACTIVE" ? "Deactivate this user?" : "Activate this user?",
                      message: next === "INACTIVE" ? `${u.fullName} will no longer be able to sign in.` : `${u.fullName} will be able to sign in again.`,
                      confirmLabel: next === "INACTIVE" ? "Deactivate" : "Activate",
                      tone: next === "INACTIVE" ? "danger" : "primary",
                    })
                  )
                    run(() => actions.setUserStatus(u.id, next), next === "INACTIVE" ? "User deactivated" : "User activated");
                }}
              >
                <Power className="h-4 w-4" />
              </button>
              <button
                aria-label={`Delete ${u.username}`}
                title={self ? "You can't delete your own account" : undefined}
                disabled={self}
                className="rounded-md p-2 text-ink-soft hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-30"
                onClick={async () => {
                  if (await confirm({ title: "Delete this user?", message: `${u.fullName} (${u.username}) will be moved to the recycle bin and can't sign in.`, confirmLabel: "Delete user" }))
                    run(() => actions.deleteUser(u.id), "User moved to the recycle bin");
                }}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          );
        },
      },
    ],
    [db, me, actions, confirm], // eslint-disable-line react-hooks/exhaustive-deps
  );

  return (
    <>
      <PageHeader
        title="User management"
        description="System accounts and their roles. At least one active Super Admin must always remain."
        actions={
          <Button onClick={() => { setEditing(null); setDialog(true); }}>
            <Plus className="h-4 w-4" /> Create user
          </Button>
        }
      />
      <div className="rounded-lg border border-line bg-white">
        <FilterBar keys={["q", "role", "status"]}>
          <SearchBox placeholder="Search name, username, or email" />
          <FilterSelect param="role" label="Roles" options={db.roles.map((r) => ({ value: r.id, label: r.name }))} />
          <FilterSelect param="status" label="Statuses" options={[{ value: "ACTIVE", label: "Active" }, { value: "INACTIVE", label: "Inactive" }]} />
        </FilterBar>
        <DataTable rows={db.users} paging={paging} columns={columns} getRowId={(u) => u.id} defaultSort={{ id: "name" }} empty={<EmptyState icon={UserCog} title="No users match these filters" />} />
      </div>
      <UserDialog user={editing} open={dialog} onClose={() => setDialog(false)} />
      <ResetPasswordDialog user={resetting} onClose={() => setResetting(null)} />
    </>
  );
}
