'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { SearchX, WifiOff } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { ExampleDataNotice } from '@/components/common/ExampleDataNotice';
import { isMockId } from '@/lib/mock/exampleStations';
import { FacilityFilter, FilterValue } from '@/components/common/FacilityFilter';
import { ListSkeleton } from '@/components/common/LoadingSkeleton';
import { FacilityCard } from '@/components/facility/FacilityCard';
import { StationHeader } from '@/components/layout/StationHeader';
import { useLocation } from '@/context/LocationContext';
import { stationService } from '@/lib/services/stationService';
import { FacilityWithStatus } from '@/lib/types';

type LoadState = 'loading' | 'ready' | 'error';

function matchesFilter(facility: FacilityWithStatus, filter: FilterValue): boolean {
  if (filter === 'all') return true;
  if (filter === 'available') return facility.currentStatus === 'available';
  return facility.type === filter;
}

export default function FacilitiesPage() {
  const { selectedStation, coords } = useLocation();

  const [facilities, setFacilities] = useState<FacilityWithStatus[]>([]);
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [filter, setFilter] = useState<FilterValue>('all');

  useEffect(() => {
    // Ignore a slow response for a station the user already left.
    let isCurrent = true;
    setLoadState('loading');
    stationService
      .getStationFacilities(selectedStation.id, coords)
      .then((all) => {
        if (!isCurrent) return;
        setFacilities(all);
        setLoadState('ready');
      })
      .catch((err) => {
        console.error('Error loading facilities', err);
        if (isCurrent) setLoadState('error');
      });
    return () => {
      isCurrent = false;
    };
  }, [selectedStation.id, coords, loadAttempt]);

  const visibleFacilities = useMemo(
    () =>
      facilities
        .filter((f) => matchesFilter(f, filter))
        .sort((a, b) => (a.distanceMeters ?? 0) - (b.distanceMeters ?? 0)),
    [facilities, filter],
  );

  const renderList = () => {
    if (loadState === 'loading') {
      return (
        <div role="status" aria-label="Memuat fasilitas">
          <ListSkeleton count={3} />
        </div>
      );
    }
    if (loadState === 'error') {
      return (
        <EmptyState
          icon={WifiOff}
          title="Gagal Memuat Fasilitas"
          message="Periksa koneksi kamu lalu coba lagi."
          actionLabel="Coba lagi"
          onAction={() => setLoadAttempt((n) => n + 1)}
        />
      );
    }
    if (facilities.length === 0) {
      return (
        <EmptyState
          title="Belum Ada Fasilitas"
          message="Belum ada data fasilitas untuk stasiun ini."
        />
      );
    }
    if (visibleFacilities.length === 0) {
      return (
        <EmptyState
          icon={SearchX}
          title="Tidak Ada yang Cocok"
          message="Tidak ada fasilitas yang cocok dengan filter ini."
          actionLabel="Hapus filter"
          onAction={() => setFilter('all')}
        />
      );
    }
    return visibleFacilities.map((facility) => (
      <FacilityCard key={facility.id} facility={facility} />
    ));
  };

  return (
    <div className="flex flex-col gap-3 p-4">
      <h2 className="text-xl font-bold text-navy">Fasilitas</h2>
      <StationHeader />
      {isMockId(selectedStation.id) && <ExampleDataNotice />}
      <FacilityFilter selected={filter} onChange={setFilter} />
      <div className="flex flex-col gap-3">{renderList()}</div>
    </div>
  );
}
