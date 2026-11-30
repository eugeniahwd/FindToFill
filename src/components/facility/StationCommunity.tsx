'use client';

import React, { useEffect, useState } from 'react';
import { Heart, PenLine, Star } from 'lucide-react';
import { ReviewSheet } from '@/components/review/ReviewSheet';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { communityService } from '@/lib/services/communityService';
import { reviewService, type SubmitReviewResult } from '@/lib/services/reviewService';
import type { FacilityWithStatus, Review, Station } from '@/lib/types';
import { formatTimeAgo } from '@/lib/utils/status';

interface StationCommunityProps {
  station: Station;
  facilities: FacilityWithStatus[];
  /** Page content shown between the rating bar and the review list. */
  children: React.ReactNode;
}

/** Rating, favorite, and reviews for a database station. Render with key={station.id}. */
export const StationCommunity: React.FC<StationCommunityProps> = ({ station, facilities, children }) => {
  const { user, requireAuth } = useAuth();
  const { showToast } = useToast();
  const returnTo = `/facilities?station=${station.id}`;

  // null until loaded; a failed load must not look like "no reviews".
  const [reviews, setReviews] = useState<Review[] | null>(null);
  const [hasError, setHasError] = useState(false);
  const [isFavorited, setIsFavorited] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  // Set when editing an existing review; undefined for "Tulis Ulasan".
  const [editFacilityId, setEditFacilityId] = useState<string | undefined>();
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    setHasError(false);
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
  }, [station.id, user, loadAttempt]);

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

  const openReview = (facilityId?: string) => {
    if (!requireAuth(returnTo)) return;
    setEditFacilityId(facilityId);
    setShowReviewModal(true);
  };

  return (
    <>
    <div className="bg-white px-4 py-2 rounded-2xl border border-slate-100 flex items-center justify-between gap-2">
      <div className="flex items-center gap-1.5 text-xs min-w-0">
        <Star size={15} className="text-amber-500 shrink-0" fill="currentColor" aria-hidden="true" />
        <span className="font-bold text-navy">{average}</span>
        <span className="text-slate-500 truncate">{summary}</span>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => openReview()}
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

    </div>

      {children}

      <section aria-labelledby="review-list-heading" className="flex flex-col gap-2">
        <h2 id="review-list-heading" className="text-sm font-bold text-navy">
          Ulasan Penumpang
        </h2>
        {hasError ? (
          <button
            type="button"
            onClick={() => setLoadAttempt((n) => n + 1)}
            className="min-touch-target rounded-xl bg-white border border-slate-200 text-xs text-slate-600"
          >
            Ulasan gagal dimuat. Ketuk untuk coba lagi.
          </button>
        ) : reviews === null ? (
          <p role="status" className="text-xs text-slate-500">
            Memuat ulasan...
          </p>
        ) : reviews.length === 0 ? (
          <p className="bg-white p-3 rounded-xl border border-slate-100 text-xs text-slate-500">
            Belum ada ulasan. Jadilah yang pertama mengulas fasilitas di stasiun ini.
          </p>
        ) : (
          reviews.map((review) => (
            <article key={review.id} className="bg-white p-3 rounded-xl border border-slate-100 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-navy">
                <span>{review.userId === user?.id ? 'Ulasanmu' : 'Penumpang KRL'}</span>
                <span className="flex items-center gap-1">
                  <Star size={13} className="text-amber-500" fill="currentColor" aria-hidden="true" />
                  {review.rating}/5
                </span>
              </div>
              <p className="text-xs text-slate-700">&ldquo;{review.comment}&rdquo;</p>
              <div className="text-[11px] text-slate-500 flex justify-between gap-2">
                <span className="truncate">{review.facilityName ?? 'Fasilitas stasiun'}</span>
                <span className="shrink-0">{formatTimeAgo(review.updatedAt ?? review.createdAt)}</span>
              </div>
              {review.userId === user?.id && (
                <button
                  type="button"
                  onClick={() => openReview(review.facilityId)}
                  className="min-touch-target self-start px-3 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
                >
                  Ubah Ulasan
                </button>
              )}
            </article>
          ))
        )}
      </section>

      {showReviewModal && (
        <ReviewSheet
          title={`Ulasan Stasiun ${station.name}`}
          description="Bagikan pengalaman kualitas air minum atau pengisian daya di stasiun ini."
          facilities={facilities}
          myReviews={(reviews ?? []).filter((r) => r.userId === user?.id)}
          initialFacilityId={editFacilityId}
          onClose={() => setShowReviewModal(false)}
          onSaved={handleReviewSaved}
        />
      )}
    </>
  );
};
