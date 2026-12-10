"use client";

import React from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export interface KpiItem {
    label: string;
    value: number | string;
}

export interface RangeOption<T extends string = string> {
    label: string;
    value: T;
}

export interface PageListHeaderProps<T extends string = string> {
    /** Top KPI metrics row (optional) */
    kpis?: KpiItem[];
    /** Small uppercase eyebrow above the dropdown title (e.g., "Customers") */
    eyebrow: string;
    /** Dropdown menu configuration */
    dropdownLabel?: string;
    rangeOptions: RangeOption<T>[];
    selectedRange: T;
    onRangeChange: (value: T) => void;
    /** Search input configuration */
    searchQuery: string;
    onSearchChange: (value: string) => void;
    searchPlaceholder?: string;
    /** Optional extra buttons/filters next to the search bar */
    actions?: React.ReactNode;
    /** Pagination & footer text */
    pagination?: {
        firstRow: number;
        lastRow: number;
        total: number;
        entityName: string; // e.g., "customers", "orders"
    };
    /** Optional disclaimer/note appended after the pagination count */
    footnote?: string;
    className?: string;
}

export function PageListHeader<T extends string = string>({
    kpis,
    eyebrow,
    dropdownLabel = "Filter",
    rangeOptions,
    selectedRange,
    onRangeChange,
    searchQuery,
    onSearchChange,
    searchPlaceholder = "Search...",
    actions,
    pagination,
    footnote,
    className,
}: PageListHeaderProps<T>) {
    const currentRangeLabel =
        rangeOptions.find((opt) => opt.value === selectedRange)?.label ??
        rangeOptions[0]?.label ??
        "Select";

    return (
        <header
            className={cn(
                "space-y-4 border-b border-ivory/15 bg-obsidian p-4 text-ivory sm:px-6",
                className
            )}
        >
            {/* Compact KPIs */}
            {kpis && kpis.length > 0 && (
                <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-6">
                    {kpis.map((kpi) => (
                        <div key={kpi.label}>
                            <div className="truncate text-[11px] font-semibold uppercase tracking-wider text-ivory/45">
                                {kpi.label}
                            </div>
                            <div className="mt-0.5 text-lg font-black tabular-nums text-ivory">
                                {typeof kpi.value === "number"
                                    ? kpi.value.toLocaleString()
                                    : kpi.value}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Title Dropdown + Actions + Search */}
            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-ivory/45">
                        {eyebrow}
                    </div>
                    <DropdownMenu>
                        <DropdownMenuTrigger
                            render={
                                <button
                                    type="button"
                                    className="relative inline-flex h-auto w-fit cursor-pointer items-center gap-1.5 p-0 pb-0.5 text-xl font-semibold leading-none text-ivory focus:outline-none after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:origin-center after:scale-x-0 after:bg-current after:transition-transform after:duration-300 after:content-[''] hover:after:scale-x-100"
                                >
                                    {currentRangeLabel}
                                    <ChevronDown className="!size-5 stroke-[2.5]" />
                                </button>
                            }
                        />
                        <DropdownMenuContent className="w-64 border-obsidian/10 p-0 shadow-lg">
                            <DropdownMenuGroup>
                                <DropdownMenuLabel className="px-3 py-2 font-bold">
                                    {dropdownLabel}
                                </DropdownMenuLabel>
                                {rangeOptions.map((opt) => (
                                    <DropdownMenuItem
                                        key={opt.value}
                                        onClick={() => onRangeChange(opt.value)}
                                        className="flex cursor-pointer items-center justify-between gap-4 rounded-none px-3 py-2 hover:bg-ivory focus:bg-ivory data-[highlighted]:bg-ivory"
                                    >
                                        <span>{opt.label}</span>
                                        {selectedRange === opt.value && (
                                            <Check className="!size-4 shrink-0" />
                                        )}
                                    </DropdownMenuItem>
                                ))}
                            </DropdownMenuGroup>
                        </DropdownMenuContent>
                    </DropdownMenu>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    {actions}

                    {/* Focus-Reactive Search Input */}
                    <div className="group relative w-52 sm:w-64">
                        <Search
                            size={15}
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ivory/50 transition-colors duration-200 group-focus-within:text-project_primary group-[:hover:not(:focus-within)]:text-ivory"
                        />
                        <Input
                            type="search"
                            value={searchQuery}
                            onChange={(event) => onSearchChange(event.target.value)}
                            placeholder={searchPlaceholder}
                            aria-label={searchPlaceholder}
                            className="h-9 cursor-pointer rounded-lg border border-ivory/25 bg-obsidian/90 pl-9 pr-3 text-sm text-ivory caret-project_primary shadow-none transition-all duration-200 placeholder:text-ivory/50 hover:border-ivory/60 hover:shadow-[0_0_12px_rgba(255,255,255,0.18)] focus:cursor-text focus:border-project_primary focus:text-project_primary focus:placeholder:text-project_primary/70 focus:shadow-none focus-visible:border-project_primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-project_primary focus-visible:ring-offset-0"
                        />
                    </div>
                </div>
            </div>

            {/* Footer / Pagination Line */}
            {(pagination || footnote) && (
                <div className="text-xs text-ivory/45">
                    {pagination && (
                        <span>
                            Showing {pagination.firstRow.toLocaleString()}–
                            {pagination.lastRow.toLocaleString()} of{" "}
                            {pagination.total.toLocaleString()} {pagination.entityName}
                        </span>
                    )}
                    {pagination && footnote && <span> · </span>}
                    {footnote && <span>{footnote}</span>}
                </div>
            )}
        </header>
    );
}