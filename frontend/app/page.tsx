'use client';

import { useMemo, useState } from 'react';
import Papa from 'papaparse';
import { Upload, FileText, Sparkles, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

type ParsedRow = Record<string, string>;

type LeadRecord = {
  name?: string;
  email?: string;
  mobile_without_country_code?: string;
  crm_status?: string;
  crm_note?: string;
  [key: string]: unknown;
};

type ImportResult = {
  imported: LeadRecord[];
  skipped: Array<Record<string, unknown>>;
  totalImported: number;
  totalSkipped: number;
};

const initialPreviewHeaders = ['name', 'email', 'phone', 'company', 'city'];
const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export default function HomePage() {
  const [fileName, setFileName] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [headers, setHeaders] = useState<string[]>(initialPreviewHeaders);
  const [dragActive, setDragActive] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<ImportResult | null>(null);

  const handleFile = (file: File | undefined) => {
    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.csv')) {
      window.alert('Please upload a valid CSV file.');
      return;
    }

    setFileName(file.name);
    setSelectedFile(file);
    setIsParsing(true);
    setProgress(0);
    setResult(null);

    Papa.parse<ParsedRow>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (parsed) => {
        const parsedRows = (parsed.data || []).filter(Boolean) as ParsedRow[];
        const parsedHeaders = parsed.meta.fields || [];
        setRows(parsedRows);
        setHeaders(parsedHeaders);
        setIsParsing(false);
        setProgress(100);
      },
      error: () => {
        setIsParsing(false);
        setProgress(0);
      },
    });
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragActive(false);
    handleFile(event.dataTransfer.files?.[0]);
  };

  const handleImport = async () => {
    if (!fileName) return;

    setIsImporting(true);
    setProgress(10);

    const formData = new FormData();
    if (selectedFile) {
      formData.append('file', selectedFile);
    }

    try {
      const response = await fetch(`${apiBaseUrl}/api/import-csv`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to import CSV');
      }

      const data = await response.json();
      setResult({
        imported: data.imported || [],
        skipped: data.skipped || [],
        totalImported: data.totalImported || 0,
        totalSkipped: data.totalSkipped || 0,
      });
      setProgress(100);
      window.alert('Import Complete!');
    } catch (error) {
      console.error(error);
      setProgress(0);
    } finally {
      setIsImporting(false);
    }
  };

  const previewRows = useMemo(() => rows.slice(0, 8), [rows]);

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(34,211,238,0.14),_transparent_35%),_#020617] px-4 py-10 text-slate-100">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <section className="rounded-3xl border border-slate-800/80 bg-slate-900/70 p-8 shadow-xl shadow-slate-950/30 backdrop-blur card-accent">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="mb-2 flex items-center gap-2 text-sm font-medium uppercase tracking-[0.3em] text-pink-400">
                <Sparkles size={16} /> GrowEasy lead importer
              </p>
              <h1 className="text-3xl font-semibold text-black">You can now bring in leads from messy spreadsheets without the manual cleanup</h1>
              <p className="mt-3 max-w-2xl text-sm text-slate-400">
                Drop in a CSV, take a quick look at the rows, and let the system turn them into clean CRM-ready lead records.
              </p>
            </div>
            <div className="rounded-2xl border border-pink-500/30 bg-pink-500/8 px-4 py-3 text-sm text-pink-300">
              Simple flow • Friendly results
            </div>
          </div>
        </section>

        <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-3xl border border-slate-800/80 bg-slate-900/70 p-6 shadow-lg shadow-slate-950/20">
            <div
              onDrop={handleDrop}
              onDragOver={(e) => {
                e.preventDefault();
                setDragActive(true);
              }}
              onDragLeave={() => setDragActive(false)}
              onClick={() => document.getElementById('csv-file-input')?.click()}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed p-8 text-center transition ${dragActive ? 'border-cyan-400 bg-cyan-500/10' : 'border-slate-700 bg-slate-950/60 hover:border-cyan-400/70 hover:bg-slate-800/70'}`}
            >
              <Upload className="mb-4 h-10 w-10 text-pink-400" />
              <p className="text-lg font-semibold">Drop your CSV here</p>
              <p className="mt-2 text-sm text-slate-400">You can also browse your files and pick one from there</p>
              <input
                id="csv-file-input"
                type="file"
                accept=".csv"
                className="hidden"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
            </div>

            {fileName ? (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-300">
                <FileText size={16} /> {fileName}
              </div>
            ) : null}

            <div className="mt-6 flex items-center justify-between">
              <div>
                <p className="text-sm font-semibold">Preview before you send</p>
                <p className="text-sm text-slate-400">The file is checked locally first so you can review it before import.</p>
              </div>
              <button
                onClick={handleImport}
                disabled={!fileName || isParsing || isImporting}
                className="rounded-xl bg-pink-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-pink-400 disabled:cursor-not-allowed disabled:opacity-50 btn"
              >
                {isImporting ? 'Working on it…' : 'Import leads'}
              </button>
            </div>

            {isParsing ? (
              <div className="mt-4 flex items-center gap-2 text-sm text-slate-400">
                <Loader2 className="h-4 w-4 animate-spin" /> Reading your file…
              </div>
            ) : null}

            {progress > 0 ? (
                <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div className="h-full rounded-full bg-pink-500 transition-all" style={{ width: `${progress}%` }} />
              </div>
            ) : null}
          </div>

          <div className="rounded-3xl border border-slate-800/80 bg-slate-900/70 p-6 shadow-lg shadow-slate-950/20">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4">
                <p className="text-sm text-emerald-300">Ready to import</p>
                <p className="mt-2 text-2xl font-semibold">{result?.totalImported ?? 0}</p>
              </div>
              <div className="rounded-2xl border border-amber-500/20 bg-amber-500/10 p-4">
                <p className="text-sm text-amber-300">Needs a second look</p>
                <p className="mt-2 text-2xl font-semibold">{result?.totalSkipped ?? 0}</p>
              </div>
            </div>
            <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-950/60 p-4 text-sm text-slate-400">
              {result ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-emerald-300">
                    <CheckCircle2 size={16} /> Your import finished cleanly.
                  </div>
                  <div className="flex items-center gap-2 text-amber-300">
                    <AlertCircle size={16} /> A few rows may need a manual check if contact details are missing.
                  </div>
                </div>
              ) : (
                <p>Once the import finishes, you will see the results here with a quick summary.</p>
              )}
            </div>
          </div>
        </section>

        <section id="results-section" className={`mt-8 w-full max-w-5xl mx-auto rounded-3xl border border-slate-800/80 bg-slate-900/70 p-6 shadow-lg shadow-slate-950/20 ${!result ? 'hidden' : ''}`}>
          <h3 className="text-xl font-bold text-green-400 mb-4">AI Extraction Complete</h3>
          <div className="flex flex-wrap gap-4 mb-4 text-sm font-semibold">
            <span className="bg-green-100 text-green-800 px-3 py-1 rounded">Imported: <span id="count-imported">{result?.imported.length ?? 0}</span></span>
            <span className="bg-red-100 text-red-800 px-3 py-1 rounded">Skipped: <span id="count-skipped">{result?.skipped.length ?? 0}</span></span>
          </div>
          <div className="overflow-x-auto border border-gray-200 rounded-lg shadow-sm">
            <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2">Name</th>
                  <th className="px-4 py-2">Email</th>
                  <th className="px-4 py-2">Phone</th>
                  <th className="px-4 py-2">Status</th>
                  <th className="px-4 py-2">Notes</th>
                </tr>
              </thead>
              <tbody id="results-body" className="bg-white divide-y divide-gray-200">
                {result?.imported.map((lead, index) => (
                  <tr key={`result-${index}`}>
                    <td className="px-4 py-2 font-medium text-slate-900">{lead.name || '-'}</td>
                    <td className="px-4 py-2 text-slate-700">{lead.email || '-'}</td>
                    <td className="px-4 py-2 text-slate-700">{lead.mobile_without_country_code || '-'}</td>
                    <td className="px-4 py-2"><span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded text-xs">{lead.crm_status || '-'}</span></td>
                    <td className="px-4 py-2 text-xs text-gray-500">{lead.crm_note || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-3xl border border-slate-800/80 bg-slate-900/70 p-6 shadow-lg shadow-slate-950/20">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold">Preview of your file</h2>
              <p className="text-sm text-slate-400">A simple table view so you can scan the data before sending it over.</p>
            </div>
            <div className="rounded-full bg-slate-800 px-3 py-1 text-sm text-slate-300">{rows.length} rows</div>
          </div>
          <div className="max-h-[420px] overflow-auto rounded-2xl border border-slate-800">
            <table className="min-w-full divide-y divide-slate-800 text-sm">
              <thead className="sticky top-0 z-10 bg-slate-950/95">
                <tr>
                  {headers.map((header) => (
                    <th key={header} className="whitespace-nowrap px-4 py-3 text-left font-semibold text-slate-200">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800 bg-slate-900/80">
                {previewRows.map((row, index) => (
                  <tr key={`${row.name ?? 'row'}-${index}`} className="hover:bg-slate-800/60">
                    {headers.map((header) => (
                      <td key={header} className="whitespace-nowrap px-4 py-3 text-slate-300">
                        {row[header] ?? ''}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
