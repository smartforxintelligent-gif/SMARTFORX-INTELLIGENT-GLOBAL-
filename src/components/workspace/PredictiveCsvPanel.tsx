import { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Loader2,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import { INDUSTRIES } from '../../data/smartforxData';
import type { PredictionResult } from '../../types';
import { getOperatorHeaders } from '../../utils/operatorHeaders';
import { downloadExecutiveBriefingHtml, parseCsvRecords } from '../../utils/qrAndExport';
import { getSectorById } from '../../utils/sectorCatalog';

interface PredictiveCsvPanelProps {
  boardToken: string | null;
  onSetBoardToken: (token: string | null) => void;
  initialIndustryId?: string;
  onAuditUpdated?: () => void;
}

export default function PredictiveCsvPanel({
  boardToken,
  onSetBoardToken,
  initialIndustryId,
  onAuditUpdated,
}: PredictiveCsvPanelProps) {
  const [industryId, setIndustryId] = useState(initialIndustryId || INDUSTRIES[0].id);
  const selectedIndustry = getSectorById(industryId);

  const [organization, setOrganization] = useState('');
  const [region, setRegion] = useState('');
  const [monthlyVolume, setMonthlyVolume] = useState(selectedIndustry.defaultTelemetry.monthlyVolume);
  const [errorIncidents, setErrorIncidents] = useState(selectedIndustry.defaultTelemetry.errorIncidents);
  const [backlogHours, setBacklogHours] = useState(selectedIndustry.defaultTelemetry.backlogHours);

  const [csvFileName, setCsvFileName] = useState<string | null>(null);
  const [csvRows, setCsvRows] = useState<Record<string, string>[]>([]);
  const [predictLoading, setPredictLoading] = useState(false);
  const [predictError, setPredictError] = useState<string | null>(null);
  const [predictionHistory, setPredictionHistory] = useState<PredictionResult[]>([]);
  const [activePredictionIdx, setActivePredictionIdx] = useState(0);

  const handleIndustrySwitch = (newId: string) => {
    setIndustryId(newId);
    const next = getSectorById(newId);
    setMonthlyVolume(next.defaultTelemetry.monthlyVolume);
    setErrorIncidents(next.defaultTelemetry.errorIncidents);
    setBacklogHours(next.defaultTelemetry.backlogHours);
  };

  useEffect(() => {
    if (!initialIndustryId) return;
    const target = getSectorById(initialIndustryId);
    setIndustryId(target.id);
    setMonthlyVolume(target.defaultTelemetry.monthlyVolume);
    setErrorIncidents(target.defaultTelemetry.errorIncidents);
    setBacklogHours(target.defaultTelemetry.backlogHours);
    const parsed = parseCsvRecords(target.sampleCsv);
    setCsvFileName(`${target.id}-sample.csv`);
    setCsvRows(parsed);
  }, [initialIndustryId]);

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseCsvRecords(String(reader.result ?? ''));
      setCsvRows(parsed);
    };
    reader.readAsText(file);
  };

  const handleLoadSampleCsv = () => {
    const parsed = parseCsvRecords(selectedIndustry.sampleCsv);
    setCsvFileName(`${selectedIndustry.id}-sample.csv`);
    setCsvRows(parsed);
  };

  const handleRunPrediction = async () => {
    if (!boardToken) return;
    setPredictLoading(true);
    setPredictError(null);
    try {
      const res = await fetch('/api/omni/predict', {
        method: 'POST',
        headers: getOperatorHeaders({
          'Content-Type': 'application/json',
          Authorization: `Bearer ${boardToken}`,
        }),
        body: JSON.stringify({
          industry: selectedIndustry.name,
          organization: organization.trim() || 'International',
          region: region.trim() || 'International',
          metrics: {
            monthlyVolume,
            errorIncidents,
            backlogHours,
          },
          csvRows,
        }),
      });
      if (res.status === 401) {
        onSetBoardToken(null);
        setPredictError('Owner session expired. Please sign in again.');
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || '14-Day Risk Audit request failed.');
      }
      const result = data as PredictionResult;
      setPredictionHistory((prev) => [result, ...prev].slice(0, 8));
      setActivePredictionIdx(0);
      onAuditUpdated?.();
    } catch (err) {
      setPredictError(err instanceof Error ? err.message : 'Unable to execute 14-day risk audit.');
    } finally {
      setPredictLoading(false);
    }
  };

  const handleStepPredictionRun = (delta: -1 | 1) => {
    if (predictionHistory.length <= 1) return;
    setActivePredictionIdx((prev) => (prev + delta + predictionHistory.length) % predictionHistory.length);
  };

  const latestPrediction = predictionHistory[activePredictionIdx] ?? predictionHistory[0] ?? null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4AF37]/25 bg-[#111114] px-5 py-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-[#D4AF37]">
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>Owner-Exclusive 14-Day Risk Audit &amp; Predictive CSV Scanner</span>
          </div>
          <p className="mt-1 text-xs text-[#A1A1AA]">
            Upload operational CSV batches or tune live baseline telemetry to isolate stockouts, fiscal drift, and operational anomalies 14 days early.
          </p>
        </div>
        <span className="rounded-md border border-white/10 bg-[#09090B] px-2.5 py-1 font-mono text-[11px] text-[#D4AF37] tabular-nums">
          {predictionHistory.length} Run{predictionHistory.length === 1 ? '' : 's'} Logged
        </span>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Controls Column */}
        <div className="space-y-6 rounded-xl border border-white/10 bg-[#111114] p-6 lg:col-span-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-[#FAFAFA]">1. Configure Telemetry &amp; CSV</h2>
            <p className="mt-1 text-xs text-[#A1A1AA]">
              Adjust sector telemetry or load an operational CSV spreadsheet before launching the 14-day scan.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="owner-ws-industry" className="block text-xs font-medium text-[#A1A1AA]">
                Industry Vertical
              </label>
              <select
                id="owner-ws-industry"
                value={industryId}
                onChange={(e) => handleIndustrySwitch(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2.5 text-sm text-[#FAFAFA] focus:border-[#D4AF37] focus:outline-none"
              >
                {!INDUSTRIES.some((ind) => ind.id === selectedIndustry.id) && (
                  <option value={selectedIndustry.id}>{selectedIndustry.name}</option>
                )}
                {INDUSTRIES.map((ind) => (
                  <option key={ind.id} value={ind.id}>
                    {ind.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="owner-ws-org" className="block text-xs font-medium text-[#A1A1AA]">
                  Organization
                </label>
                <input
                  id="owner-ws-org"
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  placeholder="International"
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="owner-ws-region" className="block text-xs font-medium text-[#A1A1AA]">
                  Region
                </label>
                <input
                  id="owner-ws-region"
                  type="text"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  placeholder="International"
                  className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 text-sm text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label htmlFor="owner-ws-vol" className="block text-xs text-[#A1A1AA]">
                  Monthly Volume
                </label>
                <input
                  id="owner-ws-vol"
                  type="number"
                  value={monthlyVolume}
                  onChange={(e) => setMonthlyVolume(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-2 font-mono text-sm text-[#FAFAFA] tabular-nums focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="owner-ws-err" className="block text-xs text-[#A1A1AA]">
                  Error Flags
                </label>
                <input
                  id="owner-ws-err"
                  type="number"
                  value={errorIncidents}
                  onChange={(e) => setErrorIncidents(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-2 font-mono text-sm text-[#FAFAFA] tabular-nums focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="owner-ws-hrs" className="block text-xs text-[#A1A1AA]">
                  Backlog Hrs
                </label>
                <input
                  id="owner-ws-hrs"
                  type="number"
                  value={backlogHours}
                  onChange={(e) => setBacklogHours(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-2 font-mono text-sm text-[#FAFAFA] tabular-nums focus:border-[#D4AF37] focus:outline-none"
                />
              </div>
            </div>

            <div className="rounded-lg border border-dashed border-white/20 bg-[#09090B] p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-medium text-[#FAFAFA]">
                  <FileSpreadsheet className="h-4 w-4 text-[#D4AF37]" />
                  <span>{csvFileName ? csvFileName : 'Optional Operational CSV'}</span>
                </div>
                <button
                  type="button"
                  onClick={handleLoadSampleCsv}
                  className="text-xs font-medium text-[#D4AF37] hover:underline whitespace-nowrap"
                >
                  Load Sample CSV
                </button>
              </div>

              <label className="mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 bg-[#111114] px-3 py-2 text-xs font-medium text-[#D4D4D8] hover:border-[#D4AF37]">
                <Upload className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span>Upload .csv File</span>
                <input type="file" accept=".csv" onChange={handleCsvUpload} className="sr-only" />
              </label>

              {csvRows.length > 0 && (
                <p className="mt-2 font-mono text-xs text-[#A1A1AA] tabular-nums">
                  {csvRows.length} rows parsed and ready for 14-day risk audit.
                </p>
              )}
            </div>

            <button
              type="button"
              disabled={predictLoading || !boardToken}
              onClick={handleRunPrediction}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-3 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60"
            >
              {predictLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Running 14-Day Risk Audit...
                </>
              ) : (
                'Run 14-Day Risk Audit & Predictive CSV Scan'
              )}
            </button>
          </div>
        </div>

        {/* Output Column */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-xl border border-white/10 bg-[#111114] p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div>
                <p className="text-xs font-medium text-[#D4AF37]">2. 14-Day Risk Audit Output</p>
                <h2 className="mt-0.5 font-display text-lg font-semibold text-[#FAFAFA]">
                  {latestPrediction ? latestPrediction.organization : 'Ready for Owner Audit'}
                </h2>
              </div>

              {latestPrediction && (
                <div className="flex flex-wrap items-center gap-2">
                  {predictionHistory.length > 1 && (
                    <div className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#09090B] p-1">
                      <button
                        type="button"
                        onClick={() => handleStepPredictionRun(1)}
                        aria-label="Previous prediction run"
                        className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-[#FAFAFA] hover:text-[#D4AF37]"
                      >
                        <ChevronLeft className="h-3 w-3" />
                        <span>Prev</span>
                      </button>
                      <span className="px-1.5 font-mono text-[11px] text-[#A1A1AA] tabular-nums">
                        {activePredictionIdx + 1}/{predictionHistory.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleStepPredictionRun(-1)}
                        aria-label="Newer prediction run"
                        className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-[#FAFAFA] hover:text-[#D4AF37]"
                      >
                        <span>Next</span>
                        <ChevronRight className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      downloadExecutiveBriefingHtml({
                        title: `OMNI CORE 14-Day Risk Audit — ${latestPrediction.industry}`,
                        organization: latestPrediction.organization,
                        subtitle: `${latestPrediction.region} · ${new Date(latestPrediction.timestamp).toLocaleString()}`,
                        metrics: [
                          { label: 'Risk Index', value: `${latestPrediction.riskScore}% (${latestPrediction.statusLabel})` },
                          { label: 'Est. Monthly Savings', value: `$${latestPrediction.estimatedMonthlySavingsUsd.toLocaleString()}` },
                          { label: 'CSV Records Analyzed', value: String(latestPrediction.rowsAnalyzed) },
                        ],
                        sections: [
                          { heading: 'Executive Diagnosis', body: latestPrediction.executiveSummary },
                          {
                            heading: '14-Day Predictive Findings',
                            body: latestPrediction.predictions
                              .map((p) => `[${p.horizon} · ${p.severity}] ${p.finding}`)
                              .join('\n\n'),
                          },
                          { heading: 'Autonomous Mitigation Triggered', body: latestPrediction.automationAction },
                        ],
                        filename: `${latestPrediction.organization}-14-Day-Risk-Audit.html`,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/60 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export Briefing
                  </button>
                </div>
              )}
            </div>

            {predictError && (
              <div className="mt-4 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
                {predictError}
              </div>
            )}

            {!predictError && !latestPrediction && !predictLoading && (
              <div className="py-12 text-center text-sm text-[#A1A1AA]">
                Select a sector, optionally load or upload a CSV file, and click{' '}
                <strong className="text-[#FAFAFA]">Run 14-Day Risk Audit &amp; Predictive CSV Scan</strong> to generate a live forecast.
              </div>
            )}

            {predictLoading && (
              <div className="space-y-4 py-8">
                <div className="h-12 w-full rounded-lg bg-white/5" />
                <div className="h-20 w-full rounded-lg bg-white/5" />
                <div className="h-16 w-full rounded-lg bg-white/5" />
              </div>
            )}

            {latestPrediction && !predictLoading && (
              <div className="mt-5 space-y-5">
                <div className="grid grid-cols-3 gap-4 rounded-lg border border-white/10 bg-[#09090B] p-4">
                  <div>
                    <p className="text-xs text-[#A1A1AA]">14-Day Risk Score</p>
                    <p className="mt-1 font-mono text-2xl font-bold text-[#D4AF37] tabular-nums">
                      {latestPrediction.riskScore}%
                    </p>
                    <p className="text-xs text-[#D4D4D8]">{latestPrediction.statusLabel}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#A1A1AA]">Est. Monthly Savings</p>
                    <p className="mt-1 font-mono text-2xl font-bold text-[#FAFAFA] tabular-nums">
                      ${latestPrediction.estimatedMonthlySavingsUsd.toLocaleString()}
                    </p>
                    <p className="text-xs text-[#A1A1AA]">if mitigated</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#A1A1AA]">Rows Analyzed</p>
                    <p className="mt-1 font-mono text-2xl font-bold text-[#FAFAFA] tabular-nums">
                      {latestPrediction.rowsAnalyzed}
                    </p>
                    <p className="text-xs text-[#A1A1AA]">{latestPrediction.industry}</p>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-[#E4E4D7]">{latestPrediction.executiveSummary}</p>

                <div className="space-y-2.5">
                  <p className="text-xs font-medium text-[#A1A1AA]">14-Day Predictive Findings</p>
                  {latestPrediction.predictions.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-white/10 bg-[#09090B] p-3.5 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono text-[#D4AF37]">{item.horizon}</span>
                        <span className="text-[#A1A1AA]">{item.severity}</span>
                      </div>
                      <p className="mt-1 text-[#FAFAFA]">{item.finding}</p>
                    </div>
                  ))}
                </div>

                <div className="rounded-lg border border-[#D4AF37]/40 bg-[#D4AF37]/10 p-4 text-sm">
                  <p className="text-xs font-semibold text-[#D4AF37]">Recommended Autonomous Action</p>
                  <p className="mt-1 text-[#FAFAFA]">{latestPrediction.automationAction}</p>
                </div>
              </div>
            )}
          </div>

          {csvRows.length > 0 && (
            <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111114]">
              <div className="border-b border-white/10 px-5 py-3 text-xs font-medium text-[#A1A1AA]">
                Parsed CSV Preview ({csvRows.length} records)
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 bg-[#09090B] text-[#A1A1AA]">
                    <tr>
                      {Object.keys(csvRows[0]).map((col) => (
                        <th key={col} className="px-4 py-2.5 font-mono font-medium">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-[#E4E4D7]">
                    {csvRows.slice(0, 5).map((row, idx) => (
                      <tr key={idx} className="hover:bg-white/[0.02]">
                        {Object.values(row).map((val, cIdx) => (
                          <td key={cIdx} className="px-4 py-2.5 font-mono tabular-nums whitespace-nowrap">
                            {val}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
