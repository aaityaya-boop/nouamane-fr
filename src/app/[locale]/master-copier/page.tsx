import { permanentRedirect } from 'next/navigation';

export default async function MasterCopierLegacyRedirect({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const currentLocale = ['fr', 'en', 'ar'].includes(locale) ? locale : 'fr';
  permanentRedirect(`/${currentLocale}/master-quality`);
}
