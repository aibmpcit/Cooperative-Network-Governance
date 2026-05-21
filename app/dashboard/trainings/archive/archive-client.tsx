"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, RefreshCw, Trash2, Calendar, MapPin } from "lucide-react";
import { restoreTrainingAction, hardDeleteTrainingAction } from "../actions";
import { formatDate } from "@/lib/utils";

interface ArchiveClientProps {
  trainings: any[];
}

export function ArchiveClient({ trainings }: ArchiveClientProps) {
  const router = useRouter();
  const [isProcessing, setIsProcessing] = useState<number | null>(null);
  const [confirmRestoreId, setConfirmRestoreId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const handleRestore = async (id: number) => {
    setIsProcessing(id);
    await restoreTrainingAction(id);
    setIsProcessing(null);
    setConfirmRestoreId(null);
    router.refresh();
  };

  const handleHardDelete = async (id: number) => {
    setIsProcessing(id);
    await hardDeleteTrainingAction(id);
    setIsProcessing(null);
    setConfirmDeleteId(null);
    router.refresh();
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/dashboard/trainings" className="p-2 -ml-2 rounded-xl hover:bg-slate-100 text-slate-500 transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h2 className="text-xl font-bold text-slate-800">Archived Trainings</h2>
            <p className="text-sm text-slate-500">Restore or permanently delete removed trainings</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead>
              <tr className="bg-slate-50/80">
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Training</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Deleted Date</th>
                <th className="text-right px-6 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {trainings.length === 0 ? (
                <tr><td colSpan={3} className="text-center py-12 text-slate-400">No archived trainings found</td></tr>
              ) : trainings.map((training: any) => (
                <tr key={training.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <p className="text-sm font-medium text-slate-800">{training.topic}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                      <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{training.trainingDate ? formatDate(training.trainingDate) : "TBD"}</span>
                      <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{training.venue || "TBD"}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">
                    {formatDate(training.deletedAt)}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={() => setConfirmRestoreId(training.id)} 
                        disabled={isProcessing === training.id}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors disabled:opacity-50"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> Restore
                      </button>
                      <button 
                        onClick={() => setConfirmDeleteId(training.id)} 
                        disabled={isProcessing === training.id}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete Permanent
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Restore Confirmation Modal */}
      {confirmRestoreId && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setConfirmRestoreId(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-scale-in">
            <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600 mb-4">
              <RefreshCw className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">Restore Training?</h3>
            <p className="text-sm text-slate-500 mb-6">Are you sure you want to restore this training to the active list?</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmRestoreId(null)} className="flex-1 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-sm font-medium transition-colors">Cancel</button>
              <button onClick={() => handleRestore(confirmRestoreId)} disabled={isProcessing !== null} className="flex-1 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-sm font-medium shadow-lg shadow-emerald-600/20 transition-all disabled:opacity-50">
                {isProcessing !== null ? "Processing..." : "Restore"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hard Delete Confirmation Modal */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setConfirmDeleteId(null)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-scale-in">
            <div className="w-12 h-12 bg-red-100 rounded-xl flex items-center justify-center text-red-600 mb-4">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-slate-800 mb-2">Delete Permanently?</h3>
            <p className="text-sm text-red-600 font-medium mb-1">WARNING: This action cannot be undone.</p>
            <p className="text-sm text-slate-500 mb-6">This will permanently delete the training and all associated attendee records.</p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDeleteId(null)} className="flex-1 px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-sm font-medium transition-colors">Cancel</button>
              <button onClick={() => handleHardDelete(confirmDeleteId)} disabled={isProcessing !== null} className="flex-1 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-medium shadow-lg shadow-red-600/20 transition-all disabled:opacity-50">
                {isProcessing !== null ? "Deleting..." : "Delete Permanent"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
