'use client';

import { useApp } from '@/components/providers/AppProvider';

// Small client island so static page copy follows the language switch
// while page structure remains a Server Component.
export function Localized({ k, className = '', as: Tag = 'span' }) {
  const { t } = useApp();
  return <Tag className={className}>{t(k)}</Tag>;
}
