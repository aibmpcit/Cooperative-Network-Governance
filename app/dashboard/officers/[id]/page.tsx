import { getOfficerById } from "@/services/officer.service";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, User, Calendar, MapPin, Heart, GraduationCap,
  Briefcase, Clock, UserCheck, UserX,
} from "lucide-react";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function OfficerDetailPage({ params }: PageProps) {
  const { id } = await params;
  const officer = await getOfficerById(Number(id));

  if (!officer) notFound();

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Back */}
      <Link href="/dashboard/officers" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Officers
      </Link>

      {/* Profile Header */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 overflow-hidden">
        <div className="h-32 gradient-primary relative">
          <div className="absolute bottom-0 left-6 translate-y-1/2">
            <div className="w-20 h-20 rounded-2xl bg-white shadow-lg flex items-center justify-center text-2xl font-bold text-blue-600 border-4 border-white">
              {officer.firstName[0]}{officer.lastName[0]}
            </div>
          </div>
        </div>
        <div className="pt-14 pb-6 px-6">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-xl font-bold text-slate-800">
                {officer.lastName}, {officer.firstName} {officer.middleName || ""}
              </h1>
              <p className="text-sm text-slate-500 mt-1">
                {officer.terms[0]?.role || officer.terms[0]?.position?.name || "No current position"}
              </p>
            </div>
            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium ${officer.status === "ACTIVE" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
              {officer.status === "ACTIVE" ? <UserCheck className="w-4 h-4" /> : <UserX className="w-4 h-4" />}
              {officer.status}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Personal Info */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-6">
          <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
            <User className="w-4 h-4 text-blue-500" /> Personal Information
          </h3>
          <div className="space-y-3">
            <InfoRow label="ID Number" value={officer.idNo || "N/A"} />
            <InfoRow label="Contact Number" value={officer.contactNo || "N/A"} />
            <InfoRow label="Date of Birth" value={formatDate(officer.dateOfBirth)} />
            <InfoRow label="Civil Status" value={officer.civilStatus || "N/A"} />
            <InfoRow label="Address" value={officer.address || "N/A"} />
            {officer.spouse && <InfoRow label="Spouse" value={officer.spouse} />}
          </div>
        </div>

        {/* Dependents */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-6">
          <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
            <Heart className="w-4 h-4 text-rose-500" /> Dependents ({officer.dependents.length})
          </h3>
          {officer.dependents.length === 0 ? (
            <p className="text-sm text-slate-400">No dependents recorded</p>
          ) : (
            <div className="space-y-2">
              {officer.dependents.map((d: any) => (
                <div key={d.id} className="flex justify-between py-2 border-b border-slate-50 last:border-0">
                  <span className="text-sm text-slate-700">{d.name}</span>
                  <span className="text-xs text-slate-400">{d.relationship}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Education */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-6">
          <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
            <GraduationCap className="w-4 h-4 text-amber-500" /> Education ({officer.education.length})
          </h3>
          {officer.education.length === 0 ? (
            <p className="text-sm text-slate-400">No education records</p>
          ) : (
            <div className="space-y-2">
              {officer.education.map((e: any) => (
                <div key={e.id} className="py-2 border-b border-slate-50 last:border-0">
                  <p className="text-sm font-medium text-slate-700">{e.attainment}</p>
                  <p className="text-xs text-slate-400">{e.institution || ""} {e.yearGraduated ? `(${e.yearGraduated})` : ""}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Terms & Position History */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-6">
        <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
          <Briefcase className="w-4 h-4 text-purple-500" /> Terms & Position History
        </h3>
        {officer.terms.length === 0 ? (
          <p className="text-sm text-slate-400">No terms recorded</p>
        ) : (
          <div className="space-y-4">
            {officer.terms.map((term: any, i: number) => (
              <div key={term.id} className={`relative pl-6 pb-4 ${i < officer.terms.length - 1 ? 'border-l-2 border-slate-200' : ''}`}>
                <div className={`absolute left-0 top-0 w-3 h-3 rounded-full -translate-x-[7px] ${term.isCurrent ? 'bg-blue-500 ring-4 ring-blue-100' : 'bg-slate-300'}`} />
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-800">{term.position?.name || "N/A"} — {term.committee?.name || "N/A"}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{term.branch?.name || ""} {term.unit ? `• ${term.unit}` : ""}</p>
                    {term.role && <p className="text-xs text-blue-600 mt-0.5">{term.role}</p>}
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-500">{formatDate(term.termStart)} — {formatDate(term.termEnd)}</p>
                    {term.isCurrent && <span className="text-[10px] px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full font-medium">Current</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Training History */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-6">
        <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-2">
          <Clock className="w-4 h-4 text-cyan-500" /> Training History ({officer.trainingAttendance.length})
        </h3>
        {officer.trainingAttendance.length === 0 ? (
          <p className="text-sm text-slate-400">No training attendance records</p>
        ) : (
          <div className="space-y-2">
            {officer.trainingAttendance.map((ta: any) => (
              <div key={ta.id} className="flex items-center justify-between py-2 border-b border-slate-50 last:border-0">
                <div>
                  <p className="text-sm font-medium text-slate-700">{ta.training.topic}</p>
                  <p className="text-xs text-slate-400">{ta.training.trainingType?.name || ""} • {formatDate(ta.training.trainingDate)}</p>
                </div>
                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${ta.training.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}`}>{ta.training.status}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between py-1.5 border-b border-slate-50 last:border-0">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="text-sm text-slate-700 font-medium text-right max-w-[60%]">{value}</span>
    </div>
  );
}
