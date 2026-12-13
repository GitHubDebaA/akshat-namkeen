"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
    Activity,
    Clock3,
    Download,
    Eye,
    Globe2,
    LogIn,
    MapPin,
    MousePointer2,
    RefreshCw,
    Search,
    type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import AdminListToolbar from "@/components/admin/shared/AdminListToolbar";
import { Input } from "@/components/ui/input";
import {
    Combobox,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxInput,
    ComboboxItem,
    ComboboxList,
} from "@/components/ui/combobox";
import { loadCustomerInsights } from "./actions";
import type {
    ActivityFilter,
    ActivityRange,
    getCustomerInsights,
} from "@/lib/admin/customer-insights";

export type InsightsPayload = Awaited<ReturnType<typeof getCustomerInsights>>;
type ActivityEvent = InsightsPayload["events"][number];

function escapeHtml(value: string) {
    return value.replace(/[&<>"']/g, (character) => {
        if (character === "&") return "&amp;";
        if (character === "<") return "&lt;";
        if (character === ">") return "&gt;";
        if (character === '"') return "&quot;";
        return "&#39;";
    });
}

function CustomerLocationMap({
    locations,
}: {
    locations: InsightsPayload["locations"];
}) {
    const mapElement = useRef<HTMLDivElement>(null);
    const locationKey = JSON.stringify(locations);

    useEffect(() => {
        const element = mapElement.current;
        if (!element || locations.length === 0) return;
        let cancelled = false;
        let map: import("leaflet").Map | null = null;
        void import("leaflet").then((L) => {
            if (cancelled) return;
            map = L.map(element, { scrollWheelZoom: false }).setView([20, 0], 2);
            L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
                attribution:
                    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
                maxZoom: 18,
            }).addTo(map);
            locations.forEach((location) => {
                const label =
                    [location.city, location.region, location.country]
                        .filter(Boolean)
                        .join(", ") || "Approximate location";
                L.circleMarker([location.latitude, location.longitude], {
                    radius: Math.min(22, 7 + Math.sqrt(location.sessions) * 2),
                    color: "#fff",
                    weight: 2,
                    fillColor: "#c62828",
                    fillOpacity: 0.82,
                })
                    .addTo(map!)
                    .bindPopup(
                        `<strong>${escapeHtml(label)}</strong><br>${location.sessions} session${location.sessions === 1 ? "" : "s"
                        }`
                    );
            });
            if (locations.length > 1) {
                const bounds = L.latLngBounds(
                    locations.map(
                        (location) =>
                            [location.latitude, location.longitude] as [number, number]
                    )
                );
                map.fitBounds(bounds, { padding: [32, 32], maxZoom: 5 });
            }
        });
        return () => {
            cancelled = true;
            map?.remove();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [locationKey]);

    return (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-2 border-b border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="flex items-center gap-2 text-lg font-bold text-slate-800">
                        <Globe2 size={18} aria-hidden="true" /> Visitor locations
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                        Approximate areas from IP-based location · grouped by rounded
                        coordinates
                    </p>
                </div>
                <span className="text-xs font-semibold text-slate-600">
                    {locations
                        .reduce((total, location) => total + location.sessions, 0)
                        .toLocaleString()}{" "}
                    mapped sessions
                </span>
            </div>
            {locations.length ? (
                <div
                    ref={mapElement}
                    className="h-[360px] w-full bg-slate-100"
                    aria-label="Map showing approximate visitor locations"
                />
            ) : (
                <div className="flex min-h-52 flex-col items-center justify-center gap-2 px-5 text-center text-sm text-slate-500">
                    <MapPin size={22} aria-hidden="true" />
                    <p>No location data for this period yet.</p>
                    <p className="text-xs">
                        New visits on the Vercel-hosted site will appear here when
                        approximate location headers are available.
                    </p>
                </div>
            )}
            <p className="border-t border-slate-100 px-4 py-2 text-[11px] text-slate-500">
                Locations are estimates and may be affected by VPNs or network routing.
                Map tiles © OpenStreetMap contributors.
            </p>
        </section>
    );
}

const ranges: { value: ActivityRange; label: string }[] = [
    { value: "24h", label: "Last 24 hours" },
    { value: "7d", label: "Last 7 days" },
    { value: "30d", label: "Last 30 days" },
    { value: "90d", label: "Last 90 days" },
];

const eventFilters: { value: ActivityFilter; label: string }[] = [
    { value: "ALL", label: "All events" },
    { value: "LOGIN", label: "Logins" },
    { value: "PAGE_VIEW", label: "Page views" },
    { value: "CLICK", label: "Click events" },
];

function formatDuration(seconds: number) {
    if (!seconds) return "0 sec";
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    if (minutes < 1) return `${remainingSeconds} sec`;
    const hours = Math.floor(minutes / 60);
    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    return `${minutes}m ${remainingSeconds}s`;
}

function formatTime(value: string) {
    return new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
    }).format(new Date(value));
}

function eventLabel(type: ActivityEvent["type"]) {
    if (type === "LOGIN") return "Login success";
    if (type === "PAGE_VIEW") return "Page view";
    return "Click event";
}

function safeCsvCell(value: string | null) {
    const text = value || "";
    const safe = /^[=+@\-\t\r]/.test(text) ? `'${text}` : text;
    return `"${safe.replaceAll('"', '""')}"`;
}

function exportEvents(events: ActivityEvent[]) {
    const rows = [
        ["User", "Email", "Event", "Target", "Page", "Time"],
        ...events.map((event) => [
            event.userName,
            event.userEmail,
            eventLabel(event.type),
            event.target,
            event.path,
            event.createdAt,
        ]),
    ];
    const csv = rows.map((row) => row.map(safeCsvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(
        new Blob([csv], { type: "text/csv;charset=utf-8" })
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "customer-activity.csv";
    anchor.click();
    URL.revokeObjectURL(url);
}

function MetricCard({
    title,
    value,
    caption,
    icon: Icon,
    color,
}: {
    title: string;
    value: string;
    caption: string;
    icon: LucideIcon;
    color: string;
}) {
    return (
        <article className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div>
                <p className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-500">
                    {title}
                </p>
                <p className="text-2xl font-black text-slate-800">{value}</p>
                <p className="mt-1 text-xs font-medium text-slate-500">{caption}</p>
            </div>
            <div
                className={`flex h-10 w-10 items-center justify-center rounded-full ${color}`}
            >
                <Icon aria-hidden="true" size={18} />
            </div>
        </article>
    );
}

export default function InsightsHelper({
    initialData,
}: {
    initialData: InsightsPayload;
}) {
    const [range, setRange] = useState<ActivityRange>("7d");
    const [eventFilter, setEventFilter] = useState<ActivityFilter>("ALL");
    const [query, setQuery] = useState("");
    const [search, setSearch] = useState("");
    const [data, setData] = useState<InsightsPayload>(initialData);
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState<string | null>(null);
    const skipInitialFetch = useRef(true);

    useEffect(() => {
        const timer = window.setTimeout(() => setSearch(query.trim()), 250);
        return () => window.clearTimeout(timer);
    }, [query]);

    useEffect(() => {
        let active = true;

        const refresh = () => {
            startTransition(async () => {
                try {
                    const result = await loadCustomerInsights({
                        range,
                        type: eventFilter,
                        search,
                    });
                    if (active) {
                        setData(result);
                        setError(null);
                    }
                } catch (cause) {
                    if (active) {
                        setError(
                            cause instanceof Error
                                ? cause.message
                                : "Unable to load customer insights."
                        );
                    }
                }
            });
        };

        if (skipInitialFetch.current) {
            skipInitialFetch.current = false;
        } else {
            refresh();
        }

        const timer = window.setInterval(refresh, 10_000);
        return () => {
            active = false;
            window.clearInterval(timer);
        };
    }, [range, eventFilter, search]);

    const summary = data.summary;
    const lastUpdated = useMemo(
        () => formatTime(data.generatedAt),
        [data.generatedAt]
    );
    const rangeLabel =
        ranges.find((item) => item.value === range)?.label || "Last 7 days";
    const filterLabel =
        eventFilters.find((item) => item.value === eventFilter)?.label ||
        "All events";

    return (
        <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">
                        Customer Insights
                    </h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Website logins, page views, click events, and session duration.
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard
                    title="Total Logins"
                    value={summary.totalLogins.toLocaleString()}
                    caption={rangeLabel}
                    icon={LogIn}
                    color="bg-indigo-50 text-indigo-500"
                />
                <MetricCard
                    title="Total Page Views"
                    value={summary.totalPageViews.toLocaleString()}
                    caption={rangeLabel}
                    icon={Eye}
                    color="bg-blue-50 text-blue-500"
                />
                <MetricCard
                    title="Click Events"
                    value={summary.clickEvents.toLocaleString()}
                    caption={rangeLabel}
                    icon={MousePointer2}
                    color="bg-emerald-50 text-emerald-600"
                />
                <MetricCard
                    title="Average Sessions"
                    value={formatDuration(summary.averageSessionSeconds)}
                    caption="Average active session"
                    icon={Clock3}
                    color="bg-amber-50 text-amber-600"
                />
            </div>

            <CustomerLocationMap locations={data.locations} />

            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <AdminListToolbar
                    eyebrow="Customer insights"
                    title="Live Activity Feed"
                    icon={<Activity size={21} aria-hidden="true" />}
                    meta={
                        <span className="flex items-center gap-2 truncate">
                            <span className="relative flex size-2 shrink-0">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
                            </span>
                            {data.events.length.toLocaleString()} events · Refreshes every 10
                            seconds · Updated {lastUpdated}
                        </span>
                    }
                    filters={
                        <>
                            <Combobox
                                items={ranges.map((item) => item.label)}
                                value={rangeLabel}
                                onValueChange={(value) => {
                                    const selected = ranges.find((item) => item.label === value);
                                    if (selected) setRange(selected.value);
                                }}
                            >
                                <ComboboxInput
                                    aria-label="Filter insights by time range"
                                    placeholder="Date range"
                                    className="w-40"
                                />
                                <ComboboxContent>
                                    <ComboboxList>
                                        {ranges.map((item) => (
                                            <ComboboxItem key={item.value} value={item.label}>
                                                {item.label}
                                            </ComboboxItem>
                                        ))}
                                    </ComboboxList>
                                    <ComboboxEmpty>No matching range.</ComboboxEmpty>
                                </ComboboxContent>
                            </Combobox>
                            <Combobox
                                items={eventFilters.map((item) => item.label)}
                                value={filterLabel}
                                onValueChange={(value) => {
                                    const selected = eventFilters.find(
                                        (item) => item.label === value
                                    );
                                    if (selected) setEventFilter(selected.value);
                                }}
                            >
                                <ComboboxInput
                                    aria-label="Filter activity by event type"
                                    placeholder="All events"
                                    className="w-40"
                                />
                                <ComboboxContent>
                                    <ComboboxList>
                                        {eventFilters.map((item) => (
                                            <ComboboxItem key={item.value} value={item.label}>
                                                {item.label}
                                            </ComboboxItem>
                                        ))}
                                    </ComboboxList>
                                    <ComboboxEmpty>No matching event type.</ComboboxEmpty>
                                </ComboboxContent>
                            </Combobox>
                        </>
                    }
                    search={
                        <div className="relative w-full sm:w-64">
                            <Search
                                aria-hidden="true"
                                size={16}
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                            />
                            <Input
                                type="search"
                                value={query}
                                onChange={(event) => setQuery(event.target.value)}
                                placeholder="Search this list..."
                                aria-label="Search customer activity"
                                className="h-9 rounded-md border-slate-300 pl-9 pr-3 shadow-none focus-visible:border-project_primary focus-visible:ring-0"
                            />
                        </div>
                    }
                    actions={
                        <div className="flex items-center gap-1">
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                    setEventFilter("ALL");
                                    setQuery("");
                                    setSearch("");
                                }}
                                className="h-9 text-slate-600"
                            >
                                Clear
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => exportEvents(data.events)}
                                disabled={!data.events.length}
                                className="h-9 border-slate-300 text-slate-700"
                            >
                                <Download aria-hidden="true" /> Export
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                disabled={isPending}
                                onClick={() =>
                                    startTransition(async () => {
                                        const result = await loadCustomerInsights({
                                            range,
                                            type: eventFilter,
                                            search,
                                        });
                                        setData(result);
                                    })
                                }
                                aria-label="Refresh activity"
                                title="Refresh activity"
                            >
                                <RefreshCw
                                    aria-hidden="true"
                                    size={16}
                                    className={isPending ? "animate-spin" : ""}
                                />
                            </Button>
                        </div>
                    }
                />

                {error && (
                    <div
                        role="alert"
                        className="border-b border-rose-100 bg-rose-50 px-4 py-3 text-sm text-rose-700"
                    >
                        {error}
                    </div>
                )}

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[720px] table-fixed text-left text-sm">
                        <thead className="border-b border-slate-200 bg-slate-100 text-slate-600">
                            <tr>
                                <th className="px-3 py-2.5 font-bold">User</th>
                                <th className="px-3 py-2.5 font-bold">Event Type</th>
                                <th className="px-3 py-2.5 font-bold">Target / Page</th>
                                <th className="px-3 py-2.5 text-right font-bold">Time</th>
                            </tr>
                        </thead>
                        <tbody
                            className={`divide-y divide-slate-100 transition-opacity ${isPending ? "opacity-60" : ""
                                }`}
                        >
                            {data.events.map((event) => (
                                <tr key={event.id} className="transition-colors hover:bg-slate-50">
                                    <td className="px-3 py-2.5">
                                        <div className="flex items-center gap-3">
                                            <div
                                                aria-hidden="true"
                                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700"
                                            >
                                                {event.userName.slice(0, 1).toUpperCase()}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="truncate text-xs font-bold text-slate-800">
                                                    {event.userName}
                                                </p>
                                                <p className="truncate text-[10px] text-slate-500">
                                                    {event.userEmail ||
                                                        (event.guestReference
                                                            ? `Guest session ${event.guestReference}`
                                                            : "Guest session")}
                                                </p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-3 py-2.5">
                                        <span
                                            className={`inline-flex w-fit items-center rounded px-2 py-1 text-[10px] font-bold uppercase ${event.type === "LOGIN"
                                                    ? "bg-emerald-100 text-emerald-700"
                                                    : event.type === "CLICK"
                                                        ? "bg-blue-100 text-blue-700"
                                                        : "bg-slate-200 text-slate-700"
                                                }`}
                                        >
                                            <Activity aria-hidden="true" size={12} className="mr-1" />
                                            {eventLabel(event.type)}
                                        </span>
                                    </td>
                                    <td className="px-3 py-2.5">
                                        <p className="max-w-sm truncate text-xs font-semibold text-slate-700">
                                            {event.target || eventLabel(event.type)}
                                        </p>
                                        <p className="mt-1 max-w-sm truncate font-mono text-[10px] text-slate-500">
                                            {event.path}
                                        </p>
                                    </td>
                                    <td className="px-3 py-2.5 text-right text-xs font-medium text-slate-500">
                                        {formatTime(event.createdAt)}
                                    </td>
                                </tr>
                            ))}

                            {!data.events.length && (
                                <tr>
                                    <td colSpan={4} className="p-10 text-center">
                                        <div className="mx-auto flex max-w-sm flex-col items-center">
                                            <Activity
                                                aria-hidden="true"
                                                className="mb-3 text-slate-300"
                                                size={28}
                                            />
                                            <p className="font-semibold text-slate-700">
                                                No activity recorded yet
                                            </p>
                                            <p className="mt-1 text-xs text-slate-500">
                                                Customer activity will appear here as visitors use the
                                                storefront.
                                            </p>
                                        </div>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>

                <div className="border-t border-slate-200 bg-slate-50 px-4 py-3 text-center text-xs text-slate-500">
                    Showing the latest {data.events.length} events for{" "}
                    {rangeLabel.toLowerCase()}.
                </div>
            </section>
        </div>
    );
}