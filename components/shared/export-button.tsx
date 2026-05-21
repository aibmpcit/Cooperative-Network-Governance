"use client";

import { useState, useRef, useEffect } from "react";
import { Download, FileText, Table as TableIcon, FileSpreadsheet, ChevronDown } from "lucide-react";
import { exportToCSV, exportToExcel, exportToPDF, ExportColumn } from "@/lib/export-utils";

interface ExportButtonProps {
  data: any[];
  columns: ExportColumn[];
  filename: string;
  title: string;
}

export function ExportButton({ data, columns, filename, title }: ExportButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 transition-all shadow-sm"
      >
        <Download className="w-4 h-4" />
        Export
        <ChevronDown className={`w-4 h-4 transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden animate-scale-in origin-top-right">
          <div className="p-1">
            <button
              type="button"
              onClick={() => { exportToPDF(data, columns, title, filename); setIsOpen(false); }}
              className="flex items-center gap-3 w-full px-3 py-2.5 text-sm text-slate-600 hover:bg-blue-50 hover:text-blue-600 transition-colors rounded-xl text-left"
            >
              <FileText className="w-4 h-4" />
              Export as PDF
            </button>
            <button
              type="button"
              onClick={() => { exportToExcel(data, columns, filename); setIsOpen(false); }}
              className="flex items-center gap-3 w-full px-3 py-2.5 text-sm text-slate-600 hover:bg-emerald-50 hover:text-emerald-600 transition-colors rounded-xl text-left"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Export as Excel
            </button>
            <button
              type="button"
              onClick={() => { exportToCSV(data, columns, filename); setIsOpen(false); }}
              className="flex items-center gap-3 w-full px-3 py-2.5 text-sm text-slate-600 hover:bg-amber-50 hover:text-amber-600 transition-colors rounded-xl text-left"
            >
              <TableIcon className="w-4 h-4" />
              Export as CSV
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
