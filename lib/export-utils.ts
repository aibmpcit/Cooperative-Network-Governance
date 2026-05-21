import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export interface ExportColumn {
  header: string;
  key: string;
}

/**
 * Export data to CSV format
 */
export function exportToCSV(data: any[], columns: ExportColumn[], filename: string) {
  const ws = XLSX.utils.json_to_sheet(data.map(item => {
    const row: any = {};
    columns.forEach(col => {
      row[col.header] = item[col.key] ?? '';
    });
    return row;
  }));
  const csv = XLSX.utils.sheet_to_csv(ws);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `${filename}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Export data to Excel (.xlsx) format
 */
export function exportToExcel(data: any[], columns: ExportColumn[], filename: string) {
  const ws = XLSX.utils.json_to_sheet(data.map(item => {
    const row: any = {};
    columns.forEach(col => {
      row[col.header] = item[col.key] ?? '';
    });
    return row;
  }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Data');
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

/**
 * Export data to PDF format with professional styling
 */
export function exportToPDF(data: any[], columns: ExportColumn[], title: string, filename: string) {
  const doc = new jsPDF('p', 'mm', 'a4');
  
  // Professional Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(30, 41, 59); // Slate-800
  doc.text('BMPC CNAG', 14, 20);
  
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.setTextColor(71, 85, 105); // Slate-600
  doc.text(title, 14, 28);
  
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184); // Slate-400
  doc.text(`Generated on: ${new Date().toLocaleString()}`, 14, 34);
  
  // Decoration Line
  doc.setDrawColor(226, 232, 240); // Slate-200
  doc.setLineWidth(0.5);
  doc.line(14, 38, 196, 38);

  const tableData = data.map(item => columns.map(col => item[col.key] ?? ''));
  const tableHeaders = [columns.map(col => col.header)];

  autoTable(doc, {
    head: tableHeaders,
    body: tableData,
    startY: 44,
    theme: 'striped',
    headStyles: { 
      fillColor: [37, 99, 235], // Blue-600
      textColor: 255,
      fontSize: 10,
      fontStyle: 'bold',
      halign: 'left'
    },
    bodyStyles: {
      fontSize: 9,
      textColor: 51,
      cellPadding: 4
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252] // Slate-50
    },
    margin: { top: 44 },
    didDrawPage: (data) => {
      // Footer
      const str = 'Page ' + (doc.internal as any).getNumberOfPages();
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(str, data.settings.margin.left, doc.internal.pageSize.height - 10);
    }
  });

  doc.save(`${filename}.pdf`);
}
