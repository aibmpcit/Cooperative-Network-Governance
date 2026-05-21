"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { X, Loader2, Save, Search, CheckCircle2, Circle } from "lucide-react";
import { createTrainingAction, updateTrainingAction } from "./actions";

interface Props {
  training?: any;
  trainingTypes: any[];
  officers: any[];
  onClose: () => void;
}

export function TrainingFormModal({ training, trainingTypes, officers, onClose }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedAttendees, setSelectedAttendees] = useState<number[]>(
    training?.attendees?.map((a: any) => a.officerId) || []
  );
  const router = useRouter();
  const isEdit = !!training;

  const filteredOfficers = useMemo(() => {
    if (!searchTerm) return officers;
    const term = searchTerm.toLowerCase();
    return officers.filter(o => 
      o.firstName.toLowerCase().includes(term) || 
      o.lastName.toLowerCase().includes(term) ||
      (o.idNo && o.idNo.toLowerCase().includes(term))
    );
  }, [officers, searchTerm]);

  const toggleAttendee = (id: number) => {
    setSelectedAttendees(prev => 
      prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const formData = new FormData(e.currentTarget);
    
    // Add selected attendees to formData
    selectedAttendees.forEach(id => {
      formData.append("attendeeIds", id.toString());
    });

    const result = isEdit ? await updateTrainingAction(training.id, formData) : await createTrainingAction(formData);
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
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden m-4 animate-scale-in flex flex-col">
        <div className="bg-white border-b border-slate-100 px-6 py-4 flex items-center justify-between z-10">
          <h2 className="text-lg font-semibold text-slate-800">{isEdit ? "Edit Training" : "Add New Training"}</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-lg"><X className="w-5 h-5 text-slate-400" /></button>
        </div>
        
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-red-600 text-sm">{error}</div>}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Left Column: Basic Info */}
            <div className="space-y-5">
              <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Basic Information</h3>
              <div>
                <label className="block text-sm text-slate-600 mb-1">Topic *</label>
                <input name="topic" defaultValue={training?.topic} required className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
              </div>
              <div>
                <label className="block text-sm text-slate-600 mb-1">Description</label>
                <textarea name="description" rows={3} defaultValue={training?.description || ""} className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-none" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-600 mb-1">Venue</label>
                  <input name="venue" defaultValue={training?.venue || ""} className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                </div>
                <div>
                  <label className="block text-sm text-slate-600 mb-1">Training Date</label>
                  <input name="trainingDate" type="date" defaultValue={training?.trainingDate?.split("T")[0] || ""} className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm text-slate-600 mb-1">Training Type</label>
                  <select name="trainingTypeId" defaultValue={training?.trainingTypeId || ""} className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30">
                    <option value="">Select Type</option>
                    {trainingTypes.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-slate-600 mb-1">Mode</label>
                  <select name="trainingMode" defaultValue={training?.trainingMode || ""} className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30">
                    <option value="">Select Mode</option>
                    <option value="F2F">Face-to-Face</option>
                    <option value="VIRTUAL">Virtual</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm text-slate-600 mb-1">Status</label>
                  <select name="status" defaultValue={training?.status || "UPCOMING"} className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30">
                    <option value="UPCOMING">Upcoming</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-600 mb-1">Organizer</label>
                  <input name="organizer" defaultValue={training?.organizer || ""} className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                </div>
                <div>
                  <label className="block text-sm text-slate-600 mb-1">Resource Speaker</label>
                  <input name="resourceSpeaker" defaultValue={training?.resourceSpeaker || ""} className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
                </div>
              </div>
            </div>

            {/* Right Column: Attendee Selection */}
            <div className="flex flex-col h-[500px]">
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider">Attendees Selection</h3>
                <span className="text-[10px] px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full font-bold">
                  {selectedAttendees.length} SELECTED
                </span>
              </div>
              
              <div className="relative mb-3">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Search officers..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30" 
                />
              </div>

              <div className="flex-1 overflow-y-auto border border-slate-100 rounded-xl bg-slate-50/30">
                {filteredOfficers.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-slate-400 text-sm italic p-8 text-center">
                    No officers found matching your search.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {filteredOfficers.map((officer: any) => {
                      const isSelected = selectedAttendees.includes(officer.id);
                      return (
                        <button
                          key={officer.id}
                          type="button"
                          onClick={() => toggleAttendee(officer.id)}
                          className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 ${isSelected ? 'bg-blue-50/50' : ''}`}
                        >
                          <div className={isSelected ? 'text-blue-600' : 'text-slate-300'}>
                            {isSelected ? <CheckCircle2 className="w-5 h-5" /> : <Circle className="w-5 h-5" />}
                          </div>
                          <div>
                            <p className={`text-sm font-semibold ${isSelected ? 'text-blue-700' : 'text-slate-700'}`}>
                              {officer.lastName}, {officer.firstName} {officer.middleName || ""}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {officer.idNo || "No ID"} • {officer.status}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-6 border-t border-slate-100">
            <button type="button" onClick={onClose} className="px-6 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-sm font-medium text-slate-600 transition-colors">Cancel</button>
            <button type="submit" disabled={loading} className="flex items-center gap-2 px-8 py-2.5 gradient-primary text-white rounded-xl text-sm font-medium shadow-lg shadow-blue-500/20 disabled:opacity-50 transition-all hover:scale-[1.02] active:scale-[0.98]">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {isEdit ? "Update" : "Create"} Training
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
