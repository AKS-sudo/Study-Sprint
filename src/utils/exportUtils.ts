import { StudySession, StudySettings } from '../types';

export function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportSessionsToCSV(sessions: StudySession[], filename = 'studysprint-sessions.csv') {
  const headers = ['Date', 'Subject', 'Duration (min)', 'Duration (hrs)', 'Confidence (1-5)', 'Notes'];
  const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;

  const rows = sessions.map((s) => [
    s.date,
    escapeCsv(s.subject),
    String(s.durationMinutes),
    (s.durationMinutes / 60).toFixed(2),
    String(s.confidence),
    escapeCsv(s.notes || ''),
  ]);

  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  downloadFile(csv, filename, 'text/csv;charset=utf-8;');
}

export function exportBackupToJSON(sessions: StudySession[], settings: StudySettings) {
  const payload = {
    app: 'StudySprint',
    exportedAt: new Date().toISOString(),
    settings,
    sessions,
  };
  downloadFile(JSON.stringify(payload, null, 2), 'studysprint-backup.json', 'application/json');
}
