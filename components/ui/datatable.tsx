"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

export interface DataTableColumn<TData> {
    id: string;
    header: React.ReactNode;
    /** Fixed pixel width for table-fixed layout */
    size?: number;
    headerClassName?: string;
    cellClassName?: string;
    cell: (row: TData) => React.ReactNode;
}

export interface DataTablePaginationProps {
    page: number;
    pageSize: number;
    total: number;
    onPageChange: (newPage: number) => void;
}

export interface DataTableProps<TData> {
    columns: DataTableColumn<TData>[];
    data: TData[];
    getRowId?: (row: TData, index: number) => string;
    onRowClick?: (row: TData) => void;
    pagination?: DataTablePaginationProps;
    isLoading?: boolean;
    emptyMessage?: string;
    minTableWidth?: string;
    className?: string;
}

export function DataTable<TData>({
    columns,
    data,
    getRowId,
    onRowClick,
    pagination,
    isLoading = false,
    emptyMessage = "No records found.",
    minTableWidth = "min-w-[1000px]",
    className,
}: DataTableProps<TData>) {
    const totalPages = pagination
        ? Math.max(1, Math.ceil(pagination.total / pagination.pageSize))
        : 1;

    return (
        <div className={cn("w-full bg-white", className)}>
            <div className="overflow-x-auto border-b border-obsidian/10">
                <Table className={cn("w-full table-fixed border-collapse", minTableWidth)}>
                    <TableHeader className="bg-ivory/60">
                        <TableRow className="border-b border-obsidian/10 hover:bg-transparent">
                            {columns.map((col) => (
                                <TableHead
                                    key={col.id}
                                    style={col.size ? { width: `${col.size}px` } : undefined}
                                    className={cn(
                                        "h-11 px-4 text-[11px] font-bold uppercase tracking-wider text-obsidian/60 sm:px-6",
                                        col.headerClassName
                                    )}
                                >
                                    {col.header}
                                </TableHead>
                            ))}
                        </TableRow>
                    </TableHeader>

                    <TableBody
                        className={cn(
                            "divide-y divide-obsidian/10 transition-opacity",
                            isLoading && "opacity-60"
                        )}
                    >
                        {data.length > 0 ? (
                            data.map((row, rowIndex) => {
                                const key = getRowId ? getRowId(row, rowIndex) : String(rowIndex);

                                return (
                                    <TableRow
                                        key={key}
                                        onClick={() => onRowClick?.(row)}
                                        className={cn(
                                            "border-b border-obsidian/10 transition-colors hover:bg-ivory/40",
                                            onRowClick && "cursor-pointer"
                                        )}
                                    >
                                        {columns.map((col) => (
                                            <TableCell
                                                key={col.id}
                                                className={cn(
                                                    "truncate px-4 py-3 text-sm text-obsidian sm:px-6",
                                                    col.cellClassName
                                                )}
                                            >
                                                {col.cell(row)}
                                            </TableCell>
                                        ))}
                                    </TableRow>
                                );
                            })
                        ) : (
                            <TableRow>
                                <TableCell
                                    colSpan={columns.length}
                                    className="h-36 text-center text-sm text-obsidian/50"
                                >
                                    {emptyMessage}
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>

            {pagination && pagination.total > 0 && (
                <div className="flex items-center justify-between px-4 py-3 text-xs text-obsidian/60 sm:px-6">
                    <div className="tabular-nums">
                        Page{" "}
                        <span className="font-semibold text-obsidian">{pagination.page}</span>{" "}
                        of <span className="font-semibold text-obsidian">{totalPages}</span>{" "}
                        ({pagination.total.toLocaleString()} records)
                    </div>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            disabled={pagination.page <= 1 || isLoading}
                            onClick={() => pagination.onPageChange(pagination.page - 1)}
                            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-obsidian/15 bg-white px-2.5 font-medium text-obsidian transition-colors hover:bg-ivory disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <ChevronLeft className="size-3.5" />
                            Previous
                        </button>
                        <button
                            type="button"
                            disabled={pagination.page >= totalPages || isLoading}
                            onClick={() => pagination.onPageChange(pagination.page + 1)}
                            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-obsidian/15 bg-white px-2.5 font-medium text-obsidian transition-colors hover:bg-ivory disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            Next
                            <ChevronRight className="size-3.5" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}