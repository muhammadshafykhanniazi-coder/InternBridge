// One list drives BOTH the sidebar menu and the routes in App.jsx.
// "permissions": the user needs ANY one of them (same rule as the server's authorizePermission).
// Permission codes match server/src/constants/permissions.js.
import {
  LayoutDashboard,
  UserRound,
  FileText,
  Briefcase,
  GraduationCap,
  ClipboardCheck,
  UsersRound,
  Award,
  CalendarClock,
  UserCog,
  SlidersHorizontal,
  BarChart3,
  ScrollText,
} from 'lucide-react';

export const NAV_ITEMS = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard, permissions: [] },

  // Student
  { path: '/profile', label: 'My profile', icon: UserRound, permissions: ['profile:update_own'], step: 8 },
  { path: '/documents', label: 'My documents', icon: FileText, permissions: ['documents:upload_own'], step: 8 },
  { path: '/opportunities', label: 'Opportunities', icon: Briefcase, permissions: ['opportunities:read'], step: 8 },

  // Staff
  { path: '/students', label: 'Students', icon: GraduationCap, permissions: ['profile:read'] },
  { path: '/reviews', label: 'Review queue', icon: ClipboardCheck, permissions: ['documents:review'], step: 8 },
  { path: '/assignments', label: 'Supervisor assignments', icon: UsersRound, permissions: ['assignments:manage', 'assignments:read'], step: 8 },
  { path: '/marks', label: 'Marks', icon: Award, permissions: ['marks:award_committee', 'marks:award_incharge', 'marks:award_faculty', 'marks:read'], step: 8 },
  { path: '/deadlines', label: 'Deadlines', icon: CalendarClock, permissions: ['deadlines:manage'], step: 8 },
  { path: '/users', label: 'Users', icon: UserCog, permissions: ['users:manage'], step: 8 },
  { path: '/marking-policy', label: 'Marking policy', icon: SlidersHorizontal, permissions: ['policy:manage'], step: 8 },
  { path: '/analytics', label: 'Analytics', icon: BarChart3, permissions: ['analytics:read'], step: 9 },
  { path: '/audit', label: 'Audit log', icon: ScrollText, permissions: ['audit:read'], step: 9 },
];

// The menu items a user may see.
export function visibleNavItems(can) {
  return NAV_ITEMS.filter((item) => item.permissions.length === 0 || can(...item.permissions));
}
