"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, ToggleLeft, ToggleRight, Loader2, X, Save, Trash2 } from "lucide-react";
import { createReferenceAction, updateReferenceAction, toggleReferenceStatusAction, deleteReferenceAction } from "./actions";

type TabKey = "positions" | "committees" | "branches" | "trainingTypes";
type RefTable = "position" | "committee" | "branch" | "trainingType";

const tabs: { key: TabKey; label: string; table: RefTable }[] = [
  { key: "positions", label: "Positions", table: "position" },
  { key: "committees", label: "Committees", table: "committee" },
  { key: "branches", label: "Branches", table: "branch" },
  { key: "trainingTypes", label: "Training Types", table: "trainingType" },
];

interface Props { positions: any[]; committees: any[]; branches: any[]; trainingTypes: any[]; }

export function ReferenceDataClient({ positions, committees, branches, trainingTypes }: Props) {
  const [activeTab, setActiveTab] = useState<TabKey>("positions");
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<any>(null);
  const [deleteItem, setDeleteItem] = useState<any>(null);
  const router = useRouter();

  const dataMap: Record<TabKey, any[]> = { positions, committees, branches, trainingTypes };
  const currentTab = tabs.find((t) => t.key === activeTab)!;
  const items = dataMap[activeTab];

  const handleToggle = async (id: number, currentStatus: string) => {
    const newStatus = currentStatus === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    await toggleReferenceStatusAction(currentTab.table, id, newStatus as any);
    router.refresh();
  };

  const confirmDelete = async (id: number) => {
    const result = await deleteReferenceAction(currentTab.table, id);
    if (result.success) {
      router.refresh();
    }
    return result;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)} className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${activeTab === tab.key ? "gradient-primary text-white shadow-lg shadow-blue-500/20" : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"}`}>
            {tab.label} ({dataMap[tab.key].length})
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h3 className="text-base font-semibold text-slate-800">{currentTab.label}</h3>
          <button onClick={() => { setEditItem(null); setShowForm(true); }} className="flex items-center gap-2 px-3 py-2 gradient-primary text-white rounded-lg text-sm font-medium">
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>
        <table className="w-full data-table">
          <thead>
            <tr className="bg-slate-50/80">
              <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Name</th>
              {activeTab === "committees" && <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Description</th>}
              {activeTab === "branches" && <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Location</th>}
              <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Status</th>
              <th className="text-right px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((item: any) => (
              <tr key={item.id} className="hover:bg-slate-50/50">
                <td className="px-6 py-3 text-sm font-medium text-slate-700">{item.name}</td>
                {activeTab === "committees" && <td className="px-6 py-3 text-sm text-slate-500">{item.description || "—"}</td>}
                {activeTab === "branches" && <td className="px-6 py-3 text-sm text-slate-500">{item.location || "—"}</td>}
                <td className="px-6 py-3">
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${item.status === "ACTIVE" ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{item.status}</span>
                </td>
                <td className="px-6 py-3">
                  <div className="flex items-center justify-end gap-1">
                    <button onClick={() => { setEditItem(item); setShowForm(true); }} className="p-2 rounded-lg hover:bg-amber-50 text-slate-400 hover:text-amber-600" title="Edit">
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleToggle(item.id, item.status)} className="p-2 rounded-lg hover:bg-blue-50 text-slate-400 hover:text-blue-600" title={item.status === "ACTIVE" ? "Deactivate" : "Activate"}>
                      {item.status === "ACTIVE" ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                    </button>
                    <button onClick={() => setDeleteItem(item)} className="p-2 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600" title="Delete">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && (
        <RefFormModal table={currentTab.table} tabKey={activeTab} item={editItem} onClose={() => { setShowForm(false); setEditItem(null); }} />
      )}

      {deleteItem && (
        <ConfirmDeleteModal 
          table={currentTab.table} 
          item={deleteItem} 
          onClose={() => setDeleteItem(null)} 
          onConfirm={confirmDelete} 
        />
      )}
    </div>
  );
}

function RefFormModal({ table, tabKey, item, onClose }: { table: RefTable; tabKey: TabKey; item?: any; onClose: () => void }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const isEdit = !!item;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const formData = new FormData(e.currentTarget);
    const result = isEdit ? await updateReferenceAction(table, item.id, formData) : await createReferenceAction(table, formData);
    if (result.success) { onClose(); router.refresh(); } else { setError(result.error || "Error"); }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md m-4 animate-scale-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="text-lg font-semibold text-slate-800">{isEdit ? "Edit" : "Add"} {table}</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg"><X className="w-5 h-5 text-slate-400" /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-600 text-sm">{error}</div>}
          <div>
            <label className="block text-sm text-slate-600 mb-1">Name *</label>
            <input name="name" defaultValue={item?.name} required className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
          </div>
          {tabKey === "committees" && (
            <div>
              <label className="block text-sm text-slate-600 mb-1">Description</label>
              <textarea name="description" rows={2} defaultValue={item?.description || ""} className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-none" />
            </div>
          )}
          {tabKey === "branches" && (
            <div>
              <label className="block text-sm text-slate-600 mb-1">Location</label>
              <input name="location" defaultValue={item?.location || ""} className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
            </div>
          )}
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button type="button" onClick={onClose} className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-sm font-medium text-slate-600">Cancel</button>
            <button type="submit" disabled={loading} className="flex items-center gap-2 px-6 py-2.5 gradient-primary text-white rounded-xl text-sm font-medium shadow-lg shadow-blue-500/20 disabled:opacity-50">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isEdit ? "Update" : "Create"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ConfirmDeleteModal({ table, item, onClose, onConfirm }: { table: RefTable; item: any; onClose: () => void; onConfirm: (id: number) => Promise<{ success: boolean; error?: string }> }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleConfirm = async () => {
    setLoading(true);
    setError("");
    const result = await onConfirm(item.id);
    if (result.success) {
      onClose();
    } else {
      setError(result.error || "Failed to delete item.");
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm m-4 animate-scale-in p-6 text-center">
        <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
          <Trash2 className="w-6 h-6 text-red-600" />
        </div>
        <h3 className="text-lg font-semibold text-slate-800 mb-2 capitalize">Delete {table}</h3>
        <p className="text-sm text-slate-600 mb-6">
          Are you sure you want to delete <span className="font-semibold text-slate-800">"{item.name}"</span>? This action cannot be undone.
        </p>
        
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-600 text-sm mb-6 text-left">
            {error}
          </div>
        )}

        <div className="flex gap-3">
          <button onClick={onClose} disabled={loading} className="flex-1 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-sm font-medium text-slate-700 transition-colors">
            Cancel
          </button>
          <button onClick={handleConfirm} disabled={loading} className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-medium transition-colors disabled:opacity-50 shadow-lg shadow-red-500/20">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}
