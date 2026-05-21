"use client";

import { useState } from "react";
import { 
  FileBarChart, History, Users, GraduationCap, 
  Loader2
} from "lucide-react";
import { 
  getHistoricalOfficersReport, 
  getCommitteeHistoryReport, 
  getOfficerStatusReport, 
  getTrainingAttendanceReport 
} from "./actions";
import { exportToPDF, exportToExcel, exportToCSV } from "@/lib/export-utils";

interface ReportCardProps {
  title: string;
  description: string;
  icon: React.ElementType;
  color: string;
  onGenerate: (format: 'PDF' | 'EXCEL' | 'CSV') => void;
  loading: boolean;
}

function ReportCard({ title, description, icon: Icon, color, onGenerate, loading }: ReportCardProps) {
  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-6 flex flex-col hover:shadow-md transition-shadow group">
      <div className={`w-12 h-12 rounded-xl ${color} flex items-center justify-center mb-4 text-white shadow-lg`}>
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-lg font-semibold text-slate-800 mb-2">{title}</h3>
      <p className="text-sm text-slate-500 mb-6 flex-1">{description}</p>
      
      <div className="flex gap-2 pt-4 border-t border-slate-100">
        <button
          disabled={loading}
          onClick={() => onGenerate('PDF')}
          className="flex-1 px-3 py-2 bg-slate-50 hover:bg-blue-50 text-slate-600 hover:text-blue-600 rounded-lg text-xs font-medium transition-colors border border-slate-200 hover:border-blue-200 disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-3 h-3 animate-spin mx-auto" /> : "PDF"}
        </button>
        <button
          disabled={loading}
          onClick={() => onGenerate('EXCEL')}
          className="flex-1 px-3 py-2 bg-slate-50 hover:bg-emerald-50 text-slate-600 hover:text-emerald-600 rounded-lg text-xs font-medium transition-colors border border-slate-200 hover:border-emerald-200 disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-3 h-3 animate-spin mx-auto" /> : "Excel"}
        </button>
        <button
          disabled={loading}
          onClick={() => onGenerate('CSV')}
          className="flex-1 px-3 py-2 bg-slate-50 hover:bg-amber-50 text-slate-600 hover:text-amber-600 rounded-lg text-xs font-medium transition-colors border border-slate-200 hover:border-amber-200 disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-3 h-3 animate-spin mx-auto" /> : "CSV"}
        </button>
      </div>
    </div>
  );
}

export function ReportsClient() {
  const [loadingReport, setLoadingReport] = useState<string | null>(null);

  const generateReport = async (type: string, format: 'PDF' | 'EXCEL' | 'CSV') => {
    setLoadingReport(type);
    try {
      let data: any[] = [];
      let columns: any[] = [];
      let title = "";
      let filename = "";

      switch (type) {
        case 'historical':
          data = await getHistoricalOfficersReport();
          columns = [
            { header: "Name", key: "name" },
            { header: "Position", key: "position" },
            { header: "Committee", key: "committee" },
            { header: "Branch", key: "branch" },
            { header: "Start", key: "termStart" },
            { header: "End", key: "termEnd" },
            { header: "Status", key: "status" },
          ];
          title = "Historical Officers Report";
          filename = "Historical_Officers";
          break;
        case 'committee':
          data = await getCommitteeHistoryReport();
          columns = [
            { header: "Committee", key: "committee" },
            { header: "Officer Name", key: "name" },
            { header: "Position", key: "position" },
            { header: "Term", key: "term" },
            { header: "Specific Role", key: "role" },
          ];
          title = "Committee History Report";
          filename = "Committee_History";
          break;
        case 'status':
          data = await getOfficerStatusReport();
          columns = [
            { header: "Name", key: "name" },
            { header: "Current Status", key: "status" },
            { header: "Position", key: "position" },
            { header: "Committee", key: "committee" },
            { header: "Reason (If Inactive)", key: "inactiveReason" },
            { header: "End Date", key: "inactiveDate" },
          ];
          title = "Active vs Inactive Officers Report";
          filename = "Officer_Status_Report";
          break;
        case 'training':
          data = await getTrainingAttendanceReport();
          columns = [
            { header: "Training Topic", key: "topic" },
            { header: "Type", key: "type" },
            { header: "Date", key: "date" },
            { header: "Attendee Name", key: "attendee" },
            { header: "Status", key: "status" },
          ];
          title = "Training Attendance Summary Report";
          filename = "Training_Attendance_Summary";
          break;
      }

      const timestamp = new Date().toISOString().split('T')[0];
      const fullFilename = `${filename}_${timestamp}`;

      if (format === 'PDF') exportToPDF(data, columns, title, fullFilename);
      else if (format === 'EXCEL') exportToExcel(data, columns, fullFilename);
      else exportToCSV(data, columns, fullFilename);

    } catch (error) {
      console.error("Failed to generate report:", error);
    } finally {
      setLoadingReport(null);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div>
        <h2 className="text-2xl font-bold text-slate-800">System Reports</h2>
        <p className="text-slate-500 mt-1">Generate and export governance and management reports in multiple formats.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <ReportCard
          title="Historical Officers"
          description="Complete record of all officers, their previous terms, positions, and committee assignments from past to present."
          icon={History}
          color="bg-blue-600"
          onGenerate={(f) => generateReport('historical', f)}
          loading={loadingReport === 'historical'}
        />
        <ReportCard
          title="Committee History"
          description="Institutional history of all committees, showing historical leadership and membership transitions over time."
          icon={FileBarChart}
          color="bg-purple-600"
          onGenerate={(f) => generateReport('committee', f)}
          loading={loadingReport === 'committee'}
        />
        <ReportCard
          title="Active vs Inactive Officers"
          description="Current status report of all officers, including reasons for inactivity and end-of-term statistics."
          icon={Users}
          color="bg-emerald-600"
          onGenerate={(f) => generateReport('status', f)}
          loading={loadingReport === 'status'}
        />
        <ReportCard
          title="Training Attendance"
          description="Comprehensive summary of all trainings, topics, and participation records across the organization."
          icon={GraduationCap}
          color="bg-amber-600"
          onGenerate={(f) => generateReport('training', f)}
          loading={loadingReport === 'training'}
        />
      </div>
    </div>
  );
}
