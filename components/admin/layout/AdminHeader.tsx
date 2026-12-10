"use client";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Bell, ChevronDown, LogOut, Search, Settings, User } from "lucide-react";
import AdminUserAvatar from "@/components/admin/shared/AdminUserAvatar";

export type AdminIdentity = { name: string; email: string; image?: string | null; role: string };

interface NotificationItem {
    id: string;
    title: string;
    description: string;
    time: string;
    unread: boolean;
    type: "order" | "stock" | "refund";
}

const emptySubscribe = () => () => { };

export default function AdminHeader({ user }: { user: AdminIdentity }) {
    const [query, setQuery] = useState<string>("");
    const [searchOpen, setSearchOpen] = useState<boolean>(false);
    const [notificationOpen, setNotificationOpen] = useState<boolean>(false);
    const [profileOpen, setProfileOpen] = useState<boolean>(false);
    const [notifications, setNotifications] = useState<NotificationItem[]>([]);

    const isMac = useSyncExternalStore(
        emptySubscribe,
        () => /Mac|iPhone|iPad|iPod/i.test(navigator.platform),
        () => false // Server snapshot (prevents hydration mismatch)
    );

    const isDark = true; // Replace with actual dark mode detection logic
    const searchContainerRef = useRef<HTMLDivElement | null>(null);
    const searchInputRef = useRef<HTMLInputElement | null>(null);
    const notificationRef = useRef<HTMLInputElement | null>(null);
    const profileRef = useRef<HTMLDivElement | null>(null);

    // Global keyboard shortcuts (Cmd/Ctrl + K and Escape) + outside click handling
    useEffect(() => {
        function handleKeyDown(e: KeyboardEvent): void {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
                e.preventDefault();
                searchInputRef.current?.focus();
                setSearchOpen(true);
                setNotificationOpen(false);
                setProfileOpen(false);
            } else if (e.key === "Escape") {
                setSearchOpen(false);
                setNotificationOpen(false);
                setProfileOpen(false);
                searchInputRef.current?.blur();
            }
        }

        function handleClickOutside(e: MouseEvent): void {
            const target = e.target as Node;
            if (
                searchContainerRef.current &&
                !searchContainerRef.current.contains(target)
            ) {
                setSearchOpen(false);
            }
            if (notificationRef.current && !notificationRef.current.contains(target)) {
                setNotificationOpen(false);
            }
            if (profileRef.current && !profileRef.current.contains(target)) {
                setProfileOpen(false);
            }
        }

        document.addEventListener("keydown", handleKeyDown);
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const unreadCount = useMemo(
        () => notifications.filter((n) => n.unread).length,
        [notifications]
    );

    function markAllRead(): void {
        setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
    }

    function markSingleRead(id: string): void {
        setNotifications((prev) =>
            prev.map((n) => (n.id === id ? { ...n, unread: false } : n))
        );
    }

    // Filter live quick-search results
    const searchResults = useMemo(() => {
        const q = query.trim().toLowerCase();
        console.log("Search query:", q);
        return [{
            id: '1',
            title: 'Sample Result',
            subtitle: 'This is a sample search result.',
            category: 'Order',
            meta: 'Meta Info'
        }];
        // if (!q) return QUICK_SEARCH_DATA.slice(0, 5);
        // return QUICK_SEARCH_DATA.filter(
        //     (item) =>
        //         item.title.toLowerCase().includes(q) ||
        //         item.subtitle.toLowerCase().includes(q) ||
        //         item.category.toLowerCase().includes(q)
        // );
    }, [query]);

    return (
        <header
            className={`sticky top-0 z-30 flex h-[72px] shrink-0 items-center justify-between gap-4 border-b px-4 backdrop-blur-md transition-colors duration-200 sm:px-8 ${isDark
                ? "border-[#FFFFF0]/10 bg-[#141417]/95 text-[#FFFFF0]"
                : "border-slate-200/80 bg-white/90 text-slate-900 shadow-[0_2px_8px_rgba(15,23,42,0.03)]"
                }`}
        >
            {/* Brand and global search */}
            <div className="flex min-w-0 flex-1 items-center gap-4 sm:gap-6">
                <div className="flex shrink-0 items-center gap-2.5" aria-label="Nexus Admin">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#EF4444] text-lg font-bold text-white shadow-sm shadow-red-950/30">A</span>
                    <span className="hidden leading-tight sm:block">
                        <span className="block text-sm font-bold tracking-[0.12em] text-[#FFFFF0] uppercase">Akshat Namkeen</span>
                        <span className="block text-[9px] font-semibold uppercase tracking-[0.2em] text-[#FFFFF0]/45">Admin Console</span>
                    </span>
                </div>
                {/* Global Search Input with Live Quick-Results Popover */}
                <div ref={searchContainerRef} className="group relative w-full max-w-md">
                    <Search
                        size={15}
                        aria-hidden="true"
                        className={`pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 transition-colors duration-200 ${isDark
                            ? "text-[#FFFFF0]/50 group-[:hover:not(:focus-within)]:text-[#FFFFF0] group-focus-within:text-[#EF4444]"
                            : "text-slate-400 group-[:hover:not(:focus-within)]:text-slate-700 group-focus-within:text-[#EF4444]"
                            }`}
                    />
                    <input
                        ref={searchInputRef}
                        type="search"
                        value={query}
                        onFocus={() => {
                            setSearchOpen(true);
                            setNotificationOpen(false);
                            setProfileOpen(false);
                        }}
                        onChange={(e) => {
                            setQuery(e.target.value);
                            setSearchOpen(true);
                        }}
                        aria-label="Search orders, products, customers"
                        placeholder="Search orders, products, customers..."
                        className={`h-10 w-full cursor-pointer rounded-lg border pl-10 pr-14 text-sm shadow-none transition-all duration-200 focus:cursor-text focus:outline-none ${isDark
                            ? "border-[#FFFFF0]/20 bg-[#141417]/90 text-[#FFFFF0] caret-[#EF4444] placeholder:text-[#FFFFF0]/50 hover:border-[#FFFFF0]/55 hover:shadow-[0_0_12px_rgba(255,255,255,0.14)] focus:border-[#EF4444] focus:text-[#EF4444] focus:placeholder:text-[#EF4444]/70 focus:shadow-none focus-visible:border-[#EF4444] focus-visible:ring-1 focus-visible:ring-[#EF4444] focus-visible:ring-offset-0"
                            : "border-slate-200 bg-slate-50/90 text-slate-900 caret-[#EF4444] placeholder:text-slate-400 hover:border-slate-300 hover:bg-white hover:shadow-xs focus:border-[#EF4444] focus:bg-white focus:text-[#EF4444] focus:placeholder:text-[#EF4444]/60 focus:shadow-none focus-visible:ring-1 focus-visible:ring-[#EF4444] focus-visible:ring-offset-0"
                            }`}
                    />
                    <kbd
                        className={`pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border px-1.5 py-0.5 text-[10px] font-semibold transition-colors sm:inline-block ${isDark
                            ? "border-[#FFFFF0]/15 bg-[#FFFFF0]/5 text-[#FFFFF0]/50 group-focus-within:border-[#EF4444]/40 group-focus-within:bg-[#EF4444]/10 group-focus-within:text-[#EF4444]"
                            : "border-slate-200 bg-white text-slate-400 group-focus-within:border-[#EF4444]/40 group-focus-within:bg-red-50 group-focus-within:text-[#EF4444]"
                            }`}
                    >
                        {isMac ? "⌘ K" : "Ctrl K"}
                    </kbd>

                    {/* Live Quick-Results Popover */}
                    {searchOpen && (
                        <div
                            role="listbox"
                            className={`absolute left-0 top-full z-40 mt-2 w-full overflow-hidden rounded-lg border shadow-2xl ${isDark
                                ? "border-[#FFFFF0]/15 bg-[#141417] text-[#FFFFF0]"
                                : "border-slate-200 bg-white text-slate-900"
                                }`}
                        >
                            <div
                                className={`flex items-center justify-between border-b px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider ${isDark
                                    ? "border-[#FFFFF0]/10 text-[#FFFFF0]/50"
                                    : "border-slate-100 text-slate-400"
                                    }`}
                            >
                                <span>{query.trim() ? "Matching Results" : "Quick Jump"}</span>
                                <span>{searchResults.length} found</span>
                            </div>
                            {searchResults.length > 0 ? (
                                <div
                                    className={`max-h-72 divide-y overflow-y-auto ${isDark ? "divide-[#FFFFF0]/10" : "divide-slate-100"
                                        }`}
                                >
                                    {searchResults.map((item) => (
                                        <button
                                            key={item.id}
                                            type="button"
                                            onClick={() => {
                                                setQuery(item.title);
                                                setSearchOpen(false);
                                            }}
                                            className={`flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors ${isDark ? "hover:bg-[#FFFFF0]/10" : "hover:bg-slate-50"
                                                }`}
                                        >
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2">
                                                    <span
                                                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${item.category === "Order"
                                                            ? "bg-[#EF4444]/15 text-[#EF4444]"
                                                            : isDark
                                                                ? "bg-[#FFFFF0]/10 text-[#FFFFF0]/75"
                                                                : "bg-slate-100 text-slate-600"
                                                            }`}
                                                    >
                                                        {item.category}
                                                    </span>
                                                    <span className="truncate text-xs font-semibold">
                                                        {item.title}
                                                    </span>
                                                </div>
                                                <p
                                                    className={`mt-0.5 truncate text-[11px] ${isDark ? "text-[#FFFFF0]/55" : "text-slate-500"
                                                        }`}
                                                >
                                                    {item.subtitle}
                                                </p>
                                            </div>
                                            <span
                                                className={`shrink-0 text-xs font-bold tabular-nums ${isDark ? "text-[#FFFFF0]/80" : "text-slate-700"
                                                    }`}
                                            >
                                                {item.meta}
                                            </span>
                                        </button>
                                    ))}
                                </div>
                            ) : (
                                <div
                                    className={`px-4 py-8 text-center text-xs ${isDark ? "text-[#FFFFF0]/50" : "text-slate-500"
                                        }`}
                                >
                                    No orders, products, or customers match &ldquo;{query}&rdquo;.
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Right: Notifications Bell + Divider + Admin Profile Dropdown */}
            <div className="flex shrink-0 items-center gap-2.5 sm:gap-3.5">
                {/* Notifications Bell */}
                <div ref={notificationRef} className="relative">
                    <button
                        type="button"
                        aria-label="Notifications"
                        aria-expanded={notificationOpen}
                        onClick={() => {
                            setNotificationOpen((prev) => !prev);
                            setProfileOpen(false);
                            setSearchOpen(false);
                        }}
                        className={`relative flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border transition-all duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#EF4444] ${isDark
                            ? `border-[#FFFFF0]/15 bg-[#141417] text-[#FFFFF0]/75 hover:border-[#FFFFF0]/45 hover:text-[#FFFFF0] hover:shadow-[0_0_12px_rgba(255,255,255,0.12)] ${notificationOpen
                                ? "border-[#EF4444] text-[#EF4444] ring-1 ring-[#EF4444]"
                                : ""
                            }`
                            : `border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 ${notificationOpen
                                ? "border-[#EF4444] text-[#EF4444] ring-1 ring-[#EF4444]"
                                : ""
                            }`
                            }`}
                    >
                        <Bell size={18} aria-hidden="true" />
                        {unreadCount > 0 && (
                            <span className="absolute right-2 top-2 flex h-2 w-2">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#EF4444] opacity-75" />
                                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#EF4444]" />
                            </span>
                        )}
                    </button>

                    {/* Notifications Dropdown */}
                    {notificationOpen && (
                        <div
                            role="menu"
                            className={`absolute right-0 top-full z-40 mt-2 w-80 overflow-hidden rounded-lg border shadow-xl ${isDark
                                ? "border-[#FFFFF0]/15 bg-[#141417] text-[#FFFFF0]"
                                : "border-slate-200 bg-white text-slate-900"
                                }`}
                        >
                            <div
                                className={`flex items-center justify-between border-b px-3.5 py-2.5 ${isDark ? "border-[#FFFFF0]/10" : "border-slate-100"
                                    }`}
                            >
                                <div className="flex items-center gap-2">
                                    <span
                                        className={`text-xs font-bold uppercase tracking-wider ${isDark ? "text-[#FFFFF0]/75" : "text-slate-600"
                                            }`}
                                    >
                                        Notifications
                                    </span>
                                    {unreadCount > 0 && (
                                        <span className="rounded-full bg-[#EF4444]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#EF4444]">
                                            {unreadCount} new
                                        </span>
                                    )}
                                </div>
                                {unreadCount > 0 && (
                                    <button
                                        type="button"
                                        onClick={markAllRead}
                                        className="cursor-pointer text-[11px] font-semibold text-[#EF4444] hover:underline"
                                    >
                                        Mark all read
                                    </button>
                                )}
                            </div>

                            <div
                                className={`divide-y ${isDark ? "divide-[#FFFFF0]/10" : "divide-slate-100"
                                    }`}
                            >
                                {notifications.map((item) => (
                                    <button
                                        key={item.id}
                                        type="button"
                                        onClick={() => markSingleRead(item.id)}
                                        className={`flex w-full cursor-pointer items-start gap-3 px-3.5 py-3 text-left transition-colors ${isDark ? "hover:bg-[#FFFFF0]/10" : "hover:bg-slate-50"
                                            }`}
                                    >
                                        <span
                                            className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.unread
                                                ? "bg-[#EF4444]"
                                                : isDark
                                                    ? "bg-[#FFFFF0]/15"
                                                    : "bg-slate-200"
                                                }`}
                                        />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center justify-between gap-2">
                                                <span
                                                    className={`truncate text-xs ${item.unread ? "font-bold" : "font-medium opacity-80"
                                                        }`}
                                                >
                                                    {item.title}
                                                </span>
                                                <span
                                                    className={`shrink-0 text-[10px] ${isDark ? "text-[#FFFFF0]/45" : "text-slate-400"
                                                        }`}
                                                >
                                                    {item.time}
                                                </span>
                                            </div>
                                            <p
                                                className={`mt-0.5 text-[11px] ${isDark ? "text-[#FFFFF0]/60" : "text-slate-500"
                                                    }`}
                                            >
                                                {item.description}
                                            </p>
                                        </div>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Admin Profile Dropdown */}
                <div ref={profileRef} className="relative">
                    <button
                        type="button"
                        aria-expanded={profileOpen}
                        onClick={() => {
                            setProfileOpen((prev) => !prev);
                            setNotificationOpen(false);
                            setSearchOpen(false);
                        }}
                        className={`flex h-10 cursor-pointer items-center gap-2.5 rounded-lg border py-1 pl-1.5 pr-2.5 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#EF4444] ${isDark
                            ? `border-[#FFFFF0]/15 bg-[#141417] hover:border-[#FFFFF0]/45 hover:shadow-[0_0_12px_rgba(255,255,255,0.12)] ${profileOpen ? "border-[#EF4444] ring-1 ring-[#EF4444]" : ""
                            }`
                            : `border-slate-200 bg-slate-50/70 hover:border-slate-300 hover:bg-white ${profileOpen ? "border-[#EF4444] ring-1 ring-[#EF4444]" : ""
                            }`
                            }`}
                    >
                        <AdminUserAvatar name={user.name} image={user.image} size="small" />
                        <div className="hidden min-w-0 sm:block">
                            <div
                                className={`max-w-36 truncate text-sm font-semibold leading-4 ${isDark ? "text-[#FFFFF0]" : "text-slate-800"
                                    }`}
                            >
                                {user.name}
                            </div>
                            <div
                                className={`mt-0.5 text-[10px] font-medium uppercase tracking-wider ${isDark ? "text-[#FFFFF0]/45" : "text-slate-400"
                                    }`}
                            >
                                {user.role}
                            </div>
                        </div>
                        <ChevronDown
                            size={14}
                            aria-hidden="true"
                            className={`hidden transition-transform duration-200 sm:block ${profileOpen ? "rotate-180" : ""
                                } ${isDark ? "text-[#FFFFF0]/55" : "text-slate-400"}`}
                        />
                    </button>

                    {/* Profile Menu Dropdown */}
                    {profileOpen && (
                        <div
                            role="menu"
                            className={`absolute right-0 top-full z-40 mt-2 w-56 overflow-hidden rounded-lg border shadow-xl ${isDark
                                ? "border-[#FFFFF0]/15 bg-[#141417] text-[#FFFFF0]"
                                : "border-slate-200 bg-white text-slate-900"
                                }`}
                        >
                            <div
                                className={`border-b px-3.5 py-2.5 ${isDark ? "border-[#FFFFF0]/10" : "border-slate-100"
                                    }`}
                            >
                                <p className="truncate text-sm font-semibold">{user.name}</p>
                                <p
                                    className={`truncate text-xs ${isDark ? "text-[#FFFFF0]/55" : "text-slate-500"
                                        }`}
                                >
                                    {user.email}
                                </p>
                            </div>
                            <div className="py-1">
                                <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                        setProfileOpen(false);
                                    }}
                                    className={`flex w-full cursor-pointer items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium transition-colors ${isDark ? "hover:bg-[#FFFFF0]/10" : "hover:bg-slate-50"
                                        }`}
                                >
                                    <User size={14} />
                                    Profile
                                </button>
                                <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                        setProfileOpen(false);
                                    }}
                                    className={`flex w-full cursor-pointer items-center gap-2.5 px-3.5 py-2 text-left text-xs font-medium transition-colors ${isDark ? "hover:bg-[#FFFFF0]/10" : "hover:bg-slate-50"
                                        }`}
                                >
                                    <Settings size={14} />
                                    Admin Settings
                                </button>
                            </div>
                            <div
                                className={`border-t py-1 ${isDark ? "border-[#FFFFF0]/10" : "border-slate-100"
                                    }`}
                            >
                                <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                        setProfileOpen(false);
                                    }}
                                    className={`flex w-full cursor-pointer items-center gap-2.5 px-3.5 py-2 text-left text-xs font-semibold text-[#EF4444] transition-colors ${isDark ? "hover:bg-[#EF4444]/15" : "hover:bg-red-50"
                                        }`}
                                >
                                    <LogOut size={14} />
                                    Sign out
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
