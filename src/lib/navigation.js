import {
  LayoutDashboard,
  ArrowLeftRight,
  Shapes,
  Wallet,
  ChartNoAxesCombined,
  Target,
  Repeat,
  UserRound,
} from 'lucide-react';

export const NAV_ITEMS = [
  { label: 'Огляд', path: '/', icon: LayoutDashboard },
  { label: 'Операції', path: '/transactions', icon: ArrowLeftRight },
  { label: 'Категорії', path: '/categories', icon: Shapes },
  { label: 'Бюджет', path: '/budget', icon: Wallet },
  { label: 'Аналітика', path: '/statistics', icon: ChartNoAxesCombined },
  { label: 'Цілі', path: '/goals', icon: Target },
  { label: 'Регулярні платежі', path: '/recurring', icon: Repeat },
  { label: 'Профіль', path: '/profile', icon: UserRound },
];

export const MOBILE_NAV_ITEMS = [
  { label: 'Огляд', path: '/', icon: LayoutDashboard },
  { label: 'Операції', path: '/transactions', icon: ArrowLeftRight },
  { label: 'Бюджет', path: '/budget', icon: Wallet },
  { label: 'Цілі', path: '/goals', icon: Target },
];