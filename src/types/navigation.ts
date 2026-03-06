export interface NavItem {
  id: string;
  label: string;
  icon: string;
  href: string;
  badge?: string;
  children?: NavItem[];
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export interface UserProfile {
  name: string;
  email: string;
  role: string;
  avatarUrl?: string | null;
}
