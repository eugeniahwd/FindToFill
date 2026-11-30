import { redirect } from 'next/navigation';

/** The map page became the facility list; keep old links and bookmarks working. */
export default function MapPage() {
  redirect('/facilities');
}
