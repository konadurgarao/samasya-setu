import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

export function exportComplaintsToPdf({
  complaints = [],
  summary = {},
  title = 'SamasyaSetu Civic Complaints Report',
  filename = `samasya-setu-report-${new Date().toISOString().slice(0, 10)}.pdf`,
}) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });

  // Header
  doc.setFillColor(23, 50, 77); // #17324D
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 68, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text('SAMASYASETU — Smart Community Issue Resolution Platform', 36, 30);
  doc.setFontSize(10);
  doc.text(`${title}   |   Generated: ${new Date().toLocaleString()}`, 36, 50);

  // Summary strip
  doc.setTextColor(38, 50, 56);
  doc.setFontSize(10);
  const summaryText = [
    `Total: ${summary.total ?? complaints.length}`,
    `Pending: ${summary.pending ?? 0}`,
    `Approved: ${summary.approved ?? 0}`,
    `In Progress: ${summary.inProgress ?? 0}`,
    `Resolved: ${summary.resolved ?? 0}`,
    `Rejected: ${summary.rejected ?? 0}`,
  ].join('    |    ');
  doc.text(summaryText, 36, 92);

  const body = complaints.map((c) => [
    c.complaintId || '',
    c.title || '',
    c.citizen?.name ? `${c.citizen.name}\n${c.citizen.email || ''}` : 'N/A',
    c.category || '',
    c.location?.address || c.ward?.name || 'N/A',
    c.assignedOfficer?.name
      ? `${c.assignedOfficer.name}${c.assignedOfficer.designation ? ` (${c.assignedOfficer.designation})` : ''}`
      : c.assignedAdmin?.name || 'Unassigned',
    new Date(c.createdAt).toLocaleDateString(),
    c.status || '',
  ]);

  autoTable(doc, {
    startY: 108,
    head: [['Complaint ID', 'Issue Title', 'Citizen Details', 'Category', 'Location / Ward', 'Assigned Officer', 'Date', 'Status']],
    body,
    styles: { fontSize: 8, cellPadding: 5, textColor: [38, 50, 56] },
    headStyles: { fillColor: [23, 50, 77], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [247, 247, 242] },
    margin: { left: 36, right: 36 },
  });

  doc.save(filename);
}

export function exportComplaintsToExcel({
  complaints = [],
  summary = {},
  filename = `samasya-setu-report-${new Date().toISOString().slice(0, 10)}.xlsx`,
}) {
  const rows = complaints.map((c) => ({
    'Complaint ID': c.complaintId || '',
    Title: c.title || '',
    'Citizen Name': c.citizen?.name || '',
    'Citizen Email': c.citizen?.email || '',
    Category: c.category || '',
    Priority: c.priority || '',
    Location: c.location?.address || '',
    Ward: c.ward?.name || '',
    Department: c.department?.name || '',
    'Assigned Officer': c.assignedOfficer?.name || c.assignedAdmin?.name || 'Unassigned',
    'Officer Designation': c.assignedOfficer?.designation || '',
    'Officer Contact': c.assignedOfficer?.contact || '',
    'Admin Reply': c.adminReply || c.adminRemarks || '',
    Status: c.status || '',
    'Submitted Date': c.createdAt ? new Date(c.createdAt).toLocaleString() : '',
  }));

  const summaryRows = [
    { Metric: 'Total Complaints', Value: summary.total ?? complaints.length },
    { Metric: 'Pending / Under Review', Value: summary.pending ?? 0 },
    { Metric: 'Approved (Accepted)', Value: summary.approved ?? 0 },
    { Metric: 'In Progress', Value: summary.inProgress ?? 0 },
    { Metric: 'Resolved', Value: summary.resolved ?? 0 },
    { Metric: 'Rejected', Value: summary.rejected ?? 0 },
    { Metric: 'Generated At', Value: new Date().toLocaleString() },
  ];

  const wb = XLSX.utils.book_new();
  const wsComplaints = XLSX.utils.json_to_sheet(rows);
  const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
  XLSX.utils.book_append_sheet(wb, wsComplaints, 'Complaints');
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Summary');
  XLSX.writeFile(wb, filename);
}
