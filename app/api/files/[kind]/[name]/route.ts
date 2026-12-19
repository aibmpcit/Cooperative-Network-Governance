import { can, type Perm } from "@/lib/permissions";
import { openFile, type FileKind } from "@/lib/server/files";
import { getCtx } from "@/lib/server/session";

const PERMS: Record<FileKind, Perm> = { photos: "officers.view", certificates: "trainings.view" };

export async function GET(_req: Request, { params }: { params: Promise<{ kind: string; name: string }> }) {
  const { kind, name } = await params;
  if (kind !== "photos" && kind !== "certificates") return new Response("Not found", { status: 404 });
  const ctx = await getCtx();
  if (!ctx) return new Response("Sign in to open this file.", { status: 401 });
  if (!can(ctx.role, PERMS[kind])) return new Response("You don't have access to this file.", { status: 403 });
  const file = await openFile(kind, name);
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(file.data), {
    headers: { "Content-Type": file.type, "Content-Disposition": "inline", "Cache-Control": "private, max-age=3600" },
  });
}
