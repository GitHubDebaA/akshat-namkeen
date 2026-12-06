import "dotenv/config";

import prisma from "../lib/prisma";

const roleArg = process.argv[3];
const email = process.argv[2]?.trim().toLowerCase();

if (!email || (roleArg !== "ADMIN" && roleArg !== "CUSTOMER")) {
    console.error("Usage: npx tsx scripts/set-user-role.ts <email> <ADMIN|CUSTOMER>");
    process.exitCode = 1;
} else {
    try {
        const user = await prisma.user.update({
            where: { email },
            data: { role: roleArg },
            select: { email: true, role: true },
        });
        console.log(`Updated ${user.email} to ${user.role}.`);
    } catch {
        console.error(`Could not update role for ${email}. Confirm the account exists and the role migration is applied.`);
        process.exitCode = 1;
    } finally {
        await prisma.$disconnect();
    }
}
