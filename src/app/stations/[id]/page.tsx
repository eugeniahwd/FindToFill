'use client';

import React, { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Heart,
  MapPin,
  Star,
  Flag,
  PenLine,
  WifiOff,
  Droplet,
  Zap,
} from 'lucide-react';
import { stationService } from '@/lib/services/stationService';
import { reviewService } from '@/lib/services/reviewService';
import { communityService } from '@/lib/services/communityService';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useLocation } from '@/context/LocationContext';
import {
  Station,
  FacilityWithStatus,
  Review,
} from '@/lib/types';
import { FacilityCard } from '@/components/facility/FacilityCard';
import { ReviewSheet } from '@/components/review/ReviewSheet';
import { EmptyState } from '@/components/common/EmptyState';
import { BottomSheet } from '@/components/common/BottomSheet';
import { FacilityCardSkeleton } from '@/components/common/LoadingSkeleton';
import type { SubmitReviewResult } from '@/lib/services/reviewService';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function StationDetailPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const stationId = resolvedParams.id;

  const router = useRouter();
  const { user, requireAuth } = useAuth();
  const { showToast } = useToast();
  const { coords } = useLocation();

  const [station, setStation] = useState<Station | null>(null);
  const [facilities, setFacilities] = useState<FacilityWithStatus[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isFavorited, setIsFavorited] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showReportPicker, setShowReportPicker] = useState(false);
  const [hasLoadError, setHasLoadError] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    async function loadStationData() {
      setIsLoading(true);
      setHasLoadError(false);
      try {
        const [st, facs, revs] = await Promise.all([
          stationService.getStationById(stationId),
          stationService.getStationFacilities(stationId, coords),
          reviewService.getStationReviews(stationId),
        ]);

        setStation(st);
        setFacilities(facs);
        setReviews(revs);

        if (user) {
          const favs = await communityService.getFavorites();
          setIsFavorited(favs.includes(stationId));
        }
      } catch (err) {
        console.error('Error loading station detail', err);
        setHasLoadError(true);
      } finally {
        setIsLoading(false);
      }
    }
    loadStationData();
  }, [stationId, coords, user, loadAttempt]);

  const handleToggleFavorite = async () => {
    if (!requireAuth(`/stations/${stationId}`)) return;
    try {
      const nowFav = await communityService.setFavorite(stationId, !isFavorited);
      setIsFavorited(nowFav);
      showToast(
        nowFav
          ? `Stasiun ${station?.name} ditambahkan ke favorit.`
          : `Stasiun ${station?.name} dihapus dari favorit.`,
        'success'
      );
    } catch {
      showToast('Gagal memperbarui favorit.', 'error');
    }
  };

  const handleOpenReview = () => {
    if (!requireAuth(`/stations/${stationId}`)) return;
    setShowReviewModal(true);
  };

  const handleReviewSaved = ({ review }: SubmitReviewResult) => {
    // A new review goes on top; an edited one replaces its old version.
    setReviews((prev) => [review, ...prev.filter((r) => r.id !== review.id)]);
    setShowReviewModal(false);
  };

  if (isLoading) {
    return (
      <div className="p-4 flex flex-col gap-4">
        <FacilityCardSkeleton />
        <FacilityCardSkeleton />
      </div>
    );
  }

  if (hasLoadError) {
    return (
      <div className="p-4">
        <EmptyState
              icon={WifiOff}
              title="Gagal Memuat Stasiun"
              message="Periksa koneksi kamu lalu coba lagi."
              actionLabel="Coba lagi"
              onAction={() => setLoadAttempt((n) => n + 1)}
            />
      </div>
    );
  }

  if (!station) {
    return (
      <div className="p-6 text-center">
        <EmptyState
          title="Stasiun Tidak Ditemukan"
          message="Data stasiun yang kamu cari tidak tersedia."
          actionLabel="Kembali ke Beranda"
          onAction={() => router.push('/')}
        />
      </div>
    );
  }

  // No reviews yet: show no rating rather than an invented one.
  const averageRating =
    reviews.length > 0
      ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
      : '-';

  return (
    <div className="flex-1 flex flex-col p-4 gap-4 pb-28">
      {/* Top Navigation & Favorite Heart */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => router.back()}
          className="min-touch-target p-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center justify-center transition-colors"
          aria-label="Kembali"
        >
          <ArrowLeft size={18} />
        </button>

        <button
          onClick={handleToggleFavorite}
          className={`min-touch-target p-2.5 rounded-full border transition-all ${
            isFavorited
              ? 'bg-red-50 border-red-200 text-red-500'
              : 'bg-white border-slate-200 text-slate-400 hover:text-red-500'
          }`}
          aria-label={isFavorited ? 'Hapus dari favorit' : 'Tambah ke favorit'}
        >
          <Heart size={20} fill={isFavorited ? 'currentColor' : 'none'} />
        </button>
      </div>

      {/* Station Title & Line Badges */}
      <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-xs flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <MapPin size={20} className="text-[#00628C]" />
          <h1 className="text-xl font-bold text-navy">Stasiun {station.name}</h1>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {station.lines.map((line) => (
            <span
              key={line}
              className="text-xs px-2.5 py-1 rounded-lg bg-[#C8E6FF] text-[#00628C] font-semibold"
            >
              {line}
            </span>
          ))}
        </div>

        {/* Rating summary bar */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-50 mt-1">
          <div className="flex items-center gap-1.5 text-xs">
            <div className="flex items-center text-amber-500">
              <Star size={15} fill="currentColor" />
            </div>
            <span className="font-bold text-navy">{averageRating}</span>
            <span className="text-slate-400">({reviews.length} ulasan)</span>
          </div>

          <button
            onClick={handleOpenReview}
            className="min-touch-target text-xs font-semibold text-[#00628C] hover:underline flex items-center gap-1"
          >
            <PenLine size={13} />
            <span>Tulis Ulasan</span>
          </button>
        </div>
      </div>

      <section aria-labelledby="facility-list-heading" className="flex flex-col gap-3">
        <h2 id="facility-list-heading" className="text-xs font-bold text-slate-500 uppercase tracking-wider">
          Daftar Fasilitas ({facilities.length})
        </h2>
        {facilities.map((fac) => (
          <FacilityCard key={fac.id} facility={fac} />
        ))}
      </section>

      {/* Fixed Bottom Report CTA Button */}
      <div className="fixed bottom-16 left-0 right-0 z-30 flex justify-center px-4 pointer-events-none">
        <div className="w-full max-w-md pointer-events-auto">
          {facilities[0] && (
            <button
              type="button"
              onClick={() => setShowReportPicker(true)}
              className="min-touch-target w-full py-3.5 px-4 rounded-2xl bg-[#FFD233] text-[#011638] font-bold text-sm shadow-xl flex items-center justify-center gap-2 hover:bg-[#ffe066] active:scale-98 transition-all border-2 border-white"
            >
              <Flag size={18} className="text-[#9A6700]" />
              <span>Laporkan Kondisi Fasilitas</span>
            </button>
          )}
        </div>
      </div>

      <BottomSheet
        isOpen={showReportPicker}
        onClose={() => setShowReportPicker(false)}
        title="Pilih Fasilitas"
        description="Fasilitas mana yang ingin kamu laporkan?"
      >
        <div className="flex flex-col gap-2">
          {facilities.map((fac) => {
            const Icon = fac.type === 'water' ? Droplet : Zap;
            return (
              <a
                key={fac.id}
                href={`/report/${fac.id}`}
                className="min-touch-target p-3 rounded-xl border border-slate-200 flex items-center gap-3 hover:bg-slate-50"
              >
                <Icon size={18} className="text-[#00628C] shrink-0" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block text-sm font-bold text-navy">{fac.name}</span>
                  <span className="block text-xs text-slate-500">{fac.locationDetail || fac.platform}</span>
                </span>
              </a>
            );
          })}
        </div>
      </BottomSheet>

      {showReviewModal && (
        <ReviewSheet
          title={`Ulasan Stasiun ${station.name}`}
          description="Bagikan pengalaman kualitas air minum atau pengisian daya di stasiun ini."
          facilities={facilities}
          myReviews={reviews.filter((r) => r.userId === user?.id)}
          onClose={() => setShowReviewModal(false)}
          onSaved={handleReviewSaved}
        />
      )}
    </div>
  );
}
