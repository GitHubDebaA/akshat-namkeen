import type { ReactNode } from "react";

export default function AdminListToolbar({ eyebrow, title, icon, meta, filters, search, actions }: {
    eyebrow: string;
    title: string;
    icon: ReactNode;
    meta: ReactNode;
    filters?: ReactNode;
    search?: ReactNode;
    actions?: ReactNode;
}) {
    return (
        <div className="border-b border-slate-200 bg-white">
            <div className="flex flex-col gap-5 px-4 py-4 sm:px-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-project_primary text-project_primary-foreground">{icon}</span>
                        <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-slate-500">{eyebrow}</p>
                            <h2 className="truncate text-xl font-bold text-slate-900">{title}</h2>
                        </div>
                    </div>
                    {actions}
                </div>
                <div className="flex flex-col gap-3 border-t border-slate-100 pt-3 lg:flex-row lg:items-center lg:justify-between">
                    <p className="min-w-0 truncate text-sm text-slate-600">{meta}</p>
                    <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center lg:justify-end">
                        {filters}
                        {search}
                    </div>
                </div>
            </div>
        </div>
    );
}
