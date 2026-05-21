"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Plus, Search, Filter, Eye, Pencil, Trash2, ChevronLeft, ChevronRight, Calendar, MapPin, Users, Archive } from "lucide-react";
import { deleteTrainingAction } from "./actions";
import { TrainingFormModal } from "./training-form-modal";
import { formatDate } from "@/lib/utils";
import { ExportButton } from "@/components/shared/export-button";

interface Props {
  officers?: any[];
  trainings: any[];
  total: number;
  page: number;
  totalPages: number;
  trainingTypes: any[];
  filters: any;
}

const statusColors: Record<string, string> = {
  UPCOMING: "bg-blue-100 text-blue-700",
  COMPLETED: "bg-emerald-100 text-emerald-700",
  CANCELLED: "bg-red-100 text-red-700",
};

export function TrainingsClient({ trainings, total, page, totalPages, trainingTypes, officers, filters }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showForm, setShowForm] = useState(false);
  const [editTraining, setEditTraining] = useState<any>(null);
  const [search, setSearch] = useState(filters.search || "");
  const [deleting, setDeleting] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const updateFilters = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) { params.set(key, value); } else { params.delete(key); }
    params.set("page", "1");
    router.push(`/dashboard/trainings?${params.toString()}`);
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilters("search", search);
  };

  const handleDelete = async (id: number) => {
    setDeleting(id);
    await deleteTrainingAction(id);
    setDeleting(null);
    setConfirmDeleteId(null);
    router.refresh();
  };

  const goToPage = (p: number) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("page", String(p));
    router.push(`/dashboard/trainings?${params.toString()}`);
  };

  const exportColumns = [
    { header: "Topic", key: "topic" },
    { header: "Type", key: "type" },
    { header: "Date", key: "date" },
    { header: "Venue", key: "venue" },
    { header: "Mode", key: "mode" },
    { header: "Attendees", key: "attendeesCount" },
    { header: "Status", key: "status" },
  ];

  const exportData = trainings.map(t => ({
    ...t,
    type: t.trainingType?.name || "N/A",
    date: t.trainingDate ? new Date(t.trainingDate).toLocaleDateString() : "TBD",
    mode: t.trainingMode === "F2F" ? "Face-to-Face" : t.trainingMode === "VIRTUAL" ? "Virtual" : "N/A",
    attendeesCount: t._count?.attendees || 0,
  }));

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-800">Trainings List</h2>
          <p className="text-sm text-slate-500">{total} total trainings</p>
        </div>
        <div className="flex items-center gap-3">
          <ExportButton
            data={exportData}
            columns={exportColumns}
            filename={`Trainings_List_${new Date().toISOString().split('T')[0]}`}
            title="BMPC CNAG Trainings List"
          />
          <Link
            href="/dashboard/trainings/archive"
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-medium transition-all"
          >
            <Archive className="w-4 h-4" /> Archive
          </Link>
          <button onClick={() => { setEditTraining(null); setShowForm(true); }} className="flex items-center gap-2 px-4 py-2.5 gradient-primary text-white rounded-xl text-sm font-medium shadow-lg shadow-blue-500/20 hover:shadow-blue-500/30 transition-all">
            <Plus className="w-4 h-4" /> Add Training
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <form onSubmit={handleSearch} className="flex-1 flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search trainings..." className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
            </div>
            <button type="submit" className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-sm font-medium text-slate-600 transition-colors">Search</button>
          </form>
          <select value={filters.status || ""} onChange={(e) => updateFilters("status", e.target.value)} className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30">
            <option value="">All Status</option>
            <option value="UPCOMING">Upcoming</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {trainings.length === 0 ? (
          <div className="col-span-full text-center py-16 text-slate-400 bg-white rounded-2xl border border-slate-200/60">No trainings found</div>
        ) : trainings.map((t: any) => (
          <div key={t.id} className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-5 hover:shadow-md transition-shadow group">
            <div className="flex items-start justify-between mb-3">
              <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusColors[t.status] || "bg-slate-100 text-slate-600"}`}>{t.status}</span>
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <Link href={`/dashboard/trainings/${t.id}`} className="p-1.5 rounded-lg hover:bg-blue-50 text-slate-400 hover:text-blue-600"><Eye className="w-3.5 h-3.5" /></Link>
                <button onClick={() => { setEditTraining(t); setShowForm(true); }} className="p-1.5 rounded-lg hover:bg-amber-50 text-slate-400 hover:text-amber-600"><Pencil className="w-3.5 h-3.5" /></button>
                <button onClick={() => setConfirmDeleteId(t.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-600"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
            <h3 className="font-semibold text-slate-800 text-sm mb-2 line-clamp-2">{t.topic}</h3>
            <div className="space-y-1.5 text-xs text-slate-500">
              <div className="flex items-center gap-1.5"><Calendar className="w-3.5 h-3.5" />{formatDate(t.trainingDate)}</div>
              <div className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" />{t.venue || "TBD"}</div>
              <div className="flex items-center gap-1.5"><Users className="w-3.5 h-3.5" />{t._count?.attendees || 0} attendees</div>
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
              <span>{t.trainingType?.name || "N/A"}</span>
              <span>{t.trainingMode === "F2F" ? "Face-to-Face" : t.trainingMode === "VIRTUAL" ? "Virtual" : "N/A"}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Delete Confirmation Modal */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setConfirmDeleteId(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-scale-in">
            <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center text-red-600 mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">Delete Training?</h3>
            <p className="text-sm text-slate-500 mb-6">Are you sure you want to delete this training? This will move it to the archive.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDeleteId(null)} className="flex-1 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-sm font-medium transition-colors">Cancel</button>
              <button onClick={() => handleDelete(confirmDeleteId)} disabled={deleting !== null} className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-medium shadow-lg shadow-red-600/20 transition-all disabled:opacity-50">
                {deleting !== null ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-500">Page {page} of {totalPages}</p>
          <div className="flex gap-2">
            <button onClick={() => goToPage(page - 1)} disabled={page <= 1} className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 disabled:opacity-30"><ChevronLeft className="w-4 h-4" /></button>
            <button onClick={() => goToPage(page + 1)} disabled={page >= totalPages} className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
          </div>
        </div>
      )}

      {showForm && (
        <TrainingFormModal 
          training={editTraining} 
          trainingTypes={trainingTypes} 
          officers={officers}
          onClose={() => { setShowForm(false); setEditTraining(null); }} 
        />
      )}
    </div>
  );
}
