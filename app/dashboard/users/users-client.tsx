"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Plus, Pencil, Trash2, Shield, Briefcase, GraduationCap, Loader2, X, Save, Archive } from "lucide-react";
import { createUserAction, updateUserAction, softDeleteUserAction } from "./actions";
import { formatDateTime } from "@/lib/utils";

const roleIcons: Record<string, React.ElementType> = { "Super Admin": Shield, "Board Secretary": Briefcase, "HR Development Specialist": GraduationCap };
const roleBadgeColors: Record<string, string> = {
  "Super Admin": "bg-amber-100 text-amber-700",
  "Board Secretary": "bg-blue-100 text-blue-700",
  "HR Development Specialist": "bg-emerald-100 text-emerald-700",
};

interface Props { users: any[]; roles: any[]; }

export function UsersClient({ users, roles }: Props) {
  const [showForm, setShowForm] = useState(false);
  const [editUser, setEditUser] = useState<any>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);
  const router = useRouter();

  const handleDelete = async (id: number) => {
    setDeleting(id);
    await softDeleteUserAction(id);
    setDeleting(null);
    setConfirmDeleteId(null);
    router.refresh();
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-800">System Users</h2>
          <p className="text-sm text-slate-500">{users.length} users</p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/users/archive"
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-medium transition-all"
          >
            <Archive className="w-4 h-4" /> Archive
          </Link>
          <button onClick={() => { setEditUser(null); setShowForm(true); }} className="flex items-center gap-2 px-4 py-2.5 gradient-primary text-white rounded-xl text-sm font-medium shadow-lg shadow-blue-500/20">
            <Plus className="w-4 h-4" /> Add User
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 overflow-hidden">
        <table className="w-full data-table">
          <thead>
            <tr className="bg-slate-50/80">
              <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase">User</th>
              <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Role</th>
              <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Status</th>
              <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Created</th>
              <th className="text-right px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((user: any) => {
              const RoleIcon = roleIcons[user.role?.name] || Shield;
              return (
                <tr key={user.id} className="hover:bg-slate-50/50">
                  <td className="px-6 py-4">
                    <p className="text-sm font-medium text-slate-800">{user.fullName}</p>
                    <p className="text-xs text-slate-400">@{user.username} • {user.email}</p>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${roleBadgeColors[user.role?.name] || "bg-slate-100 text-slate-600"}`}>
                      <RoleIcon className="w-3 h-3" />{user.role?.name}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${user.status === "ACTIVE" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>{user.status}</span>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-500">{formatDateTime(user.createdAt)}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-1">
                      <button onClick={() => { setEditUser(user); setShowForm(true); }} className="p-2 rounded-lg hover:bg-amber-50 text-slate-400 hover:text-amber-600"><Pencil className="w-4 h-4" /></button>
                      <button onClick={() => setConfirmDeleteId(user.id)} disabled={deleting === user.id} className="p-2 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors disabled:opacity-50"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Delete Confirmation Modal */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setConfirmDeleteId(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-scale-in">
            <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center text-red-600 mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">Delete User?</h3>
            <p className="text-sm text-slate-500 mb-6">Are you sure you want to delete this user? This will move them to the archive.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDeleteId(null)} className="flex-1 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-sm font-medium transition-colors">Cancel</button>
              <button onClick={() => handleDelete(confirmDeleteId)} disabled={deleting !== null} className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-medium shadow-lg shadow-red-600/20 transition-all disabled:opacity-50">
                {deleting !== null ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {showForm && <UserFormModal user={editUser} roles={roles} onClose={() => { setShowForm(false); setEditUser(null); }} />}
    </div>
  );
}

function UserFormModal({ user, roles, onClose }: { user?: any; roles: any[]; onClose: () => void }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const isEdit = !!user;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const formData = new FormData(e.currentTarget);
    const result = isEdit ? await updateUserAction(user.id, formData) : await createUserAction(formData);
    if (result.success) { onClose(); router.refresh(); } else { setError(result.error || "Error"); }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto m-4 animate-scale-in">
        <div className="sticky top-0 bg-white border-b border-slate-100 px-6 py-4 rounded-t-2xl flex items-center justify-between z-10">
          <h2 className="text-lg font-semibold text-slate-800">{isEdit ? "Edit User" : "Add User"}</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg"><X className="w-5 h-5 text-slate-400" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-600 text-sm">{error}</div>}
          <div>
            <label className="block text-sm text-slate-600 mb-1">Full Name *</label>
            <input name="fullName" defaultValue={user?.fullName} required className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-slate-600 mb-1">Username *</label>
              <input name="username" defaultValue={user?.username} required className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
            </div>
            <div>
              <label className="block text-sm text-slate-600 mb-1">Email *</label>
              <input name="email" type="email" defaultValue={user?.email} required className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
            </div>
          </div>
          <div>
            <label className="block text-sm text-slate-600 mb-1">Password {isEdit ? "(leave empty to keep)" : "*"}</label>
            <input name="password" type="password" required={!isEdit} className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-slate-600 mb-1">Role *</label>
              <select name="roleId" defaultValue={user?.roleId || ""} required className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30">
                <option value="">Select Role</option>
                {roles.map((r: any) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm text-slate-600 mb-1">Status *</label>
              <select name="status" defaultValue={user?.status || "ACTIVE"} className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30">
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button type="button" onClick={onClose} className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-sm font-medium text-slate-600">Cancel</button>
            <button type="submit" disabled={loading} className="flex items-center gap-2 px-6 py-2.5 gradient-primary text-white rounded-xl text-sm font-medium shadow-lg shadow-blue-500/20 disabled:opacity-50">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isEdit ? "Update" : "Create"} User
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
