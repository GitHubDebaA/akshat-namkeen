import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { hasAdminPermission } from "./permissions";

export async function getAdminSession() {
    const session = await getServerSession(authOptions);
    return hasAdminPermission(session?.user?.role, "ADMIN_PANEL_ACCESS") ? session : null;
}

export async function requireAdmin() {
    const session = await getAdminSession();
    if (!session) throw new Error("Unauthorized");
    return session;
}
