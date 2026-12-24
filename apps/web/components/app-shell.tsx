"use client";

/**
 * Facebook-style three-column app shell: left sidebar, top bar with search,
 * right rail, and mobile bottom navigation. Client-side for active-route
 * highlighting, keyboard search (Ctrl/Cmd+K) and the profile dropdown.
 * Part 2: session-aware — real user, real unread badges, real logout.
 */
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { NAV_ITEMS, toBnDigits } from "@kajkori/shared";
import { useAuth } from "../lib/auth";
import { fetchConversations, fetchNotifications } from "../lib/api";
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
  IconShield,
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
  const { isAdmin } = useAuth();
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
              </Link>
            </li>
          );
        })}
        {isAdmin && (
          <li>
            <Link
              href="/admin"
              className={`navItem ${pathname.startsWith("/admin") ? "active" : ""}`}
              aria-current={pathname.startsWith("/admin") ? "page" : undefined}
              onClick={onNavigate}
            >
              <span className="navIconWrap">
                <IconShield className="navIcon" />
              </span>
              <span className="navLabel">অ্যাডমিন</span>
            </Link>
          </li>
        )}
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

function useUnreadCounts(enabled: boolean) {
  const { user } = useAuth();
  const [notif, setNotif] = useState(0);
  const [msgs, setMsgs] = useState(0);

  const refresh = useCallback(async () => {
    if (!user || !enabled) {
      setNotif(0);
      setMsgs(0);
      return;
    }
    const [n, c] = await Promise.all([fetchNotifications(user.id), fetchConversations(user.id)]);
    setNotif(n.rows.filter((x) => !x.read_at).length);
    setMsgs(c.rows.reduce((sum, x) => sum + x.unread_count, 0));
  }, [user, enabled]);

  useEffect(() => {
    void refresh();
    if (!enabled) return;
    const t = setInterval(() => void refresh(), 30000);
    return () => clearInterval(t);
  }, [refresh, enabled]);

  return { notif, msgs, refresh };
}

function TopBar({ onOpenSearch }: { onOpenSearch: () => void }) {
  const router = useRouter();
  const { user, profile, isAdmin, signOut, loading } = useAuth();
  const { notif, msgs } = useUnreadCounts(Boolean(user));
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

  const displayName = profile?.full_name || user?.email || "ব্যবহারকারী";

  async function handleLogout() {
    setMenuOpen(false);
    await signOut();
    router.push("/login");
  }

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
          {msgs > 0 && <span className="iconBadge">{toBnDigits(msgs)}</span>}
        </Link>
        <Link href="/notifications" className="iconBtn" aria-label="নোটিফিকেশন">
          <IconBell />
          {notif > 0 && <span className="iconBadge">{toBnDigits(notif)}</span>}
        </Link>

        {loading ? (
          <span className="userBtn" aria-hidden>
            …
          </span>
        ) : user ? (
          <div className="userMenu" ref={menuRef}>
            <button className="userBtn" onClick={() => setMenuOpen((v) => !v)} aria-haspopup="menu" aria-expanded={menuOpen}>
              <Avatar name={displayName} src={profile?.avatar_url} size={36} />
              <span className="userBtnName">{displayName}</span>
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
                <Link href="/saved" role="menuitem" onClick={() => setMenuOpen(false)}>
                  <IconBookmark /> সেভ করা পোস্ট
                </Link>
                <Link href="/help" role="menuitem" onClick={() => setMenuOpen(false)}>
                  <IconHelp /> সাহায্য ও সাপোর্ট
                </Link>
                {isAdmin && (
                  <Link href="/admin" role="menuitem" onClick={() => setMenuOpen(false)}>
                    <IconShield /> অ্যাডমিন ড্যাশবোর্ড
                  </Link>
                )}
                <button role="menuitem" onClick={handleLogout}>
                  <IconLogout /> লগ আউট
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="topActions" style={{ gap: 8 }}>
            <Link href="/login" className="btn btnSoft btnSm">
              লগ ইন
            </Link>
            <Link href="/signup" className="btn btnPrimary btnSm">
              সাইন আপ
            </Link>
          </div>
        )}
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
            <span>{label}</span>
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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="appShell">
      <LeftSidebar />
      <div className="appBody">
        <TopBar onOpenSearch={() => setSearchOpen(true)} />
        <div className={`appMain ${wide ? "wide" : ""}`}>
          <main id="main" className={rail ? "appMainGrid" : ""}>
            <div className="feedColumn">{children}</div>
            {rail && <aside className="rightRail">{rail}</aside>}
          </main>
        </div>
      </div>
      <MobileNav />
      {searchOpen && <SearchOverlay onClose={() => setSearchOpen(false)} />}
    </div>
  );
}
