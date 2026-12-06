import type { ReactNode } from "react";
import AdminHeader, { type AdminIdentity } from "./AdminHeader";
import AdminSidebar from "./AdminSidebar";

export default function AdminShell({ user, children }: { user: AdminIdentity; children: ReactNode }) {
    return (
        <section>
            <div className="flex h-dvh overflow-hidden bg-obsidian/90 font-sans text-ivory">
                <AdminSidebar user={user} />
                <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
                    <AdminHeader user={user} />
                    <main data-admin-content className="flex-1 overflow-y-auto">{children}</main>
                </div>
            </div>
        </section>
    );
}
