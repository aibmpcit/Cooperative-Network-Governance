import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "./ui";

export function AccessDenied() {
  return (
    <div className="mx-auto mt-16 max-w-md rounded-lg border border-line bg-white p-8 text-center">
      <ShieldAlert className="mx-auto h-8 w-8 text-red-700" aria-hidden />
      <h1 className="mt-3 font-serif text-xl font-semibold">You don&apos;t have access to this page</h1>
      <p className="mt-2 text-sm text-ink-soft">Your role doesn&apos;t include this module. If you need it, ask the Super Admin to review your account.</p>
      <Link href="/dashboard" className="mt-5 inline-block">
        <Button variant="secondary">Go to dashboard</Button>
      </Link>
    </div>
  );
}
