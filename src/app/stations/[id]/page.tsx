import { redirect } from 'next/navigation';

/** Station details now live on the Fasilitas page; keep old links working. */
export default async function StationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  redirect(`/facilities?station=${encodeURIComponent(id)}`);
}
