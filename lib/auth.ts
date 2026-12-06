import NextAuth, { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";
import CredentialsProvider from "next-auth/providers/credentials";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
import prisma from "@/lib/prisma";
import bcrypt from "bcrypt";

export const authOptions: NextAuthOptions = {
    adapter: PrismaAdapter(prisma),
    providers: [
        GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
            allowDangerousEmailAccountLinking: true
        }),
        CredentialsProvider({
            name: "Credentials",
            credentials: {
                email: { label: "Email", type: "text" },
                password: { label: "Password", type: "password" },
            },
            async authorize(credentials) {
                if (!credentials?.email || !credentials?.password) {
                    return null;
                }

                const user = await prisma.user.findUnique({
                    where: { email: credentials.email.trim().toLowerCase() },
                });

                if (!user) return null;
                if (!user.password) return null;

                const isValid = await bcrypt.compare(
                    credentials.password,
                    user.password
                );

                if (!isValid) return null;

                return {
                    id: user.id,
                    email: user.email,
                    name: user.name,
                    image: user.image || null,
                };
            },
        })
    ],
    secret: process.env.NEXTAUTH_SECRET,
    session: {
        strategy: "jwt",
    },
    callbacks: {
        async signIn({ user }) {
            if (!user.id) return true;

            try {
                const account = await prisma.user.findUnique({
                    where: { id: user.id },
                    select: { id: true, role: true },
                });
                if (account?.role === "CUSTOMER") {
                    await prisma.customerActivityEvent.create({
                        data: {
                            eventType: "LOGIN",
                            userId: account.id,
                            path: "/account/login",
                            target: "Successful sign-in",
                        },
                    });
                }
            } catch {
                console.error("Unable to record customer sign-in activity.");
            }

            return true;
        },

        async jwt({ token, user }) {
            if (user) {
                token.id = user.id;
            }
            return token;
        },

        async session({ session, token }) {
            if (session.user) {
                const userId = token.id as string;
                session.user.id = userId;
                const user = await prisma.user.findUnique({
                    where: { id: userId },
                    select: { role: true },
                });
                session.user.role = user?.role ?? "CUSTOMER";
            }
            return session;
        }
    }
};

export const handler = NextAuth(authOptions);
