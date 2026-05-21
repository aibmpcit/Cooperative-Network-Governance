"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X, Loader2, Save } from "lucide-react";
import { createOfficerAction, updateOfficerAction } from "./actions";

interface Props {
  officer?: any;
  positions: any[];
  committees: any[];
  branches: any[];
  onClose: () => void;
}

export function OfficerFormModal({ officer, positions, committees, branches, onClose }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState(officer?.status || "ACTIVE");
  const [selectedPositionId, setSelectedPositionId] = useState("");
  const router = useRouter();
  const isEdit = !!officer;

  const selectedPositionName = positions.find(p => p.id.toString() === selectedPositionId)?.name;
  const isMemberPosition = selectedPositionName?.toLowerCase().includes("member");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    const result = isEdit
      ? await updateOfficerAction(officer.id, formData)
      : await createOfficerAction(formData);

    if (result.success) {
      onClose();
      router.refresh();
    } else {
      setError(result.error || "An error occurred");
    }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto m-4 animate-scale-in">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-slate-100 px-6 py-4 rounded-t-2xl flex items-center justify-between z-10">
          <h2 className="text-lg font-semibold text-slate-800">
            {isEdit ? "Edit Officer" : "Add New Officer"}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-600 text-sm">{error}</div>
          )}

          {/* Personal Information */}
          <div>
            <h3 className="text-sm font-semibold text-slate-700 mb-3 uppercase tracking-wider">Personal Information</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm text-slate-600 mb-1">ID Number</label>
                <input name="idNo" defaultValue={officer?.idNo || ""} placeholder="e.g. BMPC-2024-001" className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-1">Contact Number</label>
                <input name="contactNo" defaultValue={officer?.contactNo || ""} placeholder="e.g. 09123456789" className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm text-slate-600 mb-1">Last Name *</label>
                <input name="lastName" defaultValue={officer?.lastName} required className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-1">First Name *</label>
                <input name="firstName" defaultValue={officer?.firstName} required className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-1">Middle Name</label>
                <input name="middleName" defaultValue={officer?.middleName || ""} className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-4">
              <div>
                <label className="block text-sm text-slate-600 mb-1">Date of Birth</label>
                <input name="dateOfBirth" type="date" defaultValue={officer?.dateOfBirth?.split("T")[0] || ""} className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-1">Civil Status</label>
                <select name="civilStatus" defaultValue={officer?.civilStatus || ""} className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30">
                  <option value="">Select</option>
                  <option value="Single">Single</option>
                  <option value="Married">Married</option>
                  <option value="Widowed">Widowed</option>
                  <option value="Separated">Separated</option>
                </select>
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-1">Spouse</label>
                <input name="spouse" defaultValue={officer?.spouse || ""} className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
              </div>
            </div>
            <div className="mt-4">
              <label className="block text-sm text-slate-600 mb-1">Address</label>
              <textarea name="address" rows={2} defaultValue={officer?.address || ""} className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-none" />
            </div>
          </div>

          {/* Organizational Information (only for new officers) */}
          {!isEdit && (
            <div>
              <h3 className="text-sm font-semibold text-slate-700 mb-3 uppercase tracking-wider">Organizational Information</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm text-slate-600 mb-1">Position</label>
                  <select 
                    name="positionId" 
                    value={selectedPositionId}
                    onChange={(e) => setSelectedPositionId(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  >
                    <option value="">Select Position</option>
                    {positions.map((p: any) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                </div>
                {isMemberPosition && (
                  <div>
                    <label className="block text-sm text-slate-600 mb-1">Member Type</label>
                    <select name="role" className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30">
                      <option value="">Select Type</option>
                      <option value="Member - GAD">Member - GAD</option>
                      <option value="Member - Agriculture">Member - Agriculture</option>
                      <option value="Member - Youth">Member - Youth</option>
                      <option value="Member - Delinquency">Member - Delinquency</option>
                      <option value="Member - Finance and Investments">Member - Finance and Investments</option>
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-sm text-slate-600 mb-1">Committee</label>
                  <select name="committeeId" className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30">
                    <option value="">Select Committee</option>
                    {committees.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-slate-600 mb-1">Branch</label>
                  <select name="branchId" className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30">
                    <option value="">Select Branch</option>
                    {branches.map((b: any) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                <div>
                  <label className="block text-sm text-slate-600 mb-1">Term Start</label>
                  <input name="termStart" type="date" className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                </div>
              </div>
            </div>
          )}

          {/* Term Info (only for editing officers) */}
          {isEdit && officer?.terms?.[0] && (
            <div>
              <h3 className="text-sm font-semibold text-slate-700 mb-3 uppercase tracking-wider">Term Information</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {officer.terms[0].position?.name?.toLowerCase().includes("member") && (
                  <div>
                    <label className="block text-sm text-slate-600 mb-1">Member Type</label>
                    <select name="role" defaultValue={officer.terms[0].role || ""} className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30">
                      <option value="">Select Type</option>
                      <option value="Member - GAD">Member - GAD</option>
                      <option value="Member - Agriculture">Member - Agriculture</option>
                      <option value="Member - Youth">Member - Youth</option>
                      <option value="Member - Delinquency">Member - Delinquency</option>
                      <option value="Member - Finance and Investments">Member - Finance and Investments</option>
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-sm text-slate-600 mb-1">Term End Date</label>
                  <input name="termEnd" type="date" defaultValue={officer.terms[0].termEnd?.split("T")[0] || ""} className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                  <p className="text-xs text-slate-400 mt-1">Specify when the current term ends.</p>
                </div>
              </div>
            </div>
          )}

          {/* Status */}
          <div>
            <h3 className="text-sm font-semibold text-slate-700 mb-3 uppercase tracking-wider">Status</h3>
            <select name="status" value={status} onChange={(e) => setStatus(e.target.value)} className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30">
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
            {status === "INACTIVE" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 animate-fade-in">
                <div>
                  <label className="block text-sm text-slate-600 mb-1">End of Term Date *</label>
                  <input name="inactiveDate" type="date" required defaultValue={officer?.inactiveDate?.split("T")[0] || ""} className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                </div>
                <div>
                  <label className="block text-sm text-slate-600 mb-1">Reason *</label>
                  <input name="inactiveReason" required defaultValue={officer?.inactiveReason || ""} className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                </div>
              </div>
            )}
          </div>

          {/* Submit */}
          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button type="button" onClick={onClose} className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-sm font-medium text-slate-600 transition-colors">Cancel</button>
            <button type="submit" disabled={loading} className="flex items-center gap-2 px-6 py-2.5 gradient-primary text-white rounded-xl text-sm font-medium shadow-lg shadow-blue-500/20 disabled:opacity-50 transition-all">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isEdit ? "Update" : "Create"} Officer
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
