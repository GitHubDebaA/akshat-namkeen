import Link from "next/link";
import { FileUp, MessageSquare, PackagePlus, BarChart3 } from "lucide-react";

const destinations = [
    { title: "Add Product", description: "Create a product and enter its details.", href: "/admin/products/new", icon: PackagePlus },
    { title: "Bulk Upload", description: "Import multiple products in one step.", href: "/admin/products/import", icon: FileUp },
    { title: "Product Reviews", description: "Review customer feedback and ratings.", href: "/admin/products/reviews", icon: MessageSquare },
    { title: "Product Reports", description: "View product performance reports.", href: "/admin/products/reports", icon: BarChart3 },
];

export default function ProductsWorkspace() {
    return (
        <section>
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-slate-800">Products</h1>
                <p className="mt-1 text-sm text-slate-500">Choose a product workspace to continue.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {destinations.map(({ title, description, href, icon: Icon }) => (
                    <Link key={href} href={href} className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md">
                        <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600"><Icon aria-hidden="true" size={20} /></div>
                        <h2 className="font-semibold text-slate-800 group-hover:text-indigo-600">{title}</h2>
                        <p className="mt-1 text-sm text-slate-500">{description}</p>
                    </Link>
                ))}
            </div>
        </section>
    );
}
