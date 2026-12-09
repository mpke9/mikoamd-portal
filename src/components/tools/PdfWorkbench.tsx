'use client';

import React, { useEffect, useState } from 'react';
import {
  FileText,
  Scissors,
  Image as ImageIcon,
  Download,
  Trash2,
  ArrowUp,
  ArrowDown,
  AlertCircle,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { PDFDocument } from 'pdf-lib';
import { mergePdfFiles, imagesToPdf } from '@/utils/pdfEngines';

type PdfMode = 'merge' | 'split' | 'img-to-pdf';

export function PdfWorkbench() {
  const [mode, setMode] = useState<PdfMode>('merge');
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [outputPdfUrl, setOutputPdfUrl] = useState<string | null>(null);
  const [outputFileName, setOutputFileName] = useState<string>('document.pdf');

  const [pdfList, setPdfList] = useState<File[]>([]);

  const [splitFile, setSplitFile] = useState<File | null>(null);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [startPage, setStartPage] = useState<number>(1);
  const [endPage, setEndPage] = useState<number>(1);

  const [imageList, setImageList] = useState<File[]>([]);

  useEffect(() => {
    return () => {
      if (outputPdfUrl) URL.revokeObjectURL(outputPdfUrl);
    };
  }, [outputPdfUrl]);

  const setResultBytes = (bytes: Uint8Array, filename: string) => {
    if (outputPdfUrl) URL.revokeObjectURL(outputPdfUrl);
    const blob = new Blob([new Uint8Array(bytes).buffer as ArrayBuffer], { type: 'application/pdf' });
    setOutputPdfUrl(URL.createObjectURL(blob));
    setOutputFileName(filename);
  };

  const handleAddPdfs = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []).filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    );
    setPdfList((prev) => [...prev, ...selected]);
    setErrorMsg(null);
    e.target.value = '';
  };

  const movePdfItem = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= pdfList.length) return;
    setPdfList((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, moved);
      return copy;
    });
  };

  const handleMerge = async () => {
    if (isProcessing) return;
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const mergedBytes = await mergePdfFiles(pdfList);
      setResultBytes(mergedBytes, `merged-${Date.now()}.pdf`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menggabungkan file PDF.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleSelectSplitPdf = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setErrorMsg(null);
    if (!file) return;

    try {
      const buffer = await file.arrayBuffer();
      const doc = await PDFDocument.load(buffer);
      const count = doc.getPageCount();
      setSplitFile(file);
      setTotalPages(count);
      setStartPage(1);
      setEndPage(count);
    } catch {
      setErrorMsg('Gagal membaca file PDF. Pastikan file tidak terenkripsi password.');
    }
  };

  const handleSplit = async () => {
    if (!splitFile || isProcessing) return;
    if (startPage < 1 || endPage > totalPages || startPage > endPage) {
      setErrorMsg(`Rentang halaman harus di antara 1 sampai ${totalPages}.`);
      return;
    }

    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const buffer = await splitFile.arrayBuffer();
      const srcDoc = await PDFDocument.load(buffer);
      const newDoc = await PDFDocument.create();

      const indices: number[] = [];
      for (let p = startPage - 1; p <= endPage - 1; p++) {
        indices.push(p);
      }

      const copied = await newDoc.copyPages(srcDoc, indices);
      copied.forEach((page) => newDoc.addPage(page));
      const outBytes = await newDoc.save();
      setResultBytes(outBytes, `split-p${startPage}-${endPage}-${Date.now()}.pdf`);
    } catch {
      setErrorMsg('Gagal memisahkan halaman PDF.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleAddImagesForPdf = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files || []).filter(
      (f) => f.type === 'image/jpeg' || f.type === 'image/png'
    );
    if (selected.length === 0) {
      setErrorMsg('Pilih gambar berformat JPG atau PNG.');
      return;
    }
    setImageList((prev) => [...prev, ...selected]);
    setErrorMsg(null);
    e.target.value = '';
  };

  const handleConvertImagesToPdf = async () => {
    if (isProcessing) return;
    setIsProcessing(true);
    setErrorMsg(null);
    try {
      const pdfBytes = await imagesToPdf(imageList);
      setResultBytes(pdfBytes, `images-${Date.now()}.pdf`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mengonversi gambar ke PDF.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'merge', label: 'PDF Merger', icon: FileText },
            { id: 'split', label: 'PDF Splitter', icon: Scissors },
            { id: 'img-to-pdf', label: 'Image to PDF', icon: ImageIcon },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setMode(tab.id as PdfMode);
                  setErrorMsg(null);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium border transition-colors ${
                  mode === tab.id
                    ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 border-transparent'
                    : 'border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                }`}
              >
                <Icon className="w-4 h-4" /> {tab.label}
              </button>
            );
          })}
        </div>

        <span className="inline-flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400">
          <ShieldCheck className="w-4 h-4" /> Diproses 100% lokal di browser (tanpa upload server)
        </span>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 space-y-4">
          {mode === 'merge' && (
            <>
              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1.5">
                  Pilih Beberapa File PDF (Minimal 2)
                </label>
                <input
                  type="file"
                  accept="application/pdf"
                  multiple
                  onChange={handleAddPdfs}
                  className="block w-full text-xs text-zinc-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-medium file:bg-zinc-900 file:text-white dark:file:bg-zinc-100 dark:file:text-zinc-950 cursor-pointer"
                />
              </div>

              <div className="space-y-1.5 max-h-64 overflow-y-auto">
                {pdfList.map((file, idx) => (
                  <div
                    key={`${file.name}-${idx}`}
                    className="flex items-center justify-between px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs"
                  >
                    <span className="truncate flex-1 pr-2">
                      {idx + 1}. {file.name}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => movePdfItem(idx, -1)}
                        disabled={idx === 0}
                        className="p-1 text-zinc-500 disabled:opacity-30"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => movePdfItem(idx, 1)}
                        disabled={idx === pdfList.length - 1}
                        className="p-1 text-zinc-500 disabled:opacity-30"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPdfList((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1 text-zinc-500 hover:text-red-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                disabled={pdfList.length < 2 || isProcessing}
                onClick={handleMerge}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-sm font-medium disabled:opacity-40"
              >
                {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Gabungkan PDF'}
              </button>
            </>
          )}

          {mode === 'split' && (
            <>
              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1.5">
                  Pilih File PDF Sumber
                </label>
                <input
                  type="file"
                  accept="application/pdf"
                  onChange={handleSelectSplitPdf}
                  className="block w-full text-xs text-zinc-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-medium file:bg-zinc-900 file:text-white dark:file:bg-zinc-100 dark:file:text-zinc-950 cursor-pointer"
                />
                {splitFile && (
                  <p className="text-[11px] text-zinc-500 mt-1.5">
                    {splitFile.name} • Total <strong>{totalPages}</strong> halaman
                  </p>
                )}
              </div>

              {totalPages > 0 && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-zinc-500 mb-1">Dari Halaman</label>
                    <input
                      type="number"
                      min={1}
                      max={totalPages}
                      value={startPage}
                      onChange={(e) => setStartPage(Number(e.target.value))}
                      className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-500 mb-1">Sampai Halaman</label>
                    <input
                      type="number"
                      min={1}
                      max={totalPages}
                      value={endPage}
                      onChange={(e) => setEndPage(Number(e.target.value))}
                      className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              )}

              <button
                type="button"
                disabled={!splitFile || isProcessing}
                onClick={handleSplit}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-sm font-medium disabled:opacity-40"
              >
                {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Ekstrak Halaman PDF'}
              </button>
            </>
          )}

          {mode === 'img-to-pdf' && (
            <>
              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1.5">
                  Pilih Gambar (JPG / PNG)
                </label>
                <input
                  type="file"
                  accept="image/jpeg,image/png"
                  multiple
                  onChange={handleAddImagesForPdf}
                  className="block w-full text-xs text-zinc-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-medium file:bg-zinc-900 file:text-white dark:file:bg-zinc-100 dark:file:text-zinc-950 cursor-pointer"
                />
              </div>

              <div className="space-y-1.5 max-h-64 overflow-y-auto">
                {imageList.map((img, idx) => (
                  <div
                    key={`${img.name}-${idx}`}
                    className="flex items-center justify-between px-3 py-2 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs"
                  >
                    <span className="truncate flex-1 pr-2">
                      Halaman {idx + 1}: {img.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => setImageList((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1 text-zinc-500 hover:text-red-500"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="button"
                disabled={imageList.length === 0 || isProcessing}
                onClick={handleConvertImagesToPdf}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-sm font-medium disabled:opacity-40"
              >
                {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Buat Dokumen PDF'}
              </button>
            </>
          )}
        </div>

        <div className="lg:col-span-7 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950 flex flex-col justify-between min-h-[420px]">
          {!outputPdfUrl ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center space-y-2">
              <FileText className="w-8 h-8 text-zinc-400" />
              <p className="text-sm font-medium">Preview Dokumen PDF</p>
              <p className="text-xs text-zinc-500 max-w-xs">
                Hasil penggabungan, pemisahan halaman, atau konversi gambar akan tampil langsung di sini sebelum diunduh.
              </p>
            </div>
          ) : (
            <div className="space-y-4 flex-1 flex flex-col">
              <iframe
                src={outputPdfUrl}
                title="PDF Preview"
                className="w-full flex-1 min-h-[340px] rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white"
              />
              <div className="flex justify-end">
                <a
                  href={outputPdfUrl}
                  download={outputFileName}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-950 text-xs font-medium"
                >
                  <Download className="w-4 h-4" /> Unduh {outputFileName}
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
