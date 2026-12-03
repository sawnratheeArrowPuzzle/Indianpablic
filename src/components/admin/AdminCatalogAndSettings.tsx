import React, { useEffect, useRef, useState } from 'react';
import {
  Plus,
  Trash2,
  Check,
  AlertCircle,
  Upload,
  Image as ImageIcon,
  Crop,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Star,
  Cloud,
  Copy,
  RefreshCw,
  ShieldCheck,
  PlayCircle,
  ExternalLink,
} from 'lucide-react';
import { api } from '../../services/api';
import {
  deletePackageCoverByUrl,
  deletePackageFromFirestore,
  syncPackageToFirestore,
  uploadPackageCover,
} from '../../lib/firebase';
import { getSafeMediaSrc } from '../../lib/urlSafety';
import {
  extractYouTubeVideoId,
  getSafeVideoLink,
  getYouTubeThumbnailUrl,
  normalizeYouTubeInput,
} from '../../lib/youtube';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { PackageCoverImage } from '../common/PackageCoverImage';
import { PackageCoverCropModal } from './PackageCoverCropModal';
import type {
  AdminOverviewResponse,
  CloudinaryStatusResponse,
  Course,
  CourseLesson,
  Package,
} from '../../types/savvvn';

interface SharedAdminProps {
  data: AdminOverviewResponse;
  onReload: () => Promise<void>;
}

interface AdminPackagesProps extends SharedAdminProps {
  onOpenCloudinarySetup?: () => void;
}

function isAcceptedPackageImage(file: File): boolean {
  const mime = (file.type || '').toLowerCase().trim();
  if (
    mime === 'image/jpeg' ||
    mime === 'image/jpg' ||
    mime === 'image/png' ||
    mime === 'image/webp'
  ) {
    return true;
  }
  if (!mime || mime === 'application/octet-stream') {
    return /\.(jpe?g|png|webp)$/i.test(file.name || '');
  }
  return false;
}

export const AdminPackagesManager: React.FC<AdminPackagesProps> = ({
  data,
  onReload,
  onOpenCloudinarySetup,
}) => {
  const [editing, setEditing] = useState<Partial<Package> | null>(null);
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  const [benefitsText, setBenefitsText] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [pendingDeleteCovers, setPendingDeleteCovers] = useState<string[]>([]);
  const [unsavedUploadedCovers, setUnsavedUploadedCovers] = useState<string[]>([]);
  const [cropSourceFile, setCropSourceFile] = useState<File | null>(null);
  const [lastSelectedFile, setLastSelectedFile] = useState<File | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [pendingDeletePkg, setPendingDeletePkg] = useState<Package | null>(null);
  const [confirmRemoveCoverOpen, setConfirmRemoveCoverOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const sortedPackages = [...data.packages].sort((a, b) => a.sortOrder - b.sortOrder);

  const openNew = () => {
    setEditing({
      name: '',
      subtitle: '',
      description: '',
      price: 499,
      originalPrice: undefined,
      commissionRate: data.settings.defaultCommissionPercent,
      coverImageUrl: '',
      featured: false,
      active: true,
      sortOrder: sortedPackages.length + 1,
    });
    setSelectedCourseIds([]);
    setBenefitsText('');
    setLastSelectedFile(null);
    setPendingDeleteCovers([]);
    setUnsavedUploadedCovers([]);
    setUploadProgress(null);
    setMsg(null);
  };

  const openEdit = (pkg: Package) => {
    setEditing({ ...pkg });
    const mappedIds = data.packageCourses
      .filter((pc) => pc.packageId === pkg.id)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((pc) => pc.courseId);
    setSelectedCourseIds(mappedIds);
    setBenefitsText(pkg.benefits.join('\n'));
    setLastSelectedFile(null);
    setPendingDeleteCovers([]);
    setUnsavedUploadedCovers([]);
    setUploadProgress(null);
    setMsg(null);
  };

  const closeEditor = () => {
    if (unsavedUploadedCovers.length > 0) {
      void Promise.allSettled(unsavedUploadedCovers.map((url) => deletePackageCoverByUrl(url)));
    }
    setPendingDeleteCovers([]);
    setUnsavedUploadedCovers([]);
    setUploadProgress(null);
    setLastSelectedFile(null);
    setEditing(null);
  };

  const handleFileChosen = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!isAcceptedPackageImage(file)) {
      setMsg('Unsupported format. Please select a JPG, PNG, or WebP image.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setMsg('Selected image exceeds 10 MB. Please choose a smaller file.');
      return;
    }
    setMsg(null);
    setLastSelectedFile(file);
    setCropSourceFile(file);
  };

  const handleCropConfirmed = async (blob: Blob, mimeType: string) => {
    if (!editing) return;
    setCropSourceFile(null);
    setUploadingCover(true);
    setUploadProgress(0);
    setMsg(null);
    try {
      const previousUrl = editing.coverImageUrl || '';
      const key = editing.id || editing.name || 'package';
      const downloadUrl = await uploadPackageCover(key, blob, mimeType, (pct) => {
        setUploadProgress(pct);
      });
      setEditing((prev) => (prev ? { ...prev, coverImageUrl: downloadUrl } : prev));
      setUnsavedUploadedCovers((prev) => [...prev.filter((u) => u !== previousUrl), downloadUrl]);
      if (previousUrl && previousUrl !== downloadUrl) {
        if (unsavedUploadedCovers.includes(previousUrl)) {
          await deletePackageCoverByUrl(previousUrl);
        } else {
          setPendingDeleteCovers((prev) =>
            prev.includes(previousUrl) ? prev : [...prev, previousUrl]
          );
        }
      }
    } catch (err: any) {
      setMsg(err?.message || 'Could not upload cropped cover image.');
    } finally {
      setUploadingCover(false);
      setUploadProgress(null);
    }
  };

  const handleRemoveCover = async () => {
    if (!editing) return;
    const currentUrl = editing.coverImageUrl || '';
    setEditing({ ...editing, coverImageUrl: '' });
    setLastSelectedFile(null);
    if (currentUrl) {
      if (unsavedUploadedCovers.includes(currentUrl)) {
        setUnsavedUploadedCovers((prev) => prev.filter((u) => u !== currentUrl));
        await deletePackageCoverByUrl(currentUrl);
      } else {
        setPendingDeleteCovers((prev) =>
          prev.includes(currentUrl) ? prev : [...prev, currentUrl]
        );
      }
    }
  };

  const toggleCourseMapping = (courseId: string) => {
    setSelectedCourseIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    setMsg(null);
    const payload: Partial<Package> & { courseIds: string[] } = {
      ...editing,
      coverImageUrl: editing.coverImageUrl || '',
      benefits: benefitsText
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean),
      courseIds: selectedCourseIds,
    };
    try {
      const savedRes = editing.id
        ? await api.updatePackage(editing.id, payload)
        : await api.createPackage(payload);

      const mappedPackageCourses = selectedCourseIds.map((courseId, idx) => ({
        id: `pc-${savedRes.package.id}-${courseId}`,
        packageId: savedRes.package.id,
        courseId,
        sortOrder: idx + 1,
      }));
      await syncPackageToFirestore(savedRes.package, mappedPackageCourses);

      const toDelete = pendingDeleteCovers.filter(
        (url) => url && url !== savedRes.package.coverImageUrl
      );
      if (toDelete.length > 0) {
        await Promise.allSettled(toDelete.map((url) => deletePackageCoverByUrl(url)));
      }

      setPendingDeleteCovers([]);
      setUnsavedUploadedCovers([]);
      setEditing(null);
      await onReload();
    } catch (err: any) {
      setMsg(err?.message || 'Failed to save package');
    } finally {
      setBusy(false);
    }
  };

  const handleQuickToggle = async (pkg: Package, patch: Partial<Package>) => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await api.updatePackage(pkg.id, patch);
      await syncPackageToFirestore(res.package);
      await onReload();
    } catch (err: any) {
      setMsg(err?.message || 'Failed to update package');
    } finally {
      setBusy(false);
    }
  };

  const handleMoveOrder = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= sortedPackages.length) return;
    const nextOrder = [...sortedPackages];
    const [moved] = nextOrder.splice(index, 1);
    nextOrder.splice(targetIdx, 0, moved);
    setBusy(true);
    setMsg(null);
    try {
      const res = await api.reorderPackages(nextOrder.map((p) => p.id));
      await Promise.all(res.packages.map((p) => syncPackageToFirestore(p)));
      await onReload();
    } catch (err: any) {
      setMsg(err?.message || 'Failed to update package display order');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (pkg: Package) => {
    setBusy(true);
    setMsg(null);
    try {
      if (pkg.coverImageUrl) {
        await deletePackageCoverByUrl(pkg.coverImageUrl);
      }
      await api.deletePackage(pkg.id);
      await deletePackageFromFirestore(pkg.id);
      await onReload();
    } catch (err: any) {
      setMsg(err?.message || 'Failed to delete package');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0B1E36]">Manage Packages</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Upload package covers to Cloudinary, reorder display position, or hide/enable packages publicly.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onOpenCloudinarySetup && (
            <button
              type="button"
              onClick={onOpenCloudinarySetup}
              className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#0B1E36] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Cloud className="w-3.5 h-3.5 text-[#0D9488]" />
              <span>Cloudinary Setup</span>
            </button>
          )}
          <button
            type="button"
            onClick={openNew}
            className="px-4 py-2 rounded-lg bg-[#0B1E36] hover:bg-[#132f53] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Package</span>
          </button>
        </div>
      </div>

      {cropSourceFile && (
        <PackageCoverCropModal
          sourceFile={cropSourceFile}
          onCancel={() => setCropSourceFile(null)}
          onConfirm={handleCropConfirmed}
        />
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/*"
        onChange={handleFileChosen}
        className="hidden"
      />

      {msg && !editing && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{msg}</span>
        </div>
      )}

      {editing && (
        <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div className="font-display text-base font-bold text-[#0B1E36]">
              {editing.id ? `Edit ${editing.name}` : 'Add New Package'}
            </div>
            <button
              type="button"
              onClick={closeEditor}
              className="text-xs font-medium text-slate-500 hover:text-[#0B1E36] cursor-pointer"
            >
              Close
            </button>
          </div>

          {/* Package Cover Upload + Crop + Preview */}
          <div className="p-4 rounded-xl border border-slate-200 bg-[#F8FAFC] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-[#0B1E36]">
                  Package Cover Image (JPG, PNG, WebP · 16:10)
                </div>
                <div className="text-[11px] text-slate-500">
                  Stored securely on Cloudinary and displayed on public package cards.
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={uploadingCover}
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-2 rounded-lg bg-[#0B1E36] hover:bg-[#132f53] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{editing.coverImageUrl ? 'Replace Cover' : 'Upload Cover'}</span>
                </button>
                {lastSelectedFile && (
                  <button
                    type="button"
                    disabled={uploadingCover}
                    onClick={() => setCropSourceFile(lastSelectedFile)}
                    className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0B1E36] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Crop className="w-3.5 h-3.5" />
                    <span>Crop / Adjust</span>
                  </button>
                )}
                {editing.coverImageUrl && (
                  <button
                    type="button"
                    disabled={uploadingCover}
                    onClick={() => setConfirmRemoveCoverOpen(true)}
                    className="px-3 py-2 rounded-lg border border-red-200 bg-white text-xs font-semibold text-red-600 hover:bg-red-50 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
            </div>

            {uploadingCover ? (
              <div className="aspect-[16/10] max-w-sm rounded-lg border border-slate-200 bg-white px-6 flex flex-col items-center justify-center gap-2.5 text-xs text-slate-600">
                <div className="w-5 h-5 rounded-full border-2 border-[#0D9488] border-t-transparent animate-spin" />
                <span className="font-medium text-[#0B1E36]">
                  Uploading cover to Cloudinary{uploadProgress !== null ? ` (${uploadProgress}%)` : '...'}
                </span>
                <div className="w-full max-w-[220px] h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full bg-[#0D9488] transition-all duration-200"
                    style={{ width: `${uploadProgress ?? 10}%` }}
                  />
                </div>
              </div>
            ) : editing.coverImageUrl ? (
              <div className="max-w-sm rounded-lg overflow-hidden border border-slate-200 bg-white aspect-[16/10]">
                <PackageCoverImage
                  src={editing.coverImageUrl}
                  alt={editing.name || 'Package cover preview'}
                  fallbackMode="empty"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full max-w-sm aspect-[16/10] rounded-lg border-2 border-dashed border-slate-300 bg-white hover:border-[#0D9488] flex flex-col items-center justify-center gap-2 text-xs text-slate-500 transition-colors cursor-pointer"
              >
                <ImageIcon className="w-6 h-6 text-slate-400" />
                <span className="font-medium text-[#0B1E36]">Select Cover From Gallery / Computer</span>
                <span className="text-[11px] text-slate-400">JPG, PNG, or WebP (max 5 MB)</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Package Name</label>
              <input
                type="text"
                required
                value={editing.name || ''}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Price (INR ₹)</label>
              <input
                type="number"
                min={1}
                required
                value={editing.price || ''}
                onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono-num text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Display Order</label>
              <input
                type="number"
                min={1}
                value={editing.sortOrder ?? 1}
                onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono-num text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Subtitle</label>
              <input
                type="text"
                value={editing.subtitle || ''}
                onChange={(e) => setEditing({ ...editing, subtitle: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Original Price (Optional)</label>
              <input
                type="number"
                min={0}
                value={editing.originalPrice ?? ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    originalPrice: e.target.value ? Number(e.target.value) : undefined,
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono-num text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Commission Rate (%)</label>
              <input
                type="number"
                min={0}
                max={80}
                required
                value={editing.commissionRate ?? 25}
                onChange={(e) => setEditing({ ...editing, commissionRate: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono-num text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description (shown on Package Detail page)</label>
            <textarea
              rows={2}
              value={editing.description || ''}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Included Benefits (one per line)
              </label>
              <textarea
                rows={4}
                value={benefitsText}
                onChange={(e) => setBenefitsText(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Included Courses ({selectedCourseIds.length} selected)
              </label>
              <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-36 overflow-y-auto bg-[#F8FAFC]">
                {data.courses.length === 0 ? (
                  <div className="p-3 text-xs text-slate-500">No courses created yet.</div>
                ) : (
                  data.courses.map((course) => (
                    <label
                      key={course.id}
                      className="flex items-center gap-2.5 px-3 py-2 text-xs text-[#0B1E36] hover:bg-white cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedCourseIds.includes(course.id)}
                        onChange={() => toggleCourseMapping(course.id)}
                      />
                      <span className="truncate font-medium">{course.title}</span>
                    </label>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 text-sm">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={editing.active !== false}
                onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
              />
              <span>Enabled & Visible on Public Website</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(editing.featured)}
                onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
              />
              <span>Featured Package</span>
            </label>
          </div>

          {msg && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{msg}</span>
              </div>
              {onOpenCloudinarySetup && /cloudinary|secret/i.test(msg) && (
                <button
                  type="button"
                  onClick={onOpenCloudinarySetup}
                  className="px-2.5 py-1 rounded bg-[#0B1E36] text-white text-[11px] font-semibold cursor-pointer"
                >
                  Open Cloudinary Setup
                </button>
              )}
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={busy || uploadingCover}
              className="px-5 py-2.5 rounded-lg bg-[#0D9488] hover:bg-[#0f766e] text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
            >
              {busy ? 'Saving...' : 'Save Package'}
            </button>
            <button
              type="button"
              onClick={closeEditor}
              className="px-4 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {sortedPackages.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
          No packages created yet. Click Add Package to publish your first learning package.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {sortedPackages.map((pkg, idx) => {
            const courseCount = data.packageCourses.filter((pc) => pc.packageId === pkg.id).length;
            return (
              <div
                key={pkg.id}
                className={`bg-white rounded-xl overflow-hidden flex flex-col justify-between ${
                  pkg.featured ? 'border-2 border-[#6D28D9]' : 'border border-slate-200'
                }`}
              >
                <div>
                  <div className="aspect-[16/10] w-full bg-slate-100 border-b border-slate-200 overflow-hidden">
                    <PackageCoverImage
                      src={pkg.coverImageUrl}
                      alt={pkg.name}
                      fallbackMode="empty"
                    />
                  </div>

                  <div className="p-5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs text-slate-500">
                          Order #{pkg.sortOrder} · {pkg.active ? 'Visible' : 'Hidden'} · {courseCount} Courses
                        </div>
                        <h3 className="font-display text-lg font-bold text-[#0B1E36] mt-0.5">
                          {pkg.name}
                        </h3>
                      </div>
                      <span className="font-mono-num text-xl font-bold text-[#0B1E36] shrink-0">
                        ₹{pkg.price.toLocaleString('en-IN')}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 line-clamp-2">{pkg.description}</p>
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/60 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={busy || idx === 0}
                      onClick={() => handleMoveOrder(idx, -1)}
                      title="Move earlier"
                      className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-[#0B1E36] disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busy || idx === sortedPackages.length - 1}
                      onClick={() => handleMoveOrder(idx, 1)}
                      title="Move later"
                      className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-[#0B1E36] disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleQuickToggle(pkg, { active: !pkg.active })}
                      title={pkg.active ? 'Hide package' : 'Enable package'}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-[#0B1E36] cursor-pointer"
                    >
                      {pkg.active ? <Eye className="w-3.5 h-3.5 text-[#16A34A]" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleQuickToggle(pkg, { featured: !pkg.featured })}
                      title={pkg.featured ? 'Unfeature' : 'Feature package'}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-[#6D28D9] cursor-pointer"
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          pkg.featured ? 'fill-[#6D28D9] text-[#6D28D9]' : 'text-slate-400'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEdit(pkg)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#0B1E36] cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setPendingDeletePkg(pkg)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={confirmRemoveCoverOpen}
        title="Remove package cover image?"
        message="This will remove the current cover image from this package editor."
        confirmLabel="Yes, Remove Cover"
        cancelLabel="No, Keep Cover"
        tone="danger"
        onConfirm={async () => {
          setConfirmRemoveCoverOpen(false);
          await handleRemoveCover();
        }}
        onCancel={() => setConfirmRemoveCoverOpen(false)}
      />

      <ConfirmDialog
        open={Boolean(pendingDeletePkg)}
        title={`Remove package "${pendingDeletePkg?.name || ''}"?`}
        message="This permanently removes the package and its cover image from the website catalog. Existing member payment history remains intact."
        confirmLabel="Yes, Remove Package"
        cancelLabel="No, Cancel"
        tone="danger"
        busy={busy}
        onConfirm={async () => {
          if (!pendingDeletePkg) return;
          const target = pendingDeletePkg;
          setPendingDeletePkg(null);
          await handleDelete(target);
        }}
        onCancel={() => setPendingDeletePkg(null)}
      />
    </div>
  );
};

export const AdminCoursesAndMappingManager: React.FC<SharedAdminProps> = ({ data, onReload }) => {
  const [editingCourse, setEditingCourse] = useState<Partial<Course> | null>(null);
  const [lessons, setLessons] = useState<CourseLesson[]>([]);
  const [selectedPkgId, setSelectedPkgId] = useState<string>(data.packages[0]?.id || '');
  const [busy, setBusy] = useState(false);
  const [courseError, setCourseError] = useState<string | null>(null);
  const [pendingDeleteCourse, setPendingDeleteCourse] = useState<Course | null>(null);

  useEffect(() => {
    if (!data.packages.length) {
      setSelectedPkgId('');
      return;
    }
    if (!data.packages.some((p) => p.id === selectedPkgId)) {
      setSelectedPkgId(data.packages[0].id);
    }
  }, [data.packages, selectedPkgId]);

  const openNewCourse = () => {
    setCourseError(null);
    setEditingCourse({
      title: '',
      category: 'Video Editing',
      description: '',
      instructor: 'SavvvnLab Faculty',
      level: 'Beginner',
      thumbnail: '/src/assets/images/course_video_editing_1795281750455.jpg',
      active: true,
    });
    setLessons([
      {
        id: `les-${Date.now()}`,
        title: 'Module 1: Introduction',
        duration: '12:00',
        videoUrl: '',
        summary: 'Course overview and setup.',
        order: 1,
      },
    ]);
  };

  const openEditCourse = (c: Course) => {
    setCourseError(null);
    setEditingCourse({ ...c });
    setLessons([...c.lessons]);
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCourse) return;
    setBusy(true);
    setCourseError(null);
    try {
      const normalizedLessons = lessons.map((les, idx) => ({
        ...les,
        videoUrl: normalizeYouTubeInput(les.videoUrl || ''),
        order: les.order || idx + 1,
      }));
      const payload = { ...editingCourse, lessons: normalizedLessons };
      if (editingCourse.id) {
        await api.updateCourse(editingCourse.id, payload);
      } else {
        await api.createCourse(payload);
      }
      setEditingCourse(null);
      await onReload();
    } catch (err: any) {
      setCourseError(err?.message || 'Could not save course changes.');
    } finally {
      setBusy(false);
    }
  };

  const toggleCourseInPackage = async (courseId: string) => {
    if (!selectedPkgId) return;
    const currentIds = data.packageCourses
      .filter((pc) => pc.packageId === selectedPkgId)
      .map((pc) => pc.courseId);
    const nextIds = currentIds.includes(courseId)
      ? currentIds.filter((id) => id !== courseId)
      : [...currentIds, courseId];
    setBusy(true);
    setCourseError(null);
    try {
      await api.updatePackageCourses(selectedPkgId, nextIds);
      await onReload();
    } catch (err: any) {
      setCourseError(err?.message || 'Could not update package course mapping.');
    } finally {
      setBusy(false);
    }
  };

  const mappedCourseIds = new Set(
    data.packageCourses.filter((pc) => pc.packageId === selectedPkgId).map((pc) => pc.courseId)
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0B1E36]">
            Courses & YouTube Video Management
          </h2>
          <p className="text-xs text-slate-500">
            Attach YouTube video links or 11-character video IDs to any lesson; videos play securely inside unlocked member dashboards.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewCourse}
          className="px-4 py-2 rounded-lg bg-[#0B1E36] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Course</span>
        </button>
      </div>

      {courseError && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{courseError}</span>
        </div>
      )}

      {editingCourse && (
        <form onSubmit={handleSaveCourse} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="font-display text-base font-bold text-[#0B1E36]">
            {editingCourse.id ? `Edit Course: ${editingCourse.title}` : 'Create New Course'}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Course Title</label>
              <input
                type="text"
                required
                value={editingCourse.title || ''}
                onChange={(e) => setEditingCourse({ ...editingCourse, title: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <input
                type="text"
                required
                value={editingCourse.category || ''}
                onChange={(e) => setEditingCourse({ ...editingCourse, category: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Instructor</label>
              <input
                type="text"
                value={editingCourse.instructor || ''}
                onChange={(e) => setEditingCourse({ ...editingCourse, instructor: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Level</label>
              <select
                value={editingCourse.level || 'Beginner'}
                onChange={(e) =>
                  setEditingCourse({
                    ...editingCourse,
                    level: e.target.value as Course['level'],
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
            <div className="sm:col-span-9">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Course Cover Thumbnail URL (HTTPS or YouTube thumbnail)
              </label>
              <input
                type="text"
                value={editingCourse.thumbnail || ''}
                onChange={(e) => setEditingCourse({ ...editingCourse, thumbnail: e.target.value })}
                placeholder="https://... or /src/assets/images/..."
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-xs font-mono-num"
              />
            </div>
            <div className="sm:col-span-3">
              {(() => {
                const safeThumb = getSafeMediaSrc(editingCourse.thumbnail);
                return safeThumb ? (
                  <img
                    src={safeThumb}
                    alt="Course preview"
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-16 rounded-lg object-cover border border-slate-200"
                  />
                ) : (
                  <div className="w-full h-16 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-[11px] text-slate-400">
                    No Preview
                  </div>
                );
              })()}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <textarea
              rows={2}
              value={editingCourse.description || ''}
              onChange={(e) => setEditingCourse({ ...editingCourse, description: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#0B1E36]">
                Course Lessons & YouTube Video Links
              </span>
              <button
                type="button"
                onClick={() =>
                  setLessons([
                    ...lessons,
                    {
                      id: `les-${Date.now()}-${lessons.length + 1}`,
                      title: '',
                      duration: '15:00',
                      videoUrl: '',
                      summary: '',
                      order: lessons.length + 1,
                    },
                  ])
                }
                className="text-xs font-semibold text-[#0D9488] cursor-pointer"
              >
                + Add Lesson
              </button>
            </div>

            {lessons.map((les, idx) => {
              const ytId = extractYouTubeVideoId(les.videoUrl || '');
              const ytThumb = getYouTubeThumbnailUrl(les.videoUrl || '', 'mqdefault');
              const ytHqThumb = getYouTubeThumbnailUrl(les.videoUrl || '', 'hqdefault');
              const safeVideoHref = getSafeVideoLink(les.videoUrl || '');

              return (
                <div key={les.id} className="p-3 bg-slate-50 border border-slate-200 rounded-lg space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Lesson Title"
                      value={les.title}
                      onChange={(e) => {
                        const next = [...lessons];
                        next[idx] = { ...les, title: e.target.value };
                        setLessons(next);
                      }}
                      className="sm:col-span-2 px-3 py-1.5 rounded border border-slate-300 text-xs bg-white"
                    />
                    <input
                      type="text"
                      placeholder="Duration (e.g. 15:00)"
                      value={les.duration}
                      onChange={(e) => {
                        const next = [...lessons];
                        next[idx] = { ...les, duration: e.target.value };
                        setLessons(next);
                      }}
                      className="px-3 py-1.5 rounded border border-slate-300 font-mono-num text-xs bg-white"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="YouTube URL or Video ID (e.g. https://youtu.be/...)"
                      value={les.videoUrl || ''}
                      onChange={(e) => {
                        const next = [...lessons];
                        next[idx] = { ...les, videoUrl: e.target.value };
                        setLessons(next);
                      }}
                      onBlur={(e) => {
                        const normalized = normalizeYouTubeInput(e.target.value);
                        if (normalized !== (les.videoUrl || '')) {
                          const next = [...lessons];
                          next[idx] = { ...les, videoUrl: normalized };
                          setLessons(next);
                        }
                      }}
                      className="px-3 py-1.5 rounded border border-slate-300 text-xs font-mono-num bg-white"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        placeholder="Short summary"
                        value={les.summary}
                        onChange={(e) => {
                          const next = [...lessons];
                          next[idx] = { ...les, summary: e.target.value };
                          setLessons(next);
                        }}
                        className="flex-1 px-3 py-1.5 rounded border border-slate-300 text-xs bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => setLessons(lessons.filter((_, i) => i !== idx))}
                        aria-label="Remove lesson"
                        className="p-1.5 text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {ytId && ytThumb && (
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200/80 text-xs">
                      <div className="flex items-center gap-2.5">
                        <img
                          src={ytThumb}
                          alt={`YouTube preview ${ytId}`}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-16 h-10 rounded object-cover border border-slate-200 shrink-0"
                        />
                        <div className="text-slate-600">
                          <span className="inline-flex items-center gap-1 font-semibold text-[#16A34A]">
                            <PlayCircle className="w-3.5 h-3.5" />
                            YouTube Detected
                          </span>
                          <div className="font-mono-num text-[11px] text-slate-500">ID: {ytId}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        {ytHqThumb && (
                          <button
                            type="button"
                            onClick={() => setEditingCourse({ ...editingCourse, thumbnail: ytHqThumb })}
                            className="text-[11px] font-semibold text-[#0B1E36] hover:text-[#0D9488] underline cursor-pointer"
                          >
                            Use as Course Cover
                          </button>
                        )}
                        {safeVideoHref && (
                          <a
                            href={safeVideoHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[11px] font-semibold text-[#0D9488] inline-flex items-center gap-1 hover:underline"
                          >
                            <span>Open</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2 rounded-lg bg-[#0D9488] text-white text-xs font-semibold cursor-pointer"
            >
              {busy ? 'Saving...' : 'Save Course'}
            </button>
            <button
              type="button"
              onClick={() => setEditingCourse(null)}
              className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Courses List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {data.courses.map((c) => {
          const videosAttached = c.lessons.filter((l) => Boolean(getSafeVideoLink(l.videoUrl || ''))).length;
          return (
            <div key={c.id} className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="text-xs text-slate-500">
                  {c.category} · {c.lessons.length} Lessons · {c.level}
                </div>
                <h3 className="font-display text-base font-bold text-[#0B1E36]">{c.title}</h3>
                <p className="text-xs text-slate-600">{c.description}</p>
                <div className="text-[11px] font-medium pt-1">
                  <span className={videosAttached > 0 ? 'text-[#0D9488]' : 'text-amber-700'}>
                    {videosAttached}/{c.lessons.length} Lesson Video{c.lessons.length === 1 ? '' : 's'} Ready
                  </span>
                </div>
              </div>
              <div className="flex flex-col gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditCourse(c)}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#0B1E36] cursor-pointer"
                >
                  Edit & Videos
                </button>
                <button
                  type="button"
                  onClick={() => setPendingDeleteCourse(c)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <ConfirmDialog
        open={Boolean(pendingDeleteCourse)}
        title={`Delete course "${pendingDeleteCourse?.title || ''}"?`}
        message="This permanently removes this course and unlinks it from all learning packages."
        confirmLabel="Yes, Delete Course"
        cancelLabel="No, Cancel"
        tone="danger"
        busy={busy}
        onConfirm={async () => {
          if (!pendingDeleteCourse) return;
          setBusy(true);
          setCourseError(null);
          try {
            await api.deleteCourse(pendingDeleteCourse.id);
            setPendingDeleteCourse(null);
            await onReload();
          } catch (err: any) {
            setCourseError(err?.message || 'Could not delete course.');
            setPendingDeleteCourse(null);
          } finally {
            setBusy(false);
          }
        }}
        onCancel={() => setPendingDeleteCourse(null)}
      />

      {/* Package -> Course Mapping Matrix */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-[#0B1E36]">
              Assign Courses to Packages
            </h3>
            <p className="text-xs text-slate-500">
              Courses are never sold separately—select a package below to configure which courses it unlocks.
            </p>
          </div>
          <select
            value={selectedPkgId}
            onChange={(e) => setSelectedPkgId(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-sm font-medium text-[#0B1E36]"
          >
            {data.packages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (₹{p.price})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {data.courses.map((c) => {
            const checked = mappedCourseIds.has(c.id);
            return (
              <button
                key={c.id}
                type="button"
                disabled={busy}
                onClick={() => toggleCourseInPackage(c.id)}
                className={`p-3.5 rounded-lg border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                  checked
                    ? 'border-[#0D9488] bg-teal-50/40 text-[#0B1E36]'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <div>
                  <div className="text-sm font-semibold">{c.title}</div>
                  <div className="text-xs text-slate-500">{c.category}</div>
                </div>
                <div
                  className={`w-5 h-5 rounded flex items-center justify-center border ${
                    checked
                      ? 'bg-[#0D9488] border-[#0D9488] text-white'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  {checked && <Check className="w-3.5 h-3.5" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const AdminSettingsPanels: React.FC<
  SharedAdminProps & { mode: 'website' | 'upi' | 'commission' }
> = ({ data, onReload, mode }) => {
  const [form, setForm] = useState({ ...data.settings });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    setForm({ ...data.settings });
  }, [data.settings]);

  useEffect(() => {
    setMsg(null);
  }, [mode]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await api.updateSettings(form);
      await onReload();
      setMsg({ ok: true, text: 'Settings saved and applied.' });
    } catch (err: any) {
      setMsg({ ok: false, text: err?.message || 'Failed to save settings' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="max-w-2xl bg-white border border-slate-200 rounded-xl p-6 space-y-4">
      <h2 className="font-display text-lg font-bold text-[#0B1E36]">
        {mode === 'website'
          ? 'Website & Community Settings'
          : mode === 'upi'
          ? 'UPI Payment Configuration'
          : 'Commission & Withdrawal Rules'}
      </h2>

      {mode === 'website' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Site Name</label>
              <input
                type="text"
                value={form.siteName}
                onChange={(e) => setForm({ ...form, siteName: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tagline</label>
              <input
                type="text"
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Hero Headline</label>
            <input
              type="text"
              value={form.heroTitle}
              onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Hero Subtitle</label>
            <textarea
              rows={2}
              value={form.heroSubtitle}
              onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Support Email</label>
              <input
                type="email"
                value={form.supportEmail}
                onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Support Phone</label>
              <input
                type="text"
                value={form.supportPhone}
                onChange={(e) => setForm({ ...form, supportPhone: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">WhatsApp URL</label>
              <input
                type="url"
                value={form.whatsappUrl}
                onChange={(e) => setForm({ ...form, whatsappUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Telegram URL</label>
              <input
                type="url"
                value={form.telegramUrl}
                onChange={(e) => setForm({ ...form, telegramUrl: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
              />
            </div>
          </div>
        </>
      )}

      {mode === 'upi' && (
        <>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Official UPI ID (displayed at checkout)
            </label>
            <input
              type="text"
              required
              placeholder="yourbusiness@upi"
              value={form.upiId}
              onChange={(e) => setForm({ ...form, upiId: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono-num text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Payee Display Name</label>
            <input
              type="text"
              required
              value={form.upiPayeeName}
              onChange={(e) => setForm({ ...form, upiPayeeName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Custom Static QR Image URL (optional; leave blank for dynamic amount QR)
            </label>
            <input
              type="text"
              value={form.customUpiQrUrl}
              onChange={(e) => setForm({ ...form, customUpiQrUrl: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Payment Instructions</label>
            <textarea
              rows={3}
              value={form.upiInstructions}
              onChange={(e) => setForm({ ...form, upiInstructions: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
        </>
      )}

      {mode === 'commission' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Default Commission (%)
              </label>
              <input
                type="number"
                min={0}
                max={80}
                value={form.defaultCommissionPercent}
                onChange={(e) =>
                  setForm({ ...form, defaultCommissionPercent: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono-num text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Min Withdrawal (₹)
              </label>
              <input
                type="number"
                min={1}
                value={form.minWithdrawal}
                onChange={(e) => setForm({ ...form, minWithdrawal: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono-num text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Max Withdrawal (₹)
              </label>
              <input
                type="number"
                min={100}
                value={form.maxWithdrawal}
                onChange={(e) => setForm({ ...form, maxWithdrawal: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono-num text-sm"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-sm text-slate-700 cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={Boolean(form.autoApproveCommission)}
              onChange={(e) => setForm({ ...form, autoApproveCommission: e.target.checked })}
              className="mt-0.5"
            />
            <span>
              Automatically approve referral commissions upon UPI payment approval (if unchecked, commissions stay Pending until manual admin approval)
            </span>
          </label>
        </>
      )}

      {msg && (
        <div
          className={`p-3 rounded-lg text-xs flex items-center gap-2 ${
            msg.ok
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
              : 'bg-red-50 border border-red-200 text-red-700'
          }`}
        >
          {msg.ok ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
          <span>{msg.text}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={busy}
        className="px-6 py-2.5 rounded-lg bg-[#0B1E36] text-white text-sm font-semibold cursor-pointer"
      >
        {busy ? 'Saving...' : 'Save Settings'}
      </button>
    </form>
  );
};

export const AdminCommunicationAndSecurity: React.FC<
  SharedAdminProps & { mode: 'offers' | 'notifications' | 'support' | 'security' }
> = ({ data, onReload, mode }) => {
  const [offerTitle, setOfferTitle] = useState('');
  const [offerDesc, setOfferDesc] = useState('');
  const [offerHighlight, setOfferHighlight] = useState('');
  const [offerValid, setOfferValid] = useState('');

  const [ntfUserId, setNtfUserId] = useState('all');
  const [ntfTitle, setNtfTitle] = useState('');
  const [ntfMsg, setNtfMsg] = useState('');

  const [replyMap, setReplyMap] = useState<Record<string, { status: 'open' | 'in_progress' | 'resolved'; text: string }>>({});
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingDeleteOfferId, setPendingDeleteOfferId] = useState<string | null>(null);

  if (mode === 'offers') {
    return (
      <div className="space-y-6">
        {actionError && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setActionError(null);
            try {
              await api.createOffer({
                title: offerTitle,
                description: offerDesc,
                highlight: offerHighlight,
                validUntil: offerValid,
              });
              setOfferTitle('');
              setOfferDesc('');
              setOfferHighlight('');
              setOfferValid('');
              await onReload();
            } catch (err: any) {
              setActionError(err?.message || 'Failed to publish offer.');
            } finally {
              setBusy(false);
            }
          }}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 max-w-2xl"
        >
          <h2 className="font-display text-lg font-bold text-[#0B1E36]">Publish Offer</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Offer Title"
              value={offerTitle}
              onChange={(e) => setOfferTitle(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
            <input
              type="text"
              placeholder="Highlight (e.g. Weekend Bonus)"
              value={offerHighlight}
              onChange={(e) => setOfferHighlight(e.target.value)}
              className="px-3 py-2 rounded-lg border border-slate-300 text-sm"
            />
          </div>
          <input
            type="text"
            placeholder="Valid Until (e.g. 30 Nov 2026)"
            value={offerValid}
            onChange={(e) => setOfferValid(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
          <textarea
            rows={2}
            required
            placeholder="Offer description"
            value={offerDesc}
            onChange={(e) => setOfferDesc(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
          <button
            type="submit"
            disabled={busy}
            className="px-5 py-2 rounded-lg bg-[#0B1E36] text-white text-xs font-semibold cursor-pointer"
          >
            Publish Offer
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.offers.map((o) => (
            <div key={o.id} className="bg-white border border-slate-200 rounded-xl p-5 flex justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-[#6D28D9]">
                  {o.highlight} · {o.validUntil}
                </div>
                <div className="font-display font-bold text-[#0B1E36]">{o.title}</div>
                <p className="text-xs text-slate-600 mt-1">{o.description}</p>
              </div>
              <button
                type="button"
                onClick={() => setPendingDeleteOfferId(o.id)}
                className="text-xs font-semibold text-red-600 h-fit cursor-pointer"
              >
                Delete
              </button>
            </div>
          ))}
        </div>

        <ConfirmDialog
          open={Boolean(pendingDeleteOfferId)}
          title="Delete promotional offer?"
          message="This will remove the offer from the member dashboard immediately."
          confirmLabel="Yes, Delete Offer"
          cancelLabel="No, Cancel"
          tone="danger"
          busy={busy}
          onConfirm={async () => {
            if (!pendingDeleteOfferId) return;
            setBusy(true);
            setActionError(null);
            try {
              await api.deleteOffer(pendingDeleteOfferId);
              setPendingDeleteOfferId(null);
              await onReload();
            } catch (err: any) {
              setActionError(err?.message || 'Failed to delete offer.');
              setPendingDeleteOfferId(null);
            } finally {
              setBusy(false);
            }
          }}
          onCancel={() => setPendingDeleteOfferId(null)}
        />
      </div>
    );
  }

  if (mode === 'notifications') {
    return (
      <div className="space-y-6">
        {actionError && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setActionError(null);
            try {
              await api.broadcastNotification({
                userId: ntfUserId,
                title: ntfTitle,
                message: ntfMsg,
              });
              setNtfTitle('');
              setNtfMsg('');
              await onReload();
            } catch (err: any) {
              setActionError(err?.message || 'Failed to send notification.');
            } finally {
              setBusy(false);
            }
          }}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 max-w-2xl"
        >
          <h2 className="font-display text-lg font-bold text-[#0B1E36]">Send Notification</h2>
          <select
            value={ntfUserId}
            onChange={(e) => setNtfUserId(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          >
            <option value="all">All Members (Broadcast)</option>
            {data.members.map((m) => (
              <option key={m.uid} value={m.uid}>
                {m.displayName} ({m.email})
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            placeholder="Notification Title"
            value={ntfTitle}
            onChange={(e) => setNtfTitle(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
          <textarea
            rows={3}
            required
            placeholder="Message body"
            value={ntfMsg}
            onChange={(e) => setNtfMsg(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 text-sm"
          />
          <button
            type="submit"
            disabled={busy}
            className="px-5 py-2 rounded-lg bg-[#0D9488] text-white text-xs font-semibold cursor-pointer"
          >
            Send Notification
          </button>
        </form>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h3 className="font-display text-base font-bold text-[#0B1E36]">Recent Notifications</h3>
          {data.notifications.slice(0, 20).map((n) => (
            <div key={n.id} className="border-b border-slate-100 pb-3 text-xs">
              <div className="font-semibold text-[#0B1E36]">
                {n.title} <span className="font-normal text-slate-400">· Target: {n.userId}</span>
              </div>
              <p className="text-slate-600 mt-0.5">{n.message}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'support') {
    return (
      <div className="space-y-4">
        <h2 className="font-display text-lg font-bold text-[#0B1E36]">
          Support Tickets & Contact Inquiries ({data.tickets.length})
        </h2>
        {actionError && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </div>
        )}
        {data.tickets.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-500">
            No support tickets or contact inquiries yet.
          </div>
        ) : (
          data.tickets.map((t) => {
            const draft = replyMap[t.id] || { status: t.status, text: t.adminReply || '' };
            return (
              <div key={t.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs text-slate-500">
                      {t.name} ({t.email}) · {new Date(t.createdAt).toLocaleString('en-IN')}
                    </div>
                    <h3 className="font-display text-base font-bold text-[#0B1E36]">{t.subject}</h3>
                  </div>
                  <span className="text-xs font-semibold capitalize text-[#0D9488]">
                    {t.status.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-sm text-slate-700">{t.message}</p>

                <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-100">
                  <select
                    value={draft.status}
                    onChange={(e) =>
                      setReplyMap({
                        ...replyMap,
                        [t.id]: { ...draft, status: e.target.value as any },
                      })
                    }
                    className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Write official admin reply..."
                    value={draft.text}
                    onChange={(e) =>
                      setReplyMap({ ...replyMap, [t.id]: { ...draft, text: e.target.value } })
                    }
                    className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300 text-xs"
                  />
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      setActionError(null);
                      try {
                        await api.replySupportTicket(t.id, {
                          status: draft.status,
                          adminReply: draft.text,
                        });
                        await onReload();
                      } catch (err: any) {
                        setActionError(err?.message || 'Failed to update support ticket.');
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="px-4 py-1.5 rounded-lg bg-[#0B1E36] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                  >
                    Update
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    );
  }

  return (
    <div className="max-w-2xl bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      <div>
        <h2 className="font-display text-lg font-bold text-[#0B1E36]">
          Admin Security & Access Control
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Administrator privileges are strictly locked on both Firebase authentication rules and backend authorization to the primary owner Google account below. Other accounts always remain standard members.
        </p>
      </div>

      <div className="divide-y divide-slate-100 border-t border-slate-200">
        {data.adminAllowlist.map((email) => (
          <div key={email} className="py-3 flex items-center justify-between text-sm">
            <span className="font-mono-num text-[#0B1E36]">{email}</span>
            <span className="text-xs font-semibold text-[#6D28D9]">
              {email.toLowerCase() === 'sawn6849@gmail.com' ? 'Authorized Owner Admin' : 'Restricted'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const AdminCloudinarySettings: React.FC = () => {
  const [status, setStatus] = useState<CloudinaryStatusResponse | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [cloudName, setCloudName] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [apiSecret, setApiSecret] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [busy, setBusy] = useState(false);
  const [testingExisting, setTestingExisting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [confirmClearSessionOpen, setConfirmClearSessionOpen] = useState(false);

  const loadStatus = async () => {
    setLoadingStatus(true);
    try {
      const res = await api.getCloudinaryStatus();
      setStatus(res);
      if (res.cloudName && res.cloudName.trim().toLowerCase() !== 'savvvnlab') {
        setCloudName((prev) => prev || res.cloudName);
      }
    } catch (err: any) {
      setFeedback({ ok: false, text: err?.message || 'Unable to load Cloudinary status.' });
    } finally {
      setLoadingStatus(false);
    }
  };

  React.useEffect(() => {
    void loadStatus();
  }, []);

  const handleSaveAndTest = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const res = await api.configureCloudinary({
        cloudName: cloudName.trim(),
        apiKey: apiKey.trim(),
        apiSecret: apiSecret.trim(),
      });
      setStatus(res.status);
      // Clear sensitive API Secret input from client state immediately after server verification
      setApiSecret('');
      setShowSecret(false);
      setFeedback({ ok: true, text: res.message });
    } catch (err: any) {
      setFeedback({
        ok: false,
        text: err?.message || 'Could not verify Cloudinary credentials. Check your inputs and try again.',
      });
      await loadStatus();
    } finally {
      setBusy(false);
    }
  };

  const handleTestExisting = async () => {
    setTestingExisting(true);
    setFeedback(null);
    try {
      const res = await api.testCloudinaryConnection();
      setStatus(res.status);
      setFeedback({
        ok: res.ok,
        text: res.message || res.error || 'Connection verified successfully.',
      });
    } catch (err: any) {
      setFeedback({
        ok: false,
        text: err?.message || 'Active Cloudinary connection test failed.',
      });
      await loadStatus();
    } finally {
      setTestingExisting(false);
    }
  };

  const handleClearFields = () => {
    setCloudName('');
    setApiKey('');
    setApiSecret('');
    setShowSecret(false);
    setFeedback(null);
  };

  const handleClearSession = async () => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await api.clearCloudinarySession();
      setStatus(res.status);
      setCloudName(res.status.cloudName || '');
      setApiKey('');
      setApiSecret('');
      setShowSecret(false);
      setFeedback({
        ok: true,
        text: 'Session credentials cleared. Enter your Cloud Name, API Key, and API Secret below to configure again.',
      });
    } catch (err: any) {
      setFeedback({ ok: false, text: err?.message || 'Unable to clear session configuration.' });
    } finally {
      setBusy(false);
    }
  };

  const handleCopyEnvName = async (envName: string) => {
    try {
      await navigator.clipboard.writeText(envName);
      setCopiedKey(envName);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard blocked in restricted browser contexts
    }
  };

  const envVarsList: Array<{ key: string; isSet: boolean; hint: string }> = [
    {
      key: 'CLOUDINARY_CLOUD_NAME',
      isSet: Boolean(status?.envVarsConfigured.cloudName),
      hint: 'Your Cloudinary Cloud Name',
    },
    {
      key: 'CLOUDINARY_API_KEY',
      isSet: Boolean(status?.envVarsConfigured.apiKey),
      hint: 'Your Cloudinary API Key',
    },
    {
      key: 'CLOUDINARY_API_SECRET',
      isSet: Boolean(status?.envVarsConfigured.apiSecret),
      hint: 'Your Cloudinary API Secret (server-only)',
    },
  ];

  return (
    <div className="max-w-3xl space-y-6">
      {/* Live Status Header Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#0B1E36] text-white flex items-center justify-center shrink-0">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-[#0B1E36]">
                Cloudinary Media Configuration
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Used exclusively via signed server requests for Admin Package Cover Uploads.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {loadingStatus ? (
              <span className="text-xs font-medium text-slate-500">Checking status...</span>
            ) : status?.lastTestOk === false ? (
              <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-red-50 border border-red-200 text-red-700 inline-flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Verification Failed</span>
              </span>
            ) : status?.configured ? (
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-md inline-flex items-center gap-1.5 ${
                  status.source === 'env'
                    ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                    : 'bg-teal-50 border border-teal-200 text-teal-800'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                <span>
                  {status.source === 'env'
                    ? 'Connected (Platform Secrets)'
                    : 'Connected (Active Session)'}
                </span>
              </span>
            ) : (
              <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-800 inline-flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Not Configured</span>
              </span>
            )}
          </div>
        </div>

        {status?.lastTestOk === false && status?.lastTestError && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{status.lastTestError}</span>
          </div>
        )}

        {/* Active Configuration Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100 text-xs">
          <div className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200">
            <div className="text-slate-500">Active Cloud Name</div>
            <div className="font-mono-num font-semibold text-[#0B1E36] mt-0.5">
              {status?.cloudName || 'Not set'}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200">
            <div className="text-slate-500">API Key</div>
            <div className="font-mono-num font-semibold text-[#0B1E36] mt-0.5">
              {status?.apiKeyMasked || 'Not set'}
            </div>
          </div>
          <div className="p-3 rounded-lg bg-[#F8FAFC] border border-slate-200">
            <div className="text-slate-500">API Secret</div>
            <div className="font-semibold text-[#0B1E36] mt-0.5">
              {status?.hasApiSecret ? 'Loaded on Server (Hidden)' : 'Not set'}
            </div>
          </div>
        </div>

        {(status?.configured || status?.lastTestedAt) && (
          <div className="text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2 pt-1">
            <span>
              {status?.lastTestedAt ? (
                <>
                  Last verified: {new Date(status.lastTestedAt).toLocaleString('en-IN')}{' '}
                  {status.lastTestOk === true
                    ? '· Connection Passed'
                    : status.lastTestOk === false
                    ? `· Failed (${status.lastTestError || 'error'})`
                    : ''}
                </>
              ) : (
                'Credentials loaded on server. Click Test Active Connection to verify.'
              )}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {status?.source === 'session' && (
                <button
                  type="button"
                  disabled={busy || testingExisting}
                  onClick={() => setConfirmClearSessionOpen(true)}
                  className="px-3 py-1.5 rounded-lg border border-red-200 bg-white hover:bg-red-50 text-red-600 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Reset Session Config</span>
                </button>
              )}
              {status?.configured && (
                <button
                  type="button"
                  disabled={testingExisting || busy}
                  onClick={handleTestExisting}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[#0B1E36] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${testingExisting ? 'animate-spin' : ''}`} />
                  <span>{testingExisting ? 'Testing...' : 'Test Active Connection'}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Secure Input Form */}
      <form
        onSubmit={handleSaveAndTest}
        autoComplete="off"
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="font-display text-base font-bold text-[#0B1E36]">
              {status?.configured ? 'Enter or Replace Cloudinary Credentials' : 'Connect Cloudinary Account'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter your Cloud Name, API Key, and API Secret below to verify and activate uploads immediately. Your API Secret is never saved to browser storage, Firestore, or public responses.
            </p>
          </div>
          {(cloudName || apiKey || apiSecret) && (
            <button
              type="button"
              onClick={handleClearFields}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0B1E36] cursor-pointer shrink-0"
            >
              Clear Fields
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Cloud Name</label>
            <input
              type="text"
              required
              autoComplete="off"
              placeholder="Enter Cloudinary Cloud Name"
              value={cloudName}
              onChange={(e) => setCloudName(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono-num text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">API Key</label>
            <input
              type="text"
              required
              autoComplete="off"
              placeholder="Enter Cloudinary API Key"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono-num text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">API Secret</label>
          <div className="relative">
            <input
              type={showSecret ? 'text' : 'password'}
              required
              autoComplete="new-password"
              placeholder="Enter Cloudinary API Secret"
              value={apiSecret}
              onChange={(e) => setApiSecret(e.target.value)}
              className="w-full px-3 py-2 pr-10 rounded-lg border border-slate-300 font-mono-num text-sm"
            />
            <button
              type="button"
              aria-label={showSecret ? 'Hide API Secret' : 'Show API Secret'}
              onClick={() => setShowSecret((prev) => !prev)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-[#0B1E36] cursor-pointer"
            >
              {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {feedback && (
          <div
            className={`p-3 rounded-lg text-xs flex items-start gap-2 ${
              feedback.ok
                ? 'bg-emerald-50 border border-emerald-200 text-emerald-800'
                : 'bg-red-50 border border-red-200 text-red-700'
            }`}
          >
            {feedback.ok ? (
              <Check className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={busy || testingExisting}
            className="px-5 py-2.5 rounded-lg bg-[#0D9488] hover:bg-[#0f766e] text-white text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{busy ? 'Testing & Activating...' : 'Save and Test Connection'}</span>
          </button>
          <span className="text-[11px] text-slate-500">
            Admin-only access (`sawn6849@gmail.com`)
          </span>
        </div>
      </form>

      {/* Permanent Platform Secrets Setup Instructions */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h3 className="font-display text-base font-bold text-[#0B1E36]">
            Permanent Environment Secrets Setup
          </h3>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            For security, web applications cannot write or overwrite platform Environment Secrets programmatically. Clicking{' '}
            <strong>Save and Test Connection</strong> verifies and activates uploads immediately for the running server session. To make your credentials persist permanently across restarts and deployments, add these three Secrets in{' '}
            <strong>AI Studio &rarr; Settings &rarr; Secrets</strong> (or{' '}
            <strong>Netlify &rarr; Site Configuration &rarr; Environment Variables</strong>):
          </p>
        </div>

        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
          {envVarsList.map((item) => (
            <div
              key={item.key}
              className="px-4 py-3 bg-[#F8FAFC] flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <div>
                <div className="flex items-center gap-2">
                  <code className="font-mono-num font-bold text-[#0B1E36]">{item.key}</code>
                  <span
                    className={`font-semibold ${
                      item.isSet ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {item.isSet ? '· Set in Environment' : '· Missing in Environment'}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">{item.hint}</div>
              </div>
              <button
                type="button"
                onClick={() => handleCopyEnvName(item.key)}
                className="px-2.5 py-1.5 rounded-md border border-slate-300 bg-white hover:bg-slate-50 text-[#0B1E36] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                {copiedKey === item.key ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy Name</span>
                  </>
                )}
              </button>
            </div>
          ))}
        </div>

        <ol className="list-decimal list-inside text-xs text-slate-600 space-y-1.5">
          <li>Open your workspace <strong>Settings &rarr; Secrets</strong> panel in AI Studio (or your deployment host environment variables).</li>
          <li>Add <code>CLOUDINARY_CLOUD_NAME</code>, <code>CLOUDINARY_API_KEY</code>, and <code>CLOUDINARY_API_SECRET</code> using the exact names above.</li>
          <li>Save the Secrets and return here to click <strong>Re-test Connection</strong> to confirm permanent environment status.</li>
        </ol>
      </div>

      <ConfirmDialog
        open={confirmClearSessionOpen}
        title="Reset active Cloudinary session?"
        message="This will clear the temporary in-memory Cloudinary credentials until you enter and verify them again."
        confirmLabel="Yes, Reset Config"
        cancelLabel="No, Keep Config"
        tone="danger"
        busy={busy}
        onConfirm={async () => {
          setConfirmClearSessionOpen(false);
          await handleClearSession();
        }}
        onCancel={() => setConfirmClearSessionOpen(false)}
      />
    </div>
  );
};

