'use client';

import React, { useEffect, useState } from 'react';
import { Heart, PenLine, Star } from 'lucide-react';
import { ReviewSheet } from '@/components/review/ReviewSheet';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { communityService } from '@/lib/services/communityService';
import { reviewService, type SubmitReviewResult } from '@/lib/services/reviewService';
import type { FacilityWithStatus, Review, Station } from '@/lib/types';

interface StationCommunityProps {
  station: Station;
  facilities: FacilityWithStatus[];
}

/** Lines, rating, review, and favorite for a database station. Render with key={station.id}. */
export const StationCommunity: React.FC<StationCommunityProps> = ({ station, facilities }) => {
  const { user, requireAuth } = useAuth();
  const { showToast } = useToast();
  const returnTo = `/facilities?station=${station.id}`;

  // null until loaded; a failed load must not look like "no reviews".
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [hasError, setHasError] = useState(false);
  const [isFavorited, setIsFavorited] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);

  useEffect(() => {
    let isCurrent = true;
    reviewService
      .getStationReviews(station.id)
      .then((all) => isCurrent && setReviews(all))
      .catch(() => isCurrent && setHasError(true));
    if (user) {
      communityService
        .getFavorites()
        .then((ids) => isCurrent && setIsFavorited(ids.includes(station.id)))
        .catch(() => {});
    }
    return () => {
      isCurrent = false;
    };
  }, [station.id, user]);

  const toggleFavorite = async () => {
    if (!requireAuth(returnTo)) return;
    try {
      const nowFav = await communityService.setFavorite(station.id, !isFavorited);
      setIsFavorited(nowFav);
      showToast(
        nowFav
          ? `Stasiun ${station.name} ditambahkan ke favorit.`
          : `Stasiun ${station.name} dihapus dari favorit.`,
        'success',
      );
    } catch {
      showToast('Gagal memperbarui favorit.', 'error');
    }
  };

  const handleReviewSaved = ({ review }: SubmitReviewResult) => {
    setReviews((prev) => [review, ...(prev ?? []).filter((r) => r.id !== review.id)]);
    setShowReviewModal(false);
  };

  const average = reviews?.length
    ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
    : '-';
  const summary = hasError ? 'Ulasan gagal dimuat' : reviews ? `(${reviews.length} ulasan)` : 'Memuat ulasan...';

  return (
    <div className="bg-white px-4 py-2 rounded-2xl border border-slate-100 flex items-center justify-between gap-2">
      <div className="flex items-center gap-1.5 text-xs min-w-0">
        <Star size={15} className="text-amber-500 shrink-0" fill="currentColor" aria-hidden="true" />
        <span className="font-bold text-navy">{average}</span>
        <span className="text-slate-500 truncate">{summary}</span>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => requireAuth(returnTo) && setShowReviewModal(true)}
          className="min-touch-target text-xs font-semibold text-[#00628C] flex items-center gap-1"
        >
          <PenLine size={13} aria-hidden="true" />
          <span>Tulis Ulasan</span>
        </button>
        <button
          type="button"
          onClick={toggleFavorite}
          aria-label={isFavorited ? 'Hapus dari favorit' : 'Tambah ke favorit'}
          className={`min-touch-target flex items-center justify-center ${isFavorited ? 'text-red-500' : 'text-slate-400'}`}
        >
          <Heart size={20} fill={isFavorited ? 'currentColor' : 'none'} />
        </button>
      </div>

      {showReviewModal && (
        <ReviewSheet
          title={`Ulasan Stasiun ${station.name}`}
          description="Bagikan pengalaman kualitas air minum atau pengisian daya di stasiun ini."
          facilities={facilities}
          myReviews={(reviews ?? []).filter((r) => r.userId === user?.id)}
          onClose={() => setShowReviewModal(false)}
          onSaved={handleReviewSaved}
        />
      )}
    </div>
  );
};
