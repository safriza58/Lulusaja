import { useMemo, useState } from 'react';
import { BookOpen, Download, ExternalLink, Plus, Search, X } from 'lucide-react';
import type { DigitalLibraryItem, LibraryResourceCategory } from '../data/digitalLibrary';

interface DigitalLibraryViewProps {
  items: DigitalLibraryItem[];
  isAdmin: boolean;
  onAddItem?: (item: DigitalLibraryItem) => void;
}

const CATEGORIES: ('ALL' | LibraryResourceCategory)[] = [
  'ALL',
  'Panduan Persiapan',
  'Ringkasan TWK',
  'Rumus TIU',
  'Strategi TKP',
  'Checklist Belajar',
  'Manajemen Waktu',
  'Lembar Kerja',
  'Dokumen Resmi',
];

export function DigitalLibraryView({ items, isAdmin, onAddItem }: DigitalLibraryViewProps) {
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState<'ALL' | LibraryResourceCategory>('ALL');
  const [selected, setSelected] = useState<DigitalLibraryItem | null>(null);
  const [showAdd, setShowAdd] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newCat, setNewCat] = useState<LibraryResourceCategory>('Panduan Persiapan');
  const [newSummary, setNewSummary] = useState('');
  const [newContent, setNewContent] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (cat !== 'ALL' && item.category !== cat) return false;
      if (q && !item.title.toLowerCase().includes(q) && !item.summary.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [items, search, cat]);

  function handleDownload(item: DigitalLibraryItem) {
    const body = `${item.title}\nKategori: ${item.category}\nDiperbarui: ${item.updatedAt}\nSumber: LulusAja (Edukasi Independen)\n\n${item.content}\n`;
    const blob = new Blob([body], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${item.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleSubmitNew(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim() || !onAddItem) return;
    onAddItem({
      id: `lib-${Date.now()}`,
      title: newTitle.trim(),
      category: newCat,
      summary: newSummary.trim() || newContent.trim().slice(0, 120),
      content: newContent.trim(),
      estimatedReadMinutes: Math.max(2, Math.ceil(newContent.trim().split(/\s+/).length / 180)),
      isPremium: false,
      downloadable: true,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
    setNewTitle('');
    setNewSummary('');
    setNewContent('');
    setShowAdd(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF]">
            Ringkasan Orisinal · Lembar Kerja · Tautan Resmi .go.id
          </p>
          <h1 className="text-2xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-0.5">
            Perpustakaan Digital
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Akses buku saku rumus TIU, ringkasan TWK, strategi TKP, checklist belajar, dan dokumen referensi resmi.
          </p>
        </div>

        {isAdmin && onAddItem && (
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap self-start"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Pustaka
          </button>
        )}
      </div>

      {showAdd && (
        <form
          onSubmit={handleSubmitNew}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4"
        >
          <h2 className="text-base font-bold text-navy-900 dark:text-white">
            Tambah Materi Perpustakaan Digital
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Judul dokumen / ringkasan"
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            />
            <select
              value={newCat}
              onChange={(e) => setNewCat(e.target.value as LibraryResourceCategory)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
            >
              {CATEGORIES.filter((c) => c !== 'ALL').map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <input
            type="text"
            value={newSummary}
            onChange={(e) => setNewSummary(e.target.value)}
            placeholder="Ringkasan singkat (1 kalimat)"
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
          />
          <textarea
            rows={5}
            required
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            placeholder="Isi lengkap dokumen..."
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="rounded-lg bg-emerald-700 hover:bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
            >
              Simpan ke Perpustakaan
            </button>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="text-xs text-slate-500 hover:underline px-2"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari panduan, rumus, atau checklist..."
            className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <select
          aria-label="Filter kategori perpustakaan"
          value={cat}
          onChange={(e) => setCat(e.target.value as 'ALL' | LibraryResourceCategory)}
          className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c === 'ALL' ? 'Semua Kategori' : c}</option>
          ))}
        </select>
      </div>

      {/* Resource List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
          >
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {item.category} · {item.estimatedReadMinutes} mnt baca · {item.updatedAt}
              </p>
              <h2 className="text-base font-bold text-navy-900 dark:text-white mt-1">
                {item.title}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                {item.summary}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setSelected(item)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-3.5 py-1.5 text-xs font-semibold text-white"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Baca
              </button>
              {item.downloadable && (
                <button
                  type="button"
                  onClick={() => handleDownload(item)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  <Download className="h-3.5 w-3.5" />
                  Unduh TXT
                </button>
              )}
              {item.officialUrl && (
                <a
                  href={item.officialUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F766E] dark:text-[#2DD4BF] hover:underline ml-auto"
                >
                  Portal Resmi
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* In-app Reader Drawer / Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60">
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {selected.category} · {selected.estimatedReadMinutes} mnt baca · {selected.updatedAt}
                </p>
                <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC] mt-1">
                  {selected.title}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Tutup pembaca dokumen"
                onClick={() => setSelected(null)}
                className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="whitespace-pre-line text-sm leading-relaxed text-slate-700 dark:text-slate-200">
              {selected.content}
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2 pt-4 border-t border-slate-100 dark:border-slate-800">
              {selected.downloadable && (
                <button
                  type="button"
                  onClick={() => handleDownload(selected)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  <Download className="h-3.5 w-3.5" />
                  Unduh Lembar Kerja
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg bg-[#0F766E] hover:bg-[#115E59] px-4 py-2 text-xs font-semibold text-white"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
