"use client";

/**
 * Facebook-style three-column app shell: left sidebar, top bar with search,
 * right rail, and mobile bottom navigation. Client-side for active-route
 * highlighting, keyboard search (Ctrl/Cmd+K) and the profile dropdown.
 */
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { NAV_ITEMS } from "@kajkori/shared";
import { KajKoriLogo } from "./logo";
import Avatar from "./avatar";
import SearchOverlay from "./search-overlay";
import {
  IconBell,
  IconBookmark,
  IconBriefcase,
  IconChat,
  IconChevron,
  IconClose,
  IconGlobe,
  IconGrid,
  IconHelp,
  IconHome,
  IconLogout,
  IconMore,
  IconPeople,
  IconSearch,
  IconSettings,
  IconUser,
} from "./icons";

const ICONS: Record<string, (p: { className?: string }) => React.ReactElement> = {
  home: IconHome,
  search: IconSearch,
  people: IconPeople,
  briefcase: IconBriefcase,
  chat: IconChat,
  bell: IconBell,
  bookmark: IconBookmark,
  avatar: IconUser,
  settings: IconSettings,
  help: IconHelp,
};

function NavIcon({ name }: { name: string }) {
  const C = ICONS[name] ?? IconHome;
  return <C className="navIcon" />;
}

function LeftSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="leftSidebar" aria-label="প্রধান নেভিগেশন">
      <Link href="/" className="sidebarBrand" onClick={onNavigate}>
        <KajKoriLogo />
      </Link>
      <ul className="navList">
        {NAV_ITEMS.map((item) => {
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={`navItem ${active ? "active" : ""}`}
                aria-current={active ? "page" : undefined}
                onClick={onNavigate}
              >
                <span className="navIconWrap">
                  <NavIcon name={item.icon} />
                </span>
                <span className="navLabel">{item.labelBn}</span>
                {"badge" in item && item.badge ? (
                  <span className="navBadge">{item.badge}</span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="growCard">
        <div className="growArt" aria-hidden>
          <span>🚀</span>
        </div>
        <b>Grow Together with KajKori</b>
        <p>কাজ খুঁজুন, দক্ষতা শেয়ার করুন, ভবিষ্যৎ গড়ুন।</p>
        <Link href="/signup" className="btn btnPrimary btnBlock" onClick={onNavigate}>
          যোগ দিন <span aria-hidden>→</span>
        </Link>
      </div>
      <p className="sidebarFoot">© ২০২৬ KajKori. সর্বস্বত্ব সংরক্ষিত।</p>
    </nav>
  );
}

function TopBar({ onOpenSearch }: { onOpenSearch: () => void }) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  return (
    <header className="topBar">
      <Link href="/" className="topBrand" aria-label="KajKori হোম">
        <KajKoriLogo compact size={36} />
      </Link>

      <button className="searchTrigger" onClick={onOpenSearch} aria-label="খুঁজুন">
        <IconSearch />
        <span>কাজ, মানুষ বা স্কিল খুঁজুন…</span>
        <kbd>Ctrl + K</kbd>
      </button>

      <div className="topActions">
        <Link href="/find-people" className="iconBtn" aria-label="মানুষ খুঁজুন">
          <IconPeople />
        </Link>
        <Link href="/messages" className="iconBtn" aria-label="মেসেজ">
          <IconChat />
          <span className="iconBadge">৩</span>
        </Link>
        <Link href="/notifications" className="iconBtn" aria-label="নোটিফিকেশন">
          <IconBell />
          <span className="iconBadge">৫</span>
        </Link>
        <div className="userMenu" ref={menuRef}>
          <button
            className="userBtn"
            onClick={() => setMenuOpen((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
          >
            <Avatar name="রাকিন খান" size={36} />
            <span className="userBtnName">রাকিন খান</span>
            <IconChevron className="userBtnCaret" />
          </button>
          {menuOpen && (
            <div className="dropdown" role="menu">
              <Link href="/profile" role="menuitem" onClick={() => setMenuOpen(false)}>
                <IconUser /> আমার প্রোফাইল
              </Link>
              <Link href="/settings" role="menuitem" onClick={() => setMenuOpen(false)}>
                <IconSettings /> সেটিংস
              </Link>
              <Link href="/settings?tab=language" role="menuitem" onClick={() => setMenuOpen(false)}>
                <IconGlobe /> ভাষা: বাংলা
              </Link>
              <Link href="/saved" role="menuitem" onClick={() => setMenuOpen(false)}>
                <IconBookmark /> সেভ করা পোস্ট
              </Link>
              <Link href="/help" role="menuitem" onClick={() => setMenuOpen(false)}>
                <IconHelp /> সাহায্য ও সাপোর্ট
              </Link>
              <button
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  router.push("/login");
                }}
              >
                <IconLogout /> লগ আউট
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

function MobileNav() {
  const pathname = usePathname();
  const items = [
    { href: "/", label: "হোম", icon: IconHome },
    { href: "/find-work", label: "কাজ", icon: IconSearch },
    { href: "/find-people", label: "মানুষ", icon: IconPeople },
    { href: "/messages", label: "মেসেজ", icon: IconChat },
    { href: "/profile", label: "প্রোফাইল", icon: IconUser },
  ];
  return (
    <nav className="mobileNav" aria-label="মোবাইল নেভিগেশন">
      {items.map(({ href, label, icon: Icon }) => {
        const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
        return (
          <Link key={href} href={href} className={active ? "active" : ""} aria-current={active ? "page" : undefined}>
            <Icon />
            <small>{label}</small>
          </Link>
        );
      })}
    </nav>
  );
}

export default function AppShell({
  children,
  rail,
  wide = false,
}: {
  children: React.ReactNode;
  rail?: React.ReactNode;
  wide?: boolean;
}) {
  const [searchOpen, setSearchOpen] = useState(false);

  const openSearch = useCallback(() => setSearchOpen(true), []);
  const closeSearch = useCallback(() => setSearchOpen(false), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className={`appShell ${wide ? "wide" : ""}`}>
      <LeftSidebar />
      <div className="appMain">
        <TopBar onOpenSearch={openSearch} />
        <div className="appBody">
          <main className="feedColumn" id="main">
            {children}
          </main>
          {rail !== undefined && <aside className="rightRail">{rail}</aside>}
        </div>
      </div>
      <MobileNav />
      {searchOpen && <SearchOverlay onClose={closeSearch} />}
    </div>
  );
}

export { IconGrid, IconMore, IconClose };
