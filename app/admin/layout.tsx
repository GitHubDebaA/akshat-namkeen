import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/layout/AdminShell";
import { getAdminSession } from "@/lib/admin/auth";

export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    const session = await getAdminSession();
    if (!session?.user) redirect("/");

    return (
        <AdminShell user={{
            name: session.user.name || "Admin",
            email: session.user.email || "",
            image: session.user.image,
            role: session.user.role || "Admin",
        }}>
            {children}
        </AdminShell>
    );
}
