import { readYaml } from './content';

export interface Link { label: string; href: string }
export interface NavItem extends Link { key: 'work' | 'creator' | 'about' | 'contact' }
export interface Site {
  name: string;
  nav: NavItem[];
  social: Link[];
  contact: { email: string; intro: string };
  latestVideo: string;
  notFound: { line: string };
  descriptions: { contact: string; links: string; notFound: string; work: string };
}

export function loadSite(): Site {
  return readYaml<Site>('site.yaml');
}

/** The navigation, without Work when no case study is public. */
export function navItems(site: Site, hasWork: boolean): NavItem[] {
  return site.nav.filter((n) => hasWork || n.key !== 'work');
}
