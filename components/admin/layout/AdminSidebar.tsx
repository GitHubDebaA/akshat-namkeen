"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
    BarChart3, ChevronDown, FileText, Heart, Home, Layers3, Package, Tags,
    Users, Wallet, Warehouse, ShoppingCart, type LucideIcon,
} from "lucide-react";
import AdminUserAvatar from "@/components/admin/shared/AdminUserAvatar";
import AdminExitButton from "@/components/admin/shared/AdminExitButton";
import type { AdminIdentity } from "./AdminHeader";

type ChildLink = { label: string; href: string };
type NavItem = { label: string; href: string; icon: LucideIcon; children?: ChildLink[] };

const items: NavItem[] = [
    { label: "Home", href: "/admin", icon: Home },
    { label: "Customer", href: "/admin/customers", icon: Users, children: [
        { label: "Customers", href: "/admin/customers" },
        { label: "Customer Insights", href: "/admin/customers/insights" },
        { label: "Customer Feedback", href: "/admin/customers/feedback" },
        { label: "Customer Journey", href: "/admin/customers/journey" },
    ] },
    { label: "Categories", href: "/admin/categories", icon: Tags },
    { label: "Products", href: "/admin/products", icon: Package, children: [
        { label: "Product Workspace", href: "/admin/products" },
        { label: "Add Product", href: "/admin/products/new" },
        { label: "Bulk Upload", href: "/admin/products/import" },
        { label: "Product Reviews", href: "/admin/products/reviews" },
        { label: "Product Reports", href: "/admin/products/reports" },
    ] },
    { label: "Collections", href: "/admin/collections", icon: Layers3 },
    { label: "Inventory", href: "/admin/inventory", icon: Warehouse, children: [
        { label: "Inventory Management", href: "/admin/inventory" },
        { label: "Inventory Reports", href: "/admin/inventory/reports" },
    ] },
    { label: "Order", href: "/admin/orders", icon: ShoppingCart, children: [
        { label: "Orders", href: "/admin/orders" },
        { label: "Returns", href: "/admin/orders/returns" },
        // { label: "Order Reports", href: "/admin/orders/reports" },
        // { label: "Live Order Management", href: "/admin/orders/manage" },
    ] },
    { label: "Wishlist", href: "/admin/wishlists", icon: Heart },
    { label: "Finance", href: "/admin/finance", icon: Wallet, children: [
        { label: "Payments", href: "/admin/finance" },
        { label: "Taxes (GST)", href: "/admin/finance/taxes" },
        { label: "Profit Analysis", href: "/admin/finance/profit-analysis" },
        { label: "Finance Reports", href: "/admin/finance/reports" },
    ] },
    { label: "Dashboard", href: "/admin/dashboard", icon: BarChart3 },
    { label: "Report", href: "/admin/reports", icon: FileText },
];

export default function AdminSidebar({ user }: { user: AdminIdentity }) {
    const pathname = usePathname();
    const [expanded, setExpanded] = useState<string | null>(null);

    return (
        <aside className="z-20 flex h-dvh w-64 shrink-0 flex-col bg-slate-900 text-white shadow-xl">
            <div className="flex items-center gap-3 border-b border-slate-700 p-6">
                <div className="flex h-8 w-8 items-center justify-center rounded bg-indigo-500 text-xl font-bold">N</div>
                <h1 className="text-lg font-bold tracking-wider">NEXUS ADMIN</h1>
            </div>
            <nav aria-label="Admin navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
                {items.map((item) => {
                    const Icon = item.icon;
                    const active = item.href === "/admin" ? pathname === "/admin" : pathname === item.href || pathname.startsWith(`${item.href}/`);
                    const open = expanded === item.label || (expanded !== `closed:${item.label}` && expanded === null && active && !!item.children);
                    return (
                        <div key={item.href}>
                            <div className={`flex items-center rounded transition-colors ${active ? "bg-indigo-600 font-medium" : "hover:bg-slate-800"}`}>
                                <Link href={item.href} aria-current={pathname === item.href ? "page" : undefined} className="flex min-w-0 flex-1 items-center gap-3 px-4 py-2.5 text-sm">
                                    <Icon aria-hidden="true" size={18} className="shrink-0" />
                                    <span>{item.label}</span>
                                </Link>
                                {item.children && (
                                    <button type="button" aria-label={`${open ? "Collapse" : "Expand"} ${item.label}`} onClick={() => setExpanded(open ? `closed:${item.label}` : item.label)} className="px-3 py-2.5 text-slate-300 hover:text-white">
                                        <ChevronDown aria-hidden="true" size={14} className={open ? "rotate-180 transition-transform" : "transition-transform"} />
                                    </button>
                                )}
                            </div>
                            {item.children && open && (
                                <div className="space-y-1 bg-slate-900 py-1 pl-11 pr-2 text-sm text-slate-300">
                                    {item.children.map((child) => (
                                        <Link key={child.href} href={child.href} aria-current={pathname === child.href ? "page" : undefined} className={`block rounded py-2 hover:text-white ${pathname === child.href ? "font-medium text-emerald-400" : ""}`}>
                                            {child.label}
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </div>
                    );
                })}
            </nav>
            <div className="flex items-center gap-3 border-t border-slate-700 bg-slate-900/50 p-4">
                <AdminUserAvatar name={user.name} image={user.image} size="large" />
                <div className="min-w-0 flex-1 overflow-hidden">
                    <p className="truncate text-sm font-bold text-white">{user.name}</p>
                    <p className="truncate text-[10px] text-slate-400">{user.email}</p>
                </div>
                <AdminExitButton />
            </div>
        </aside>
    );
}
