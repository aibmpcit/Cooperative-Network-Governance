import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { addDays, differenceInYears, format, isValid, parseISO } from "date-fns";

export function cn(...classes: ClassValue[]) {
  return twMerge(clsx(classes));
}

export const todayStr = () => format(new Date(), "yyyy-MM-dd");
export const relDate = (days: number) => format(addDays(new Date(), days), "yyyy-MM-dd");

export function fmtDate(d?: string | null, pattern = "MMM d, yyyy") {
  if (!d) return "—";
  const p = parseISO(d);
  return isValid(p) ? format(p, pattern) : "—";
}

export const fmtDateTime = (d?: string | null) => fmtDate(d, "MMM d, yyyy h:mm a");

export function fmtRange(start: string, end: string | null) {
  if (!end || end === start) return fmtDate(start);
  const s = parseISO(start);
  const e = parseISO(end);
  if (s.getFullYear() === e.getFullYear() && s.getMonth() === e.getMonth())
    return `${format(s, "MMM d")}–${format(e, "d, yyyy")}`;
  return `${fmtDate(start)} – ${fmtDate(end)}`;
}

export function age(dob?: string | null) {
  if (!dob) return null;
  const p = parseISO(dob);
  return isValid(p) ? differenceInYears(new Date(), p) : null;
}

type NameParts = { firstName: string; middleName?: string; lastName: string; suffix?: string };

export function fullName(o: NameParts, style: "first" | "last" = "first") {
  const mi = o.middleName ? `${o.middleName.trim()[0]}.` : "";
  if (style === "last")
    return `${o.lastName}${o.suffix ? " " + o.suffix : ""}, ${o.firstName}${mi ? " " + mi : ""}`;
  return [o.firstName, mi, o.lastName, o.suffix].filter(Boolean).join(" ");
}

/** First name and surname, skipping suffixes: "Antonio R. Salvador Sr." gives "AS". */
export function initials(name: string) {
  const words = name.split(/\s+/).filter((w) => /^\p{L}/u.test(w) && !/^(Jr|Sr|II|III|IV)\.?$/.test(w));
  const ends = words.length > 1 ? [words[0]!, words[words.length - 1]!] : words;
  return ends.map((w) => w[0]!.toUpperCase()).join("");
}

/** True when [aStart, aEnd] overlaps the filter range [from, to]. Open ends are unbounded. */
export function overlaps(aStart: string, aEnd: string | null, from?: string, to?: string) {
  if (to && aStart > to) return false;
  if (from && aEnd && aEnd < from) return false;
  return true;
}

export function errorMessage(e: unknown) {
  return e instanceof Error ? e.message : "Something went wrong. Try again.";
}

export function readFileAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = () => reject(new Error("Could not read the file."));
    r.readAsDataURL(file);
  });
}

/** Downscale a photo to a small JPEG before uploading it. */
export async function shrinkImage(file: File, max = 640) {
  const src = await readFileAsDataUrl(file);
  const img = new Image();
  await new Promise<void>((res, rej) => {
    img.onload = () => res();
    img.onerror = () => rej(new Error("That image could not be opened."));
    img.src = src;
  });
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.85);
}

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}
