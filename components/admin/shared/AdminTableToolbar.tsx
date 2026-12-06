import type { ReactNode } from "react";

export default function AdminTableToolbar({
    title,
    description,
    filters,
    search,
    actions,
}: {
    title: string;
    description?: string;
    filters?: ReactNode;
    search?: ReactNode;
    actions?: ReactNode;
}) {
    return (
        <div className="border-b border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-col gap-3 2xl:flex-row 2xl:items-center 2xl:justify-between">
                <div className="flex min-w-0 flex-col gap-3 xl:flex-row xl:items-center">
                    <div className="min-w-40">
                        <h2 className="truncate text-base font-bold text-slate-800">{title}</h2>
                        {description && <p className="mt-1 max-w-xl truncate text-xs text-slate-500" title={description}>{description}</p>}
                    </div>
                    {filters && <div className="flex min-w-0 flex-wrap items-center gap-2">{filters}</div>}
                </div>
                <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-center 2xl:justify-end">
                    {search && <div className="min-w-0 flex-1 sm:w-64 2xl:w-72">{search}</div>}
                    {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
                </div>
            </div>
        </div>
    );
}
