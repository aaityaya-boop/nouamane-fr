import { permanentRedirect } from 'next/navigation';

/** The seasonal event now lives at /noel ("Les Fêtes NAY", 20 → 31 December 2026). */
export default async function NewYear2027Redirect({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  permanentRedirect(`/${locale}/noel`);
}
