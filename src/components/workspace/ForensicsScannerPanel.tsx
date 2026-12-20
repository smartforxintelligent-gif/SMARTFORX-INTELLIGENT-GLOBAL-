import { useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSearch,
  Loader2,
  ShieldAlert,
  Upload,
  X,
} from 'lucide-react';
import { ASSETS, SAMPLE_FORENSIC_CSV } from '../../data/smartforxData';
import type { ForensicRowFinding, ForensicScanResult } from '../../types';
import { getOperatorHeaders } from '../../utils/operatorHeaders';
import { downloadCsvFile, downloadExecutiveBriefingHtml, parseCsvRecords } from '../../utils/qrAndExport';
import AnimatedImage from '../AnimatedImage';
import AnimatedNumber from '../AnimatedNumber';

interface ForensicsScannerPanelProps {
  boardToken?: string | null;
  onSetBoardToken?: (token: string | null) => void;
  onAuditUpdated?: () => void;
}

type VerdictFilter = 'all' | 'flagged' | 'clean';

export default function ForensicsScannerPanel({
  boardToken = null,
  onSetBoardToken,
  onAuditUpdated,
}: ForensicsScannerPanelProps) {
  const [fileName, setFileName] = useState('east-africa-treasury-sample.csv');
  const [rawRows, setRawRows] = useState<Record<string, string>[]>(() =>
    parseCsvRecords(SAMPLE_FORENSIC_CSV),
  );
  const [maxSingleTxUsd, setMaxSingleTxUsd] = useState(10000);

  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanResult, setScanResult] = useState<ForensicScanResult | null>(null);
  const [filterMode, setFilterMode] = useState<VerdictFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRow, setSelectedRow] = useState<ForensicRowFinding | null>(null);

  const handleLoadSample = () => {
    setFileName('east-africa-treasury-sample.csv');
    setRawRows(parseCsvRecords(SAMPLE_FORENSIC_CSV));
    setScanResult(null);
    setSelectedRow(null);
  };

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseCsvRecords(String(reader.result ?? ''));
      setRawRows(parsed);
      setScanResult(null);
      setSelectedRow(null);
    };
    reader.readAsText(file);
  };

  const handleRunForensics = async () => {
    setScanning(true);
    setError(null);
    setSelectedRow(null);
    try {
      const headers = getOperatorHeaders({ 'Content-Type': 'application/json' });
      if (boardToken) {
        headers.Authorization = `Bearer ${boardToken}`;
      }
      const res = await fetch('/api/omni/forensics', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          fileName,
          maxSingleTxUsd,
          rows: rawRows.slice(0, 50),
        }),
      });
      if (res.status === 401) {
        onSetBoardToken?.(null);
        throw new Error('Owner Sign-In required to run Forensic Invoice Scanner.');
      }
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Forensic scan failed.');
      }
      setScanResult(data as ForensicScanResult);
      onAuditUpdated?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to execute forensic scan.');
    } finally {
      setScanning(false);
    }
  };

  const visibleRows = (scanResult?.rows ?? []).filter((row) => {
    if (filterMode === 'flagged' && row.verdict === 'Verified Clean') return false;
    if (filterMode === 'clean' && row.verdict !== 'Verified Clean') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        row.reference.toLowerCase().includes(q) ||
        row.entity.toLowerCase().includes(q) ||
        row.verdict.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const flaggedRows = (scanResult?.rows ?? []).filter((row) => row.verdict !== 'Verified Clean');
  const stepFlaggedRow = (direction: -1 | 1) => {
    if (flaggedRows.length === 0) return;
    if (!selectedRow) {
      setSelectedRow(direction > 0 ? flaggedRows[0] : flaggedRows[flaggedRows.length - 1]);
      return;
    }
    const idx = flaggedRows.findIndex((r) => r.rowIndex === selectedRow.rowIndex);
    const nextIdx = idx === -1 ? 0 : (idx + direction + flaggedRows.length) % flaggedRows.length;
    setSelectedRow(flaggedRows[nextIdx]);
  };

  const handleDownloadForensicCsv = () => {
    if (!scanResult) return;
    downloadCsvFile(
      `${scanResult.fileName}-forensic-audit.csv`,
      ['Row', 'Reference', 'Entity', 'AmountUSD', 'Verdict', 'RiskScorePct', 'Timestamp', 'Flags'],
      scanResult.rows.map((r) => [
        r.rowIndex,
        r.reference,
        r.entity,
        r.amountUsd,
        r.verdict,
        r.riskScore,
        r.timestampLabel,
        r.flags.join(' | '),
      ]),
    );
  };

  return (
    <div className="space-y-8">
      {/* Complex Animated Cryptographic Prism Hero */}
      <div className="grid gap-6 overflow-hidden rounded-xl border border-white/10 bg-[#111114] lg:grid-cols-12">
        <div className="lg:col-span-5">
          <AnimatedImage
            src={ASSETS.forensicVault}
            alt="Cryptographic glass prism verification chamber with golden holographic laser beams"
            variant="float"
            overlayMode="vaultRadar"
            containerClassName="h-full min-h-[220px] w-full"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09090B]/90 via-transparent to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 p-5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#D4AF37]">
                Batch Merkle Forensic Core
              </p>
              <p className="mt-1 text-xs text-[#FAFAFA]">
                Duplicate Invoice, Structuring &amp; Z-Score Outlier Inspection
              </p>
            </div>
          </AnimatedImage>
        </div>

        <div className="flex flex-col justify-between gap-4 p-6 lg:col-span-7">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[#D4AF37]">
              <FileSearch className="h-4 w-4" />
              <span>Deterministic + AI Treasury Forensic Scanner</span>
            </div>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-[#FAFAFA]">
              Audit Multi-Branch Ledgers Before Settlement
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#A1A1AA]">
              Scan up to 50 procurement or disbursement ledger rows simultaneously to isolate duplicate references, split-threshold structuring just beneath approval caps, statistical outliers, and off-hours wire anomalies.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4 border-t border-white/10 pt-4">
            <div>
              <p className="text-xs text-[#71717A]">Records Loaded</p>
              <p className="mt-0.5 font-mono text-xl font-bold text-[#FAFAFA] tabular-nums">
                {rawRows.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#71717A]">Flagged Anomalies</p>
              <p className="mt-0.5 font-mono text-xl font-bold text-amber-400 tabular-nums">
                {scanResult ? <AnimatedNumber value={scanResult.flaggedCount} /> : '0'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#71717A]">At-Risk Exposure</p>
              <p className="mt-0.5 font-mono text-xl font-bold text-[#D4AF37] tabular-nums">
                {scanResult ? <AnimatedNumber value={scanResult.atRiskVolumeUsd} prefix="$" /> : '$0'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Controls Strip */}
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-xl border border-white/10 bg-[#111114] p-6">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label htmlFor="for-cap" className="block text-xs text-[#A1A1AA]">
              Approval Cap Threshold (USD)
            </label>
            <input
              id="for-cap"
              type="number"
              min={500}
              step={500}
              value={maxSingleTxUsd}
              onChange={(e) => setMaxSingleTxUsd(Number(e.target.value) || 10000)}
              className="mt-1 w-44 rounded-lg border border-white/15 bg-[#09090B] px-3 py-2 font-mono text-sm text-[#FAFAFA] tabular-nums focus:border-[#D4AF37] focus:outline-none"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-white/15 bg-[#09090B] px-4 py-2 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37]">
            <Upload className="h-3.5 w-3.5 text-[#D4AF37]" />
            <span>Upload Ledger CSV ({fileName})</span>
            <input type="file" accept=".csv" onChange={handleCsvUpload} className="sr-only" />
          </label>

          <button
            type="button"
            onClick={handleLoadSample}
            className="rounded-lg border border-white/15 px-3.5 py-2 text-xs text-[#A1A1AA] hover:border-[#D4AF37] hover:text-[#D4AF37]"
          >
            Reset 12-Row Audit Sample
          </button>
        </div>

        <button
          type="button"
          disabled={scanning || rawRows.length === 0}
          onClick={handleRunForensics}
          className="inline-flex items-center gap-2 rounded-lg bg-[#D4AF37] px-5 py-2.5 text-sm font-semibold text-[#09090B] hover:bg-[#E0BE4A] disabled:opacity-60 whitespace-nowrap"
        >
          {scanning ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Running Forensic Sweep...
            </>
          ) : (
            'Scan Ledger Batch'
          )}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-200">
          {error}
        </div>
      )}

      {/* Results Area */}
      {scanResult && !scanning && (
        <div className="space-y-6">
          {/* Executive Synthesis + SHA-256 Seal */}
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-4 rounded-xl border border-white/10 bg-[#111114] p-6 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-semibold text-[#D4AF37]">Controller Forensic Verdict</p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadForensicCsv}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export CSV
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadExecutiveBriefingHtml({
                        title: `Forensic Ledger Audit — ${scanResult.fileName}`,
                        organization: 'OMNI CORE Integrity Controller',
                        subtitle: `Scan ID ${scanResult.scanId} · Batch SHA-256 ${scanResult.batchSha256.slice(0, 18)}...`,
                        metrics: [
                          { label: 'Rows Inspected', value: String(scanResult.totalRows) },
                          { label: 'Flagged Anomalies', value: String(scanResult.flaggedCount) },
                          { label: 'At-Risk Volume', value: `$${scanResult.atRiskVolumeUsd.toLocaleString()}` },
                        ],
                        sections: [
                          { heading: 'Executive Verdict', body: scanResult.executiveVerdict },
                          { heading: 'Detected Patterns', body: scanResult.flaggedPatterns.join('\n') },
                          { heading: 'Remediation Checklist', body: scanResult.remediationChecklist.map((c, i) => `${i + 1}. ${c}`).join('\n') },
                        ],
                        filename: `${scanResult.fileName}-Forensic-Report.html`,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/60 px-3 py-1.5 text-xs font-semibold text-[#D4AF37] hover:bg-[#D4AF37] hover:text-[#09090B]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export Sealed Audit
                  </button>
                </div>
              </div>
              <p className="text-sm leading-relaxed text-[#E4E4D7]">{scanResult.executiveVerdict}</p>
              <div className="rounded-lg border border-white/10 bg-[#09090B] p-3 font-mono text-[11px] text-[#A1A1AA] break-all">
                <span className="text-[#D4AF37]">Batch Verification SHA-256:</span> {scanResult.batchSha256}
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-white/10 bg-[#111114] p-6 lg:col-span-5">
              <p className="text-xs font-semibold text-[#FAFAFA]">Controller Action Checklist</p>
              <ul className="space-y-2 text-xs text-[#D4D4D8]">
                {scanResult.remediationChecklist.map((item, i) => (
                  <li key={i} className="flex items-start gap-2 rounded-lg border border-white/10 bg-[#09090B] p-2.5">
                    <span className="font-mono text-[#D4AF37]">0{i + 1}.</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Searchable High-Density Forensic Grid */}
          <div className="overflow-hidden rounded-xl border border-white/10 bg-[#111114]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: `All (${scanResult.totalRows})` },
                    { id: 'flagged', label: `Flagged (${scanResult.flaggedCount})` },
                    { id: 'clean', label: `Clean (${scanResult.totalRows - scanResult.flaggedCount})` },
                  ] as { id: VerdictFilter; label: string }[]
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilterMode(f.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      filterMode === f.id
                        ? 'bg-[#D4AF37] text-[#09090B] font-semibold'
                        : 'border border-white/10 bg-[#09090B] text-[#A1A1AA] hover:text-[#FAFAFA]'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {flaggedRows.length > 0 && (
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => stepFlaggedRow(-1)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-1.5 text-xs text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37]"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      Prev Flag
                    </button>
                    <button
                      type="button"
                      onClick={() => stepFlaggedRow(1)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#09090B] px-2.5 py-1.5 text-xs text-[#FAFAFA] hover:border-[#D4AF37] hover:text-[#D4AF37]"
                    >
                      Next Flag
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}

                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter ref, vendor, or verdict..."
                  className="w-full rounded-lg border border-white/15 bg-[#09090B] px-3 py-1.5 text-xs text-[#FAFAFA] placeholder:text-[#71717A] focus:border-[#D4AF37] focus:outline-none sm:w-56"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 bg-[#09090B] text-[#A1A1AA]">
                  <tr>
                    <th className="px-4 py-3 font-mono font-medium">Row</th>
                    <th className="px-4 py-3 font-mono font-medium">Reference</th>
                    <th className="px-4 py-3 font-medium">Entity / Account</th>
                    <th className="px-4 py-3 font-mono font-medium text-right">Amount (USD)</th>
                    <th className="px-4 py-3 font-medium">Forensic Verdict</th>
                    <th className="px-4 py-3 font-mono font-medium text-right">Risk Score</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 text-[#E4E4D7]">
                  {visibleRows.map((row) => {
                    const isFlagged = row.verdict !== 'Verified Clean';
                    const isSelected = selectedRow?.rowIndex === row.rowIndex;
                    return (
                      <tr
                        key={row.rowIndex}
                        onClick={() => setSelectedRow(row)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#D4AF37]/10' : 'hover:bg-white/[0.02]'
                        }`}
                      >
                        <td className="px-4 py-3 font-mono text-[#71717A] tabular-nums">#{row.rowIndex}</td>
                        <td className="px-4 py-3 font-mono text-[#FAFAFA]">{row.reference}</td>
                        <td className="px-4 py-3">{row.entity}</td>
                        <td className="px-4 py-3 font-mono text-right text-[#FAFAFA] tabular-nums">
                          ${row.amountUsd.toLocaleString()}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1.5 font-medium ${
                              isFlagged ? 'text-amber-400' : 'text-emerald-400'
                            }`}
                          >
                            {isFlagged ? (
                              <ShieldAlert className="h-3.5 w-3.5" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            )}
                            {row.verdict}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-right font-semibold tabular-nums text-[#D4AF37]">
                          {row.riskScore}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {selectedRow && (
              <div className="border-t border-white/10 bg-[#09090B] px-5 py-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-[#D4AF37]">
                    Row #{selectedRow.rowIndex} ({selectedRow.reference}) · {selectedRow.entity}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[#71717A]">{selectedRow.timestampLabel}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedRow(null)}
                      aria-label="Clear selected row"
                      className="rounded border border-white/15 p-1 text-[#A1A1AA] hover:text-[#FAFAFA]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                <p className="mt-1.5 text-[#D4D4D8]">
                  {selectedRow.flags.length > 0
                    ? selectedRow.flags.join(' · ')
                    : 'No duplicate references, structuring clusters, statistical variance, or off-hours anomalies detected.'}
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
