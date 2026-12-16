import { useAuth } from '@/lib/AuthContext';

export default function useCurrency() {
  const { user } = useAuth();
  return user?.currency || 'UAH';
}