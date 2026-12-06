export type AdminPermission = "ADMIN_PANEL_ACCESS";

export function hasAdminPermission(role: unknown, permission: AdminPermission): boolean {
    return role === "ADMIN" && permission === "ADMIN_PANEL_ACCESS";
}
