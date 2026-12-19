import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCtx } from "@/lib/server/session";
import { LoginView } from "./view";

export const metadata: Metadata = { title: "Sign in" };

const SAMPLES = [
  { role: "Super Admin", username: "superadmin", password: "password" },
  { role: "Board Secretary", username: "boardsec", password: "password" },
  { role: "HR Development Specialist", username: "hrdev", password: "password" },
];

export default async function Page({ searchParams }: PageProps<"/login">) {
  if (await getCtx()) redirect("/dashboard");
  const { expired } = await searchParams;
  return (
    <LoginView
      notice={expired ? "Your session has ended. Sign in again to continue." : null}
      // Shortcuts for the seeded accounts appear in development only.
      samples={process.env.NODE_ENV === "development" ? SAMPLES : []}
    />
  );
}
