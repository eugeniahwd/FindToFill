'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Star, Heart, Award, Pencil, Lock, ChevronRight, WifiOff } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useLocation } from '@/context/LocationContext';
import { reviewService, type SubmitReviewResult } from '@/lib/services/reviewService';
import { communityService } from '@/lib/services/communityService';
import { stationService } from '@/lib/services/stationService';
import { Review, Station, FacilityWithStatus, Stamp } from '@/lib/types';
import { lineColor } from '@/lib/mock/exampleStations';
import { KRL_STATION_LINES } from '@/lib/mock/krlStations';
import { ReviewSheet } from '@/components/review/ReviewSheet';
import { EmptyState } from '@/components/common/EmptyState';
import { ListSkeleton } from '@/components/common/LoadingSkeleton';
import { StampMedal } from '@/components/common/StampMedal';
import { useManualStamps } from '@/components/common/useManualStamps';
import { formatTimeAgo } from '@/lib/utils/status';

const TABS = [
  { id: 'reviews', label: 'Ulasan' },
  { id: 'favorites', label: 'Favorit' },
  { id: 'stamps', label: 'Peta Stempel' },
] as const;
type Tab = (typeof TABS)[number]['id'];
type LoadState = 'loading' | 'ready' | 'error';

interface MyReview {
  review: Review;
  station: Station;
}

interface Favorite {
  station: Station;
  facilities: FacilityWithStatus[];
}

const LineHeading: React.FC<{ lineId: string; line: string }> = ({ lineId, line }) => (
  <h2 className="flex items-center gap-2 text-xs font-bold text-navy uppercase tracking-wider">
    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: lineColor(lineId) }} aria-hidden="true" />
    {line}
  </h2>
);

export default function CommunityPage() {
  const router = useRouter();
  const { user, requireAuth } = useAuth();
  const { showToast } = useToast();
  // `stations` are the database ones; `allStations` adds every other KRL station.
  const { stations, allStations } = useLocation();

  const [activeTab, setActiveTab] = useState<Tab>('reviews');
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [myReviews, setMyReviews] = useState<MyReview[]>([]);
  const [favorites, setFavorites] = useState<Favorite[]>([]);
  const [stamps, setStamps] = useState<Stamp[]>([]);
  const [editing, setEditing] = useState<(MyReview & { facilities: FacilityWithStatus[] }) | null>(null);

  // Deep link (/community?tab=stamps). Read after mount to keep SSR markup stable.
  useEffect(() => {
    const tab = new URLSearchParams(window.location.search).get('tab');
    if (TABS.some((t) => t.id === tab)) setActiveTab(tab as Tab);
  }, []);

  useEffect(() => {
    if (!user) return;
    let isCurrent = true;
    async function load(userId: string) {
      setLoadState('loading');
      try {
        // Only database stations can have reviews, favorites, or stamps.
        const [favoriteIds, userStamps, reviewsPerStation] = await Promise.all([
          communityService.getFavorites(),
          communityService.getUserStamps(),
          Promise.all(
            stations.map(async (station) =>
              (await reviewService.getStationReviews(station.id))
                .filter((review) => review.userId === userId)
                .map((review) => ({ review, station })),
            ),
          ),
        ]);
        const favoriteData = await Promise.all(
          favoriteIds.map(async (id) => {
            const [station, facilities] = await Promise.all([
              stationService.getStationById(id),
              stationService.getStationFacilities(id),
            ]);
            return station ? { station, facilities } : null;
          }),
        );
        if (!isCurrent) return;
        setStamps(userStamps);
        setMyReviews(reviewsPerStation.flat());
        setFavorites(favoriteData.filter((f): f is Favorite => f !== null));
        setLoadState('ready');
      } catch (err) {
        console.error('Error loading log data', err);
        if (isCurrent) setLoadState('error');
      }
    }
    load(user.id);
    return () => {
      isCurrent = false;
    };
  }, [user, stations, loadAttempt]);

  const removeFavorite = async (stationId: string) => {
    try {
      await communityService.setFavorite(stationId, false);
      setFavorites((prev) => prev.filter((f) => f.station.id !== stationId));
      showToast('Dihapus dari favorit.', 'success');
    } catch {
      showToast('Gagal mengubah favorit. Coba lagi.', 'error');
    }
  };

  const startEdit = async (item: MyReview) => {
    try {
      const facilities = await stationService.getStationFacilities(item.station.id);
      setEditing({ ...item, facilities });
    } catch {
      showToast('Gagal membuka ulasan. Coba lagi.', 'error');
    }
  };

  const handleReviewSaved = ({ review }: SubmitReviewResult) => {
    setMyReviews((prev) => prev.map((m) => (m.review.id === review.id ? { ...m, review } : m)));
    setEditing(null);
  };

  const { manualNames, toggle } = useManualStamps(user?.id);
  // Stamps that follow from what the user did: a report or review (server stamp), a review of
  // theirs, or a favorite. Derived on every render, so removing a favorite updates them at once.
  const awardedNames = new Set([
    ...stamps.flatMap((s) => stations.find((st) => st.id === s.stationId)?.name ?? []),
    ...myReviews.map((m) => m.station.name),
  ]);
  const favoriteNames = new Set(favorites.map((f) => f.station.name));
  const stampedNames = new Set(user ? [...awardedNames, ...favoriteNames, ...manualNames] : []);
  // The station just tapped, to animate it (not on page load). `count` restarts the animation.
  const [tapped, setTapped] = useState<{ name: string; added: boolean; count: number } | null>(null);
  const toggleStamp = (name: string) => {
    if (!requireAuth('/community?tab=stamps')) return;
    if (awardedNames.has(name)) {
      showToast('Stempel dari laporan atau ulasan tidak bisa dihapus.', 'info');
      return;
    }
    if (favoriteNames.has(name)) {
      showToast('Stempel ini dari favorit. Hapus dari favorit untuk melepasnya.', 'info');
      return;
    }
    setTapped((prev) => ({ name, added: !manualNames.includes(name), count: (prev?.count ?? 0) + 1 }));
    toggle(name);
  };
  const totalStations = allStations.length;
  const progress = totalStations ? Math.round((stampedNames.size / totalStations) * 100) : 0;

  // Reviews and favorites need an account; the tabs wait for the same load.
  const placeholder = !user ? null : loadState === 'loading' ? (
    <div role="status" aria-label="Memuat data kamu">
      <ListSkeleton count={2} />
    </div>
  ) : loadState === 'error' ? (
    <EmptyState
      icon={WifiOff}
      title="Gagal Memuat Data Kamu"
      message="Periksa koneksi kamu lalu coba lagi."
      actionLabel="Coba lagi"
      onAction={() => setLoadAttempt((n) => n + 1)}
    />
  ) : null;

  const signInPrompt = (title: string, message: string) => (
    <EmptyState
      icon={Lock}
      title={title}
      message={message}
      actionLabel="Masuk Akun"
      onAction={() => requireAuth('/community')}
    />
  );

  return (
    <div className="flex-1 flex flex-col p-4 gap-4 pb-16">
      <div>
        <h1 className="text-xl font-bold text-navy">Log</h1>
        <p className="text-xs text-slate-500">Ulasanmu, stasiun favorit, dan koleksi stempel.</p>
      </div>

      <div role="tablist" className="flex p-1 bg-slate-200/70 rounded-2xl">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`min-touch-target flex-1 py-2 text-xs font-bold rounded-xl transition-all ${
              activeTab === tab.id ? 'bg-white text-navy shadow-xs' : 'text-slate-600 hover:text-navy'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'reviews' &&
        (!user
          ? signInPrompt('Masuk untuk Melihat Ulasanmu', 'Ulasan yang kamu kirim akan terkumpul di sini.')
          : placeholder ?? (
              <div className="flex flex-col gap-4">
                {KRL_STATION_LINES.map(({ lineId, line, stations: names }) => {
                  const inLine = myReviews.filter((m) => names.includes(m.station.name));
                  return (
                    <section key={lineId} aria-label={line} className="flex flex-col gap-2">
                      <LineHeading lineId={lineId} line={line} />
                      {inLine.length === 0 && (
                        <p
                          className="bg-white p-3 rounded-xl border border-slate-100 border-l-4 text-xs text-slate-500"
                          style={{ borderLeftColor: lineColor(lineId) }}
                        >
                          Kamu belum memberikan ulasan di stasiun line ini.
                        </p>
                      )}
                      {inLine.map((item) => (
                        <article
                          key={item.review.id}
                          className="bg-white p-3 rounded-xl border border-slate-100 border-l-4 flex flex-col gap-1.5"
                          style={{ borderLeftColor: lineColor(lineId) }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-sm font-bold text-navy">Stasiun {item.station.name}</h3>
                            <span className="flex items-center gap-1 text-xs font-bold text-navy shrink-0">
                              <Star size={13} className="text-amber-500" fill="currentColor" aria-hidden="true" />
                              {item.review.rating}/5
                            </span>
                          </div>
                          <p className="text-xs text-slate-700">&ldquo;{item.review.comment}&rdquo;</p>
                          <div className="text-[11px] text-slate-500 flex justify-between gap-2">
                            <span className="truncate">{item.review.facilityName ?? 'Fasilitas stasiun'}</span>
                            <span className="shrink-0">
                              {formatTimeAgo(item.review.updatedAt ?? item.review.createdAt)}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            className="min-touch-target self-start px-3 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold flex items-center gap-1.5"
                            aria-label={`Ubah ulasan untuk ${item.review.facilityName ?? item.station.name}`}
                          >
                            <Pencil size={13} aria-hidden="true" />
                            <span>Ubah Ulasan</span>
                          </button>
                        </article>
                      ))}
                    </section>
                  );
                })}
              </div>
            ))}

      {activeTab === 'favorites' &&
        (!user
          ? signInPrompt('Masuk untuk Melihat Favorit', 'Simpan stasiun yang sering kamu kunjungi.')
          : placeholder ??
            (favorites.length === 0 ? (
              <EmptyState
                icon={Heart}
                title="Belum Ada Stasiun Favorit"
                message="Buka halaman Fasilitas dan ketuk ikon hati untuk menyimpan stasiun."
                actionLabel="Jelajahi Stasiun"
                onAction={() => router.push('/facilities')}
              />
            ) : (
              <div className="flex flex-col gap-3">
                {favorites.map(({ station, facilities }) => (
                  <div key={station.id} className="bg-white p-4 rounded-2xl border border-slate-100 flex flex-col gap-3">
                    <div className="flex items-start justify-between">
                      <h2 className="font-bold text-sm text-navy">Stasiun {station.name}</h2>
                      <button
                        onClick={() => removeFavorite(station.id)}
                        className="min-touch-target p-2 text-red-500"
                        aria-label="Hapus dari favorit"
                      >
                        <Heart size={20} fill="currentColor" />
                      </button>
                    </div>
                    <div className="flex justify-between p-2.5 rounded-xl bg-slate-50 text-xs">
                      <span className="text-slate-600">Status Fasilitas:</span>
                      <span className="font-bold text-[#2E7D32]">
                        {facilities.filter((f) => f.currentStatus === 'available').length} dari {facilities.length}{' '}
                        Siap Pakai
                      </span>
                    </div>
                    <a
                      href={`/facilities?station=${station.id}`}
                      className="min-touch-target rounded-xl bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center gap-1"
                    >
                      <span>Buka Detail Stasiun</span>
                      <ChevronRight size={14} />
                    </a>
                  </div>
                ))}
              </div>
            )))}

      {activeTab === 'stamps' &&
        (placeholder ?? (
          <div className="flex flex-col gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-100 flex flex-col gap-2">
              <h2 className="text-sm font-bold text-navy flex items-center gap-1.5">
                <Award size={18} className="text-[#9A6700]" />
                Koleksi Stempel Stasiun
              </h2>
              <p className="text-xs text-slate-500">
                {stampedNames.size} dari {totalStations} stasiun sudah dicoba. Favorit dan ulasanmu otomatis memberi
                stempel. Ketuk stasiun untuk memberi atau menghapus stempel. Stempel manual hanya tersimpan di perangkat ini.
              </p>
              <div className="w-full h-2.5 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full bg-[#FFD233] rounded-full" style={{ width: `${progress}%` }} />
              </div>
            </div>

            {KRL_STATION_LINES.map(({ lineId, line, stations: names }) => (
              <section key={lineId} aria-label={line} className="flex flex-col gap-2">
                <LineHeading lineId={lineId} line={line} />
                <ul className="grid grid-cols-3 gap-2">
                  {names.map((name) => {
                    const isStamped = stampedNames.has(name);
                    return (
                      <li key={name} className="flex">
                        <button
                          type="button"
                          onClick={() => toggleStamp(name)}
                          aria-pressed={isStamped}
                          className={`min-touch-target w-full p-2 rounded-xl border flex flex-col items-center gap-1 text-center active:scale-95 transition-transform ${
                            isStamped ? 'bg-[#E8F5E9] border-[#2E7D32]' : 'bg-white border-dashed border-slate-300'
                          }`}
                        >
                          <span
                            key={tapped?.name === name ? tapped.count : 0}
                            data-animation={tapped?.name === name ? (tapped.added ? 'in' : 'out') : undefined}
                            className="stamp-medal relative inline-flex"
                          >
                            <StampMedal ribbonColor={isStamped ? lineColor(lineId) : null} />
                            {tapped?.name === name &&
                              tapped.added &&
                              [0, 1, 2, 3, 4, 5].map((i) => <span key={i} className="stamp-sparkle" aria-hidden="true" />)}
                          </span>
                          <span className="text-[11px] font-semibold text-navy leading-tight">{name}</span>
                          <span className="sr-only">{isStamped ? 'sudah distempel' : 'belum distempel'}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        ))}

      {editing && (
        <ReviewSheet
          title={`Ulasan Stasiun ${editing.station.name}`}
          description="Ubah pengalamanmu di fasilitas ini."
          facilities={editing.facilities}
          myReviews={myReviews.filter((m) => m.station.id === editing.station.id).map((m) => m.review)}
          initialFacilityId={editing.review.facilityId}
          onClose={() => setEditing(null)}
          onSaved={handleReviewSaved}
        />
      )}
    </div>
  );
}
