import { getTrainingById } from "@/services/training.service";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Calendar, MapPin, User, Monitor, Building2, Mic } from "lucide-react";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface PageProps { params: Promise<{ id: string }>; }

const statusColors: Record<string, string> = {
  UPCOMING: "bg-blue-100 text-blue-700",
  COMPLETED: "bg-emerald-100 text-emerald-700",
  CANCELLED: "bg-red-100 text-red-700",
};

export default async function TrainingDetailPage({ params }: PageProps) {
  const { id } = await params;
  const training = await getTrainingById(Number(id));
  if (!training) notFound();

  return (
    <div className="space-y-6 animate-fade-in">
      <Link href="/dashboard/trainings" className="inline-flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft className="w-4 h-4" /> Back to Trainings
      </Link>

      {/* Header */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-6">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-xl font-bold text-slate-800">{training.topic}</h1>
            <p className="text-sm text-slate-500 mt-1">{training.description || "No description"}</p>
          </div>
          <span className={`px-3 py-1.5 rounded-full text-sm font-medium ${statusColors[training.status]}`}>{training.status}</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="flex items-center gap-2 text-sm text-slate-600"><Calendar className="w-4 h-4 text-blue-500" />{formatDate(training.trainingDate)}</div>
          <div className="flex items-center gap-2 text-sm text-slate-600"><MapPin className="w-4 h-4 text-emerald-500" />{training.venue || "TBD"}</div>
          <div className="flex items-center gap-2 text-sm text-slate-600"><Building2 className="w-4 h-4 text-amber-500" />{training.organizer || "N/A"}</div>
          <div className="flex items-center gap-2 text-sm text-slate-600"><Mic className="w-4 h-4 text-purple-500" />{training.resourceSpeaker || "N/A"}</div>
        </div>
      </div>

      {/* Attendees */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-6">
        <h3 className="text-base font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <User className="w-5 h-5 text-blue-500" /> Attendees ({training.attendees.length})
        </h3>
        {training.attendees.length === 0 ? (
          <p className="text-sm text-slate-400 py-4 text-center">No attendees recorded</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {training.attendees.map((a: any) => (
              <div key={a.id} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-xs font-semibold">
                    {a.officer.firstName[0]}{a.officer.lastName[0]}
                  </div>
                  <span className="text-sm text-slate-700">{a.officer.lastName}, {a.officer.firstName}</span>
                </div>
                <span className="text-xs text-slate-400">{formatDate(a.attendedAt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
