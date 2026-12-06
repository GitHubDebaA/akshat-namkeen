import { Layers3 } from "lucide-react";

export default function AdminEmptyState({ title, description }: { title: string; description: string }) {
    return (
        <section className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
            <div className="mx-auto flex max-w-lg flex-col items-center py-12 text-center">
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                    <Layers3 aria-hidden="true" size={26} />
                </div>
                <h1 className="text-2xl font-bold text-slate-800">{title}</h1>
                <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
            </div>
        </section>
    );
}
