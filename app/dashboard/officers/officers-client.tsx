"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Plus, Search, Filter, Eye, Pencil, Trash2,
  ChevronLeft, ChevronRight, UserCheck, UserX, X, Archive,
} from "lucide-react";
import { deleteOfficerAction } from "./actions";
import { OfficerFormModal } from "./officer-form-modal";
import { ExportButton } from "@/components/shared/export-button";

interface OfficersClientProps {
  officers: any[];
  total: number;
  page: number;
  totalPages: number;
  positions: any[];
  committees: any[];
  branches: any[];
  filters: any;
}

export function OfficersClient({
  officers, total, page, totalPages, positions, committees, branches, filters,
}: OfficersClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showForm, setShowForm] = useState(false);
  const [editOfficer, setEditOfficer] = useState<any>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [search, setSearch] = useState(filters.search || "");
  const [deleting, setDeleting] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const updateFilters = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) { params.set(key, value); } else { params.delete(key); }
    params.set("page", "1");
    router.push(`/dashboard/officers?${params.toString()}`);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilters("search", search);
  };

  const handleDelete = async (id: number) => {
    setDeleting(id);
    await deleteOfficerAction(id);
    setDeleting(null);
    setConfirmDeleteId(null);
    router.refresh();
  };

  const goToPage = (p: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(p));
    router.push(`/dashboard/officers?${params.toString()}`);
  };

  const exportColumns = [
    { header: "ID No.", key: "idNo" },
    { header: "Last Name", key: "lastName" },
    { header: "First Name", key: "firstName" },
    { header: "Middle Name", key: "middleName" },
    { header: "Position", key: "position" },
    { header: "Committee", key: "committee" },
    { header: "Branch", key: "branch" },
    { header: "Status", key: "status" },
  ];

  const exportData = officers.map(o => ({
    ...o,
    position: o.terms?.[0]?.position?.name || "N/A",
    committee: o.terms?.[0]?.committee?.name || "N/A",
    branch: o.terms?.[0]?.branch?.name || "N/A",
  }));

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-800">Officers List</h2>
          <p className="text-sm text-slate-500">{total} total officers</p>
        </div>
        <div className="flex items-center gap-3">
          <ExportButton
            data={exportData}
            columns={exportColumns}
            filename={`Officers_List_${new Date().toISOString().split('T')[0]}`}
            title="BMPC CNAG Officers List"
          />
          <Link
            href="/dashboard/officers/archive"
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-medium transition-all"
          >
            <Archive className="w-4 h-4" /> Archive
          </Link>
          <button
            onClick={() => { setEditOfficer(null); setShowForm(true); }}
            className="flex items-center gap-2 px-4 py-2.5 gradient-primary text-white rounded-xl text-sm font-medium shadow-lg shadow-blue-500/20 hover:shadow-blue-500/30 transition-all"
          >
            <Plus className="w-4 h-4" /> Add Officer
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <form onSubmit={handleSearch} className="flex-1 flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text" value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Search officers..." className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400"
              />
            </div>
            <button type="submit" className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-sm font-medium text-slate-600 transition-colors">Search</button>
          </form>
          <button onClick={() => setShowFilters(!showFilters)} className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${showFilters ? 'bg-blue-50 text-blue-600 border border-blue-200' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            <Filter className="w-4 h-4" /> Filters
          </button>
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 pt-4 border-t border-slate-100 animate-fade-in">
            <select value={filters.status || ""} onChange={(e) => updateFilters("status", e.target.value)} className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30">
              <option value="">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
            <select value={filters.positionId || ""} onChange={(e) => updateFilters("positionId", e.target.value)} className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30">
              <option value="">All Positions</option>
              {positions.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
            <select value={filters.committeeId || ""} onChange={(e) => updateFilters("committeeId", e.target.value)} className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30">
              <option value="">All Committees</option>
              {committees.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead>
              <tr className="bg-slate-50/80">
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap">ID No.</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Officer</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Position</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Committee</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Branch</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="text-right px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {officers.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-12 text-slate-400">No officers found</td></tr>
              ) : officers.map((officer: any) => {
                const currentTerm = officer.terms?.[0];
                return (
                  <tr key={officer.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 text-sm font-medium text-slate-600 whitespace-nowrap">{officer.idNo || "—"}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-semibold text-sm">
                          {officer.firstName[0]}{officer.lastName[0]}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-800">{officer.lastName}, {officer.firstName} {officer.middleName || ""}</p>
                          <p className="text-xs text-slate-400">{officer.civilStatus || "N/A"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-600">{currentTerm?.role || currentTerm?.position?.name || "—"}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{currentTerm?.committee?.name || "—"}</td>
                    <td className="px-6 py-4 text-sm text-slate-600">{currentTerm?.branch?.name || "—"}</td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${officer.status === "ACTIVE" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                        {officer.status === "ACTIVE" ? <UserCheck className="w-3 h-3" /> : <UserX className="w-3 h-3" />}
                        {officer.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-1">
                        <Link href={`/dashboard/officers/${officer.id}`} className="p-2 rounded-lg hover:bg-blue-50 text-slate-400 hover:text-blue-600 transition-colors"><Eye className="w-4 h-4" /></Link>
                        <button onClick={() => { setEditOfficer(officer); setShowForm(true); }} className="p-2 rounded-lg hover:bg-amber-50 text-slate-400 hover:text-amber-600 transition-colors"><Pencil className="w-4 h-4" /></button>
                        <button onClick={() => setConfirmDeleteId(officer.id)} disabled={deleting === officer.id} className="p-2 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600 transition-colors disabled:opacity-50"><Trash2 className="w-4 h-4" /></button>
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
              <h3 className="text-lg font-bold text-slate-800 mb-2">Delete Officer?</h3>
              <p className="text-sm text-slate-500 mb-6">Are you sure you want to delete this officer? This will move them to the archive.</p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setConfirmDeleteId(null)}
                  className="flex-1 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-sm font-medium transition-colors"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => handleDelete(confirmDeleteId)}
                  disabled={deleting !== null}
                  className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-medium shadow-lg shadow-red-600/20 transition-all disabled:opacity-50"
                >
                  {deleting !== null ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100">
            <p className="text-sm text-slate-500">Page {page} of {totalPages}</p>
            <div className="flex items-center gap-2">
              <button onClick={() => goToPage(page - 1)} disabled={page <= 1} className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 disabled:opacity-30 transition-colors"><ChevronLeft className="w-4 h-4" /></button>
              <button onClick={() => goToPage(page + 1)} disabled={page >= totalPages} className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 disabled:opacity-30 transition-colors"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        )}
      </div>

      {/* Form Modal */}
      {showForm && (
        <OfficerFormModal
          officer={editOfficer}
          positions={positions}
          committees={committees}
          branches={branches}
          onClose={() => { setShowForm(false); setEditOfficer(null); }}
        />
      )}
    </div>
  );
}
