import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

export type FileKind = "photos" | "certificates";
const TYPES = { jpg: "image/jpeg", png: "image/png", pdf: "application/pdf" } as const;
type Ext = keyof typeof TYPES;
const NAME = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(jpg|png|pdf)$/;

// Kept outside public/ on purpose: these are personal records, so each request is checked by role.
const dir = (kind: FileKind) => path.join(/* turbopackIgnore: true */ path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR || "./storage/uploads"), kind);
const file = (kind: FileKind, name: string) => path.join(/* turbopackIgnore: true */ dir(kind), name);

/** Goes by the file's first bytes, not its claimed type or name. */
export function detectType(b: Uint8Array): Ext | null {
  const starts = (...sig: number[]) => sig.every((x, i) => b[i] === x);
  if (starts(0xff, 0xd8, 0xff)) return "jpg";
  if (starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "png";
  if (starts(0x25, 0x50, 0x44, 0x46, 0x2d)) return "pdf";
  return null;
}

export async function saveFile(kind: FileKind, data: Uint8Array, ext: Ext) {
  const name = `${randomUUID()}.${ext}`;
  await mkdir(dir(kind), { recursive: true });
  await writeFile(file(kind, name), data, { flag: "wx" });
  return { name, type: TYPES[ext] };
}

export async function removeFile(kind: FileKind, name: string) {
  if (NAME.test(name)) await unlink(file(kind, name)).catch(() => {});
}

export async function openFile(kind: FileKind, name: string) {
  if (!NAME.test(name)) return null;
  const data = await readFile(file(kind, name)).catch(() => null);
  return data && { data, type: TYPES[name.split(".")[1] as Ext] };
}

export const fileUrl = (kind: FileKind, name: string) => `/api/files/${kind}/${name}`;
