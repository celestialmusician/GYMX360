import { CalendarCheck, ChartNoAxesCombined, CreditCard, Dumbbell, Gauge, Megaphone, MessageSquareText, Settings, TrendingUp, UserRound, UsersRound, WalletCards } from 'lucide-react';

/** Menu for each role. `tab` items also appear in the bottom bar on phones. */
export const NAV = {
  admin: [
    { to: '/admin', text: 'Dashboard', icon: Gauge, tab: true, end: true },
    { to: '/admin/members', text: 'Members', icon: UsersRound, tab: true },
    { to: '/admin/attendance', text: 'Attendance', icon: CalendarCheck, tab: true },
    { to: '/admin/payments', text: 'Payments', icon: CreditCard, tab: true, badge: 'pending' },
    { to: '/admin/trainers', text: 'Trainers', icon: Dumbbell },
    { to: '/admin/plans', text: 'Plans', icon: WalletCards },
    { to: '/admin/reports', text: 'Reports', icon: ChartNoAxesCombined },
    { to: '/admin/announcements', text: 'Announcements', icon: Megaphone },
    { to: '/admin/feedback', text: 'Feedback', icon: MessageSquareText },
    { to: '/admin/settings', text: 'Settings', icon: Settings },
  ],
  trainer: [
    { to: '/trainer', text: 'Dashboard', icon: Gauge, tab: true, end: true },
    { to: '/trainer/attendance', text: 'Attendance', icon: CalendarCheck, tab: true },
    { to: '/trainer/reports', text: 'Reports', icon: ChartNoAxesCombined, tab: true },
    { to: '/trainer/profile', text: 'Profile', icon: UserRound, tab: true },
    { to: '/trainer/feedback', text: 'Feedback', icon: MessageSquareText },
  ],
  member: [
    { to: '/member', text: 'Dashboard', icon: Gauge, tab: true, end: true },
    { to: '/member/progress', text: 'Progress', icon: TrendingUp, tab: true },
    { to: '/member/attendance', text: 'Visits', icon: CalendarCheck, tab: true },
    { to: '/member/membership', text: 'Membership', icon: WalletCards, tab: true },
    { to: '/member/reports', text: 'Reports', icon: ChartNoAxesCombined },
    { to: '/member/feedback', text: 'Feedback', icon: MessageSquareText },
    { to: '/member/profile', text: 'Profile', icon: UserRound },
  ],
};
export const PROFILE = { admin: '/admin/settings', trainer: '/trainer/profile', member: '/member/profile' };
