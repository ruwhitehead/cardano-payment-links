import NextAuth, { type NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "../../../lib/prisma";

export const authOptions: NextAuthOptions = {
  // JWT sessions — no database session table needed
  session: { strategy: "jwt" },
  providers: [
    CredentialsProvider({
      name: "Password",
      credentials: {
        password: { label: "Access password", type: "password", placeholder: "Enter password" },
      },
      async authorize(credentials) {
        if (!credentials?.password || credentials.password !== process.env.AUTH_PASSWORD) {
          return null;
        }
        // Upsert the owner user so payment links have a valid FK reference
        const email = process.env.AUTH_EMAIL ?? "owner@localhost";
        const user = await prisma.user.upsert({
          where: { email },
          update: {},
          create: { email, name: "Owner" },
        });
        return { id: user.id, email: user.email ?? email, name: user.name ?? "Owner" };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) token.id = user.id;
      return token;
    },
    session({ session, token }) {
      if (session.user) session.user.id = token.id as string;
      return session;
    },
  },
};

export default NextAuth(authOptions);
