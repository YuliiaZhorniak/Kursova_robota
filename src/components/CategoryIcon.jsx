import { getCategoryIcon } from '@/lib/categoryIcons';

export default function CategoryIcon({ name, className }) {
  const Icon = getCategoryIcon(name);
  return <Icon className={className} strokeWidth={1.7} />;
}