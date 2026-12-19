"use server";

import bcrypt from "bcryptjs";
import { CredentialsSignin } from "next-auth";
import { signIn, signOut, type SignInCode } from "./auth";
import { can, PermissionError } from "./permissions";
import { REF_TABLES } from "./queries";
import { REPORTS } from "./reports";
import * as s from "./schemas";
import { act, asId, asIds, dateStr, oneOf, parse, toDate, UserError, type ActCtx } from "./server/act";
import { diff, type Values } from "./server/audit";
import { detectType, fileUrl, removeFile, saveFile } from "./server/files";
import { refModel } from "./server/refs";
import { closingDate, cutShort, isCurrentTerm } from "./terms";
import type { ActiveStatus, Attendance, RefTable, Result } from "./types";
import { fullName, todayStr } from "./utils";

const HASH_COST = 12;

// ───────────────────────── Sign-in ─────────────────────────

const SIGN_IN_ERRORS: Record<SignInCode, string> = {
  invalid: "Invalid username/email or password.",
  inactive: "This account is inactive. Contact the system administrator.",
  removed: "This account has been removed. Contact the system administrator.",
  locked: "Too many failed attempts. Wait 15 minutes, then try again.",
};

export async function login(input: s.LoginInput): Promise<Result<null>> {
  const r = s.loginSchema.safeParse(input);
  if (!r.success) return { ok: false, error: SIGN_IN_ERRORS.invalid };
  try {
    await signIn("credentials", { ...r.data, redirect: false });
    return { ok: true, data: null };
  } catch (e) {
    if (e instanceof CredentialsSignin) return { ok: false, error: SIGN_IN_ERRORS[e.code as SignInCode] ?? SIGN_IN_ERRORS.invalid };
    console.error(e);
    return { ok: false, error: "Sign-in isn't available right now. Try again in a moment." };
  }
}

export async function logout(): Promise<Result<null>> {
  await signOut({ redirect: false });
  return { ok: true, data: null };
}

/** Signs out every session of the account, this one included. */
export async function changePassword(input: s.ChangePasswordInput) {
  return act(
    null,
    async ({ tx, user, audit }) => {
      const data = parse(s.changePasswordSchema, input);
      const u = await tx.user.findUniqueOrThrow({ where: { id: user.id } });
      if (!(await bcrypt.compare(data.current, u.passwordHash))) throw new UserError("Your current password is incorrect.");
      await tx.user.update({ where: { id: u.id }, data: { passwordHash: await bcrypt.hash(data.password, HASH_COST), sessionVersion: { increment: 1 } } });
      await audit({ action: "PASSWORD_RESET", module: "Account", description: "Changed own password", recordId: u.id });
    },
    { readOnly: true },
  );
}

// ───────────────────────── Officers ─────────────────────────

async function findOfficer({ tx }: ActCtx, id: string) {
  const o = await tx.officer.findFirst({ where: { id: asId(id), deletedAt: null } });
  if (!o) throw new UserError("That officer record no longer exists.");
  return o;
}

async function assertUniqueOfficerNo({ tx }: ActCtx, officerNo: string, exceptId?: string) {
  const other = await tx.officer.findUnique({ where: { officerNo } });
  if (other && other.id !== exceptId)
    throw new UserError(`Officer ID No. ${officerNo} is already used by another record${other.deletedAt ? " in the recycle bin" : ""}.`);
}

/** The form sends a data URL for a new photo, the existing URL when unchanged, or null when removed. */
async function storePhoto(c: ActCtx, photo: string | null, current: string | null) {
  if (current && photo === fileUrl("photos", current)) return current;
  let next: string | null = null;
  if (photo) {
    const m = /^data:image\/(?:jpeg|png);base64,([A-Za-z0-9+/=]+)$/.exec(photo);
    const bytes = m && Buffer.from(m[1]!, "base64");
    const ext = bytes && detectType(bytes);
    if (!bytes || (ext !== "jpg" && ext !== "png")) throw new UserError("Photo must be a JPG or PNG file.");
    if (bytes.length > 2 * 1024 * 1024) throw new UserError("Photo must be 2 MB or smaller.");
    const { name } = await saveFile("photos", bytes, ext);
    c.onFailed(() => removeFile("photos", name));
    next = name;
  }
  if (current) c.onSaved(() => removeFile("photos", current));
  return next;
}

function officerFields(d: s.OfficerInput) {
  return {
    officerNo: d.officerNo,
    lastName: d.lastName,
    firstName: d.firstName,
    middleName: d.middleName,
    suffix: d.suffix,
    dateOfBirth: toDate(d.dateOfBirth),
    sex: d.sex,
    civilStatusId: d.civilStatusId || null,
    contactNumber: d.contactNumber,
    email: d.email,
    address: d.address,
    spouseName: d.spouseName,
    occupation: d.occupation,
    employer: d.employer,
    membershipDate: toDate(d.membershipDate),
  };
}
const dependentRows = (d: s.OfficerInput) => d.dependents.map((x) => ({ name: x.name, relationship: x.relationship, dateOfBirth: toDate(x.dateOfBirth) }));
const educationRows = (d: s.OfficerInput) =>
  d.education.map((x) => ({ attainmentId: x.attainmentId, school: x.school, course: x.course, yearGraduated: x.yearGraduated ? Number(x.yearGraduated) : null }));

const readable = (o: Values) => ({ ...o, dateOfBirth: dateStr(o.dateOfBirth as Date | null), membershipDate: dateStr(o.membershipDate as Date | null) });
const describeDependents = (l: { name: string; relationship: string; dateOfBirth: Date | null }[]) =>
  l.map((x) => `${x.name} (${x.relationship}${x.dateOfBirth ? `, ${dateStr(x.dateOfBirth)}` : ""})`).sort();
const describeEducation = (l: { school: string; course: string; yearGraduated: number | null }[]) =>
  l.map((x) => [x.school, x.course, x.yearGraduated].filter(Boolean).join(", ")).sort();

export async function createOfficer(input: s.OfficerInput) {
  return act("officers.write", async (c) => {
    const d = parse(s.officerSchema, input);
    await assertUniqueOfficerNo(c, d.officerNo);
    const fields = officerFields(d);
    const dependents = dependentRows(d);
    const education = educationRows(d);
    const photo = await storePhoto(c, d.photo, null);
    const o = await c.tx.officer.create({ data: { ...fields, photo, dependents: { create: dependents }, education: { create: education } } });
    await c.audit({
      action: "CREATE",
      module: "Officers",
      description: `Created officer ${o.officerNo} (${fullName(o)})`,
      recordId: o.id,
      new: { ...readable(fields), photo: photo ? "[set]" : null, dependents: describeDependents(dependents), education: describeEducation(education) },
    });
    if (d.withInitialTerm) {
      const t = parse(s.termFieldsSchema, { committeeRoleId: "", unitId: "", termEnd: "", remarks: "", ...d.initialTerm });
      await insertTerm(c, o, t, "Recorded first assignment");
    }
    return o.id;
  });
}

export async function updateOfficer(id: string, input: s.OfficerInput) {
  return act("officers.write", async (c) => {
    const d = parse(s.officerSchema, input);
    const o = await findOfficer(c, id);
    await assertUniqueOfficerNo(c, d.officerNo, o.id);
    const oldDependents = await c.tx.dependent.findMany({ where: { officerId: o.id } });
    const oldEducation = await c.tx.officerEducation.findMany({ where: { officerId: o.id } });
    const fields = { ...officerFields(d), photo: await storePhoto(c, d.photo, o.photo) };
    const dependents = dependentRows(d);
    const education = educationRows(d);
    await c.tx.officer.update({
      where: { id: o.id },
      data: { ...fields, dependents: { deleteMany: {}, create: dependents }, education: { deleteMany: {}, create: education } },
    });
    const change = diff(
      { ...readable({ ...o }), dependents: describeDependents(oldDependents), education: describeEducation(oldEducation) },
      { ...readable(fields), dependents: describeDependents(dependents), education: describeEducation(education) },
    );
    if (change.changed)
      await c.audit({ action: "UPDATE", module: "Officers", description: `Updated officer ${d.officerNo} (${fullName(d)})`, recordId: o.id, old: change.old, new: change.new });
  });
}

export async function deleteOfficer(id: string) {
  return act("officers.write", async (c) => {
    const o = await findOfficer(c, id);
    await c.tx.officer.update({ where: { id: o.id }, data: { deletedAt: new Date(), deletedBy: c.user.id } });
    await c.audit({ action: "DELETE", module: "Officers", description: `Moved officer ${o.officerNo} (${fullName(o)}) to the recycle bin`, recordId: o.id });
  });
}

export async function restoreOfficer(id: string) {
  return act("officers.restore", async ({ tx, user, audit }) => {
    const o = await tx.officer.findFirst({ where: { id: asId(id), deletedAt: { not: null } } });
    if (!o) throw new UserError("That officer is not in the recycle bin.");
    await tx.officer.update({ where: { id: o.id }, data: { deletedAt: null, deletedBy: null, restoredAt: new Date(), restoredBy: user.id } });
    await audit({ action: "RESTORE", module: "Officers", description: `Restored officer ${o.officerNo} (${fullName(o)})`, recordId: o.id });
  });
}

export async function setOfficerStatus(id: string, input: s.StatusInput) {
  return act("officers.write", async (c) => {
    const d = parse(s.statusSchema, input);
    const o = await findOfficer(c, id);
    if (o.status === d.status) throw new UserError(`This officer is already ${d.status === "ACTIVE" ? "active" : "inactive"}.`);
    const today = todayStr();
    if (d.status === "INACTIVE") {
      for (const t of await c.tx.officerTerm.findMany({ where: { officerId: o.id } })) {
        const start = dateStr(t.termStart)!;
        const before = dateStr(t.termEnd);
        const end = cutShort(start, before, d.endOfTerm);
        if (!end) continue;
        await c.tx.officerTerm.update({ where: { id: t.id }, data: { termEnd: toDate(end), isCurrent: isCurrentTerm(start, end, today) } });
        await c.audit({ action: "UPDATE", module: "Officer Terms", description: `Closed assignment of ${fullName(o)} on ${end} (set inactive)`, recordId: t.id, old: { termEnd: before }, new: { termEnd: end } });
      }
    }
    // Reactivating keeps the earlier inactive record in the status history below.
    const inactive = d.status === "INACTIVE";
    const next = { status: d.status, endOfTerm: inactive ? toDate(d.endOfTerm) : null, inactiveReason: inactive ? d.reason : "" };
    await c.tx.officer.update({ where: { id: o.id }, data: next });
    await c.tx.officerStatusChange.create({
      data: { officerId: o.id, status: d.status, effectiveDate: new Date(d.effectiveDate), endOfTerm: next.endOfTerm, reason: d.reason, changedBy: c.user.id },
    });
    await c.audit({
      action: "STATUS_CHANGE",
      module: "Officers",
      description: `Set ${fullName(o)} to ${inactive ? "Inactive" : "Active"}`,
      recordId: o.id,
      old: { status: o.status, endOfTerm: dateStr(o.endOfTerm), inactiveReason: o.inactiveReason },
      new: { ...next, endOfTerm: dateStr(next.endOfTerm) },
    });
  });
}

// ───────────────────────── Terms ─────────────────────────

type TermFields = Omit<s.TermInput, "closePrevious">;
type OfficerName = { id: string; firstName: string; middleName: string; lastName: string; suffix: string };

async function insertTerm({ tx, audit }: ActCtx, o: OfficerName, d: TermFields, label: string) {
  const t = await tx.officerTerm.create({
    data: {
      officerId: o.id,
      committeeId: d.committeeId,
      positionId: d.positionId,
      committeeRoleId: d.committeeRoleId || null,
      branchId: d.branchId,
      unitId: d.unitId || null,
      termStart: new Date(d.termStart),
      termEnd: toDate(d.termEnd),
      isCurrent: isCurrentTerm(d.termStart, d.termEnd || null, todayStr()),
      remarks: d.remarks,
    },
    include: { position: true, committee: true, branch: true },
  });
  await audit({
    action: "CREATE",
    module: "Officer Terms",
    description: `${label} for ${fullName(o)}: ${t.position.name}, ${t.committee.name}`,
    recordId: t.id,
    new: { position: t.position.name, committee: t.committee.name, branch: t.branch.name, termStart: d.termStart, termEnd: d.termEnd || null, remarks: d.remarks },
  });
}

export async function addTerm(officerId: string, input: s.TermInput) {
  return act("officers.write", async (c) => {
    const d = parse(s.termSchema, input);
    const o = await findOfficer(c, officerId);
    const today = todayStr();
    const open = !d.termEnd || d.termEnd > today;
    if (open && o.status === "INACTIVE")
      throw new UserError("Reactivate this officer before recording a current assignment. Past terms can still be added with an end date.");
    if (open && d.closePrevious) {
      for (const t of await c.tx.officerTerm.findMany({ where: { officerId: o.id, isCurrent: true } })) {
        const start = dateStr(t.termStart)!;
        const before = dateStr(t.termEnd);
        const end = closingDate(start, d.termStart);
        if (before && before <= end) continue;
        await c.tx.officerTerm.update({ where: { id: t.id }, data: { termEnd: toDate(end), isCurrent: isCurrentTerm(start, end, today) } });
        await c.audit({ action: "UPDATE", module: "Officer Terms", description: `Closed previous assignment of ${fullName(o)} on ${end}`, recordId: t.id, old: { termEnd: before }, new: { termEnd: end } });
      }
    }
    await insertTerm(c, o, d, "Recorded new assignment");
  });
}

export async function endTerm(termId: string, input: s.EndTermInput) {
  return act("officers.write", async ({ tx, audit }) => {
    const d = parse(s.endTermSchema, input);
    const t = await tx.officerTerm.findFirst({ where: { id: asId(termId), officer: { deletedAt: null } }, include: { officer: true } });
    if (!t) throw new UserError("That term no longer exists.");
    if (!t.isCurrent) throw new UserError("That term has already ended.");
    const start = dateStr(t.termStart)!;
    if (d.termEnd < start) throw new UserError("Term end must be on or after the term start.");
    const remarks = d.remarks || t.remarks;
    await tx.officerTerm.update({ where: { id: t.id }, data: { termEnd: new Date(d.termEnd), remarks, isCurrent: isCurrentTerm(start, d.termEnd, todayStr()) } });
    await audit({
      action: "UPDATE",
      module: "Officer Terms",
      description: `Ended assignment of ${fullName(t.officer)} on ${d.termEnd}`,
      recordId: t.id,
      old: { termEnd: dateStr(t.termEnd), remarks: t.remarks },
      new: { termEnd: d.termEnd, remarks },
    });
  });
}

/** Names of officers already in a seat. Used to warn, never to block. */
export async function findHolders(positionId: string, committeeId: string, branchId: string, exceptOfficerId: string | null) {
  return act(
    "officers.write",
    async ({ tx }) => {
      const terms = await tx.officerTerm.findMany({
        where: {
          isCurrent: true,
          positionId: asId(positionId),
          committeeId: asId(committeeId),
          branchId: asId(branchId),
          officer: { deletedAt: null },
          NOT: exceptOfficerId ? { officerId: asId(exceptOfficerId) } : undefined,
        },
        include: { officer: true },
      });
      return terms.map((t) => fullName(t.officer));
    },
    { readOnly: true },
  );
}

// ───────────────────────── Trainings ─────────────────────────

async function findTraining({ tx }: ActCtx, id: string) {
  const t = await tx.training.findFirst({ where: { id: asId(id), deletedAt: null } });
  if (!t) throw new UserError("That training no longer exists.");
  return t;
}
const trainingFields = (d: s.TrainingInput) => ({
  ...d,
  startDate: new Date(d.startDate),
  endDate: toDate(d.endDate),
  cancelReason: d.status === "CANCELLED" ? d.cancelReason : "",
});
const readableTraining = (t: Values) => ({ ...t, startDate: dateStr(t.startDate as Date), endDate: dateStr(t.endDate as Date | null) });

export async function createTraining(input: s.TrainingInput) {
  return act("trainings.write", async ({ tx, audit }) => {
    const data = trainingFields(parse(s.trainingSchema, input));
    const t = await tx.training.create({ data });
    await audit({ action: "CREATE", module: "Trainings", description: `Created training “${t.title}”`, recordId: t.id, new: readableTraining(data) });
    return t.id;
  });
}

export async function updateTraining(id: string, input: s.TrainingInput) {
  return act("trainings.write", async (c) => {
    const data = trainingFields(parse(s.trainingSchema, input));
    const t = await findTraining(c, id);
    await c.tx.training.update({ where: { id: t.id }, data });
    const change = diff(readableTraining({ ...t }), readableTraining(data));
    if (change.changed) await c.audit({ action: "UPDATE", module: "Trainings", description: `Updated training “${data.title}”`, recordId: t.id, old: change.old, new: change.new });
    if (t.status !== data.status)
      await c.audit({ action: "STATUS_CHANGE", module: "Trainings", description: `Marked “${data.title}” as ${data.status.toLowerCase()}`, recordId: t.id, old: { status: t.status }, new: { status: data.status } });
  });
}

export async function deleteTraining(id: string) {
  return act("trainings.write", async (c) => {
    const t = await findTraining(c, id);
    await c.tx.training.update({ where: { id: t.id }, data: { deletedAt: new Date(), deletedBy: c.user.id } });
    await c.audit({ action: "DELETE", module: "Trainings", description: `Moved training “${t.title}” to the recycle bin`, recordId: t.id });
  });
}

export async function restoreTraining(id: string) {
  return act("trainings.restore", async ({ tx, user, audit }) => {
    const t = await tx.training.findFirst({ where: { id: asId(id), deletedAt: { not: null } } });
    if (!t) throw new UserError("That training is not in the recycle bin.");
    await tx.training.update({ where: { id: t.id }, data: { deletedAt: null, deletedBy: null, restoredAt: new Date(), restoredBy: user.id } });
    await audit({ action: "RESTORE", module: "Trainings", description: `Restored training “${t.title}”`, recordId: t.id });
  });
}

export async function addAttendees(trainingId: string, officerIds: string[]) {
  return act("trainings.write", async (c) => {
    const t = await findTraining(c, trainingId);
    if (t.status === "CANCELLED") throw new UserError("Attendees can't be added to a cancelled training.");
    const officers = await c.tx.officer.findMany({ where: { id: { in: asIds(officerIds) }, deletedAt: null, status: "ACTIVE", attendances: { none: { trainingId: t.id } } } });
    const n = officers.length;
    if (!n) throw new UserError("Those officers are already on the attendance list.");
    await c.tx.trainingAttendee.createMany({ data: officers.map((o) => ({ trainingId: t.id, officerId: o.id })) });
    await c.audit({ action: "CREATE", module: "Attendance", description: `Added ${n} attendee${n === 1 ? "" : "s"} to “${t.title}”`, recordId: t.id, new: { officers: officers.map((o) => fullName(o)) } });
    return n;
  });
}

async function findAttendee({ tx }: ActCtx, id: string) {
  const a = await tx.trainingAttendee.findFirst({ where: { id: asId(id), training: { deletedAt: null } }, include: { officer: true, training: true } });
  if (!a) throw new UserError("That attendee is no longer on the list.");
  return a;
}

export async function setAttendance(trainingId: string, attendeeIds: string[], attendance: Attendance) {
  return act("trainings.write", async (c) => {
    const value = oneOf(attendance, ["PRESENT", "ABSENT", "PENDING"] as const);
    const t = await findTraining(c, trainingId);
    if (t.status === "CANCELLED") throw new UserError("Attendance can't be marked for a cancelled training.");
    const rows = await c.tx.trainingAttendee.findMany({ where: { id: { in: asIds(attendeeIds) }, trainingId: t.id }, include: { officer: true } });
    if (!rows.length) throw new UserError("Those attendees are no longer on the list.");
    await c.tx.trainingAttendee.updateMany({ where: { id: { in: rows.map((r) => r.id) } }, data: { attendance: value } });
    const who = rows.length === 1 ? fullName(rows[0]!.officer) : `${rows.length} attendees`;
    await c.audit({
      action: "UPDATE",
      module: "Attendance",
      description: `Marked ${who} ${value.toLowerCase()} for “${t.title}”`,
      recordId: t.id,
      old: Object.fromEntries(rows.map((r) => [fullName(r.officer), r.attendance])),
      new: Object.fromEntries(rows.map((r) => [fullName(r.officer), value])),
    });
  });
}

export async function uploadCertificate(attendeeId: string, form: FormData) {
  return act("trainings.write", async (c) => {
    const file = form instanceof FormData ? form.get("file") : null;
    if (!(file instanceof File)) throw new UserError("Choose a certificate file.");
    if (file.size > 5 * 1024 * 1024) throw new UserError("Certificates must be 5 MB or smaller.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    const ext = detectType(bytes);
    if (!ext) throw new UserError("Certificates must be PDF, JPG, or PNG files.");
    const a = await findAttendee(c, attendeeId);
    const { name, type } = await saveFile("certificates", bytes, ext);
    c.onFailed(() => removeFile("certificates", name));
    if (a.certificateFile) c.onSaved(() => removeFile("certificates", a.certificateFile!));
    await c.tx.trainingAttendee.update({ where: { id: a.id }, data: { certificateFile: name, certificateSize: bytes.length, certificateType: type } });
    await c.audit({ action: "UPDATE", module: "Attendance", description: `Uploaded certificate for ${fullName(a.officer)} (“${a.training.title}”)`, recordId: a.trainingId, old: { certificate: a.certificateFile }, new: { certificate: name } });
  });
}

export async function removeCertificate(attendeeId: string) {
  return act("trainings.write", async (c) => {
    const a = await findAttendee(c, attendeeId);
    if (!a.certificateFile) return;
    c.onSaved(() => removeFile("certificates", a.certificateFile!));
    await c.tx.trainingAttendee.update({ where: { id: a.id }, data: { certificateFile: null, certificateSize: null, certificateType: null } });
    await c.audit({ action: "UPDATE", module: "Attendance", description: `Removed certificate of ${fullName(a.officer)} (“${a.training.title}”)`, recordId: a.trainingId, old: { certificate: a.certificateFile }, new: { certificate: null } });
  });
}

export async function removeAttendee(attendeeId: string) {
  return act("trainings.write", async (c) => {
    const a = await findAttendee(c, attendeeId);
    if (a.certificateFile) throw new UserError("Remove this attendee's certificate before removing them from the list.");
    await c.tx.trainingAttendee.delete({ where: { id: a.id } });
    await c.audit({ action: "DELETE", module: "Attendance", description: `Removed ${fullName(a.officer)} from “${a.training.title}”`, recordId: a.trainingId, old: { attendance: a.attendance } });
  });
}

// ───────────────────────── Users ─────────────────────────

async function findUser({ tx }: ActCtx, id: string) {
  const u = await tx.user.findFirst({ where: { id: asId(id), deletedAt: null }, include: { role: true } });
  if (!u) throw new UserError("That user no longer exists.");
  return u;
}

async function assertUniqueUser({ tx }: ActCtx, d: s.UserInput, exceptId?: string) {
  const taken = await tx.user.findFirst({ where: { OR: [{ username: d.username }, { email: d.email }], NOT: exceptId ? { id: exceptId } : undefined } });
  if (!taken) return;
  const where = taken.deletedAt ? " (in the recycle bin)" : "";
  throw new UserError(taken.username.toLowerCase() === d.username.toLowerCase() ? `That username is already taken${where}.` : `That email is already used by another account${where}.`);
}

async function findRole({ tx }: ActCtx, id: string) {
  const r = await tx.role.findUnique({ where: { id } });
  if (!r) throw new UserError("Choose a role");
  return r;
}

async function assertSuperAdminRemains({ tx }: ActCtx, exceptId: string) {
  if (!(await tx.user.count({ where: { id: { not: exceptId }, deletedAt: null, status: "ACTIVE", role: { code: "SUPER_ADMIN" } } })))
    throw new UserError("At least one active Super Admin must remain.");
}

const auditUserStatus = ({ audit }: ActCtx, id: string, username: string, before: ActiveStatus, status: ActiveStatus) =>
  audit({ action: "STATUS_CHANGE", module: "Users", description: `${status === "ACTIVE" ? "Activated" : "Deactivated"} user “${username}”`, recordId: id, old: { status: before }, new: { status } });

export async function createUser(input: s.UserInput) {
  return act("users.manage", async (c) => {
    const { password, ...fields } = parse(s.userCreateSchema, input);
    await assertUniqueUser(c, { ...fields, password });
    const role = await findRole(c, fields.roleId);
    const u = await c.tx.user.create({ data: { ...fields, passwordHash: await bcrypt.hash(password, HASH_COST) } });
    await c.audit({ action: "CREATE", module: "Users", description: `Created user “${u.username}” (${role.name})`, recordId: u.id, new: { fullName: u.fullName, username: u.username, email: u.email, role: role.name, status: u.status } });
  });
}

export async function updateUser(id: string, input: s.UserInput) {
  return act(
    "users.manage",
    async (c) => {
      const d = parse(s.userSchema, input);
      const u = await findUser(c, id);
      await assertUniqueUser(c, d, u.id);
      const role = await findRole(c, d.roleId);
      if (u.id === c.user.id && d.status !== "ACTIVE") throw new UserError("You can't deactivate your own account.");
      if (u.role.code === "SUPER_ADMIN" && u.status === "ACTIVE" && (role.code !== "SUPER_ADMIN" || d.status !== "ACTIVE")) await assertSuperAdminRemains(c, u.id);
      await c.tx.user.update({ where: { id: u.id }, data: { fullName: d.fullName, username: d.username, email: d.email, roleId: role.id, status: d.status } });
      const change = diff(
        { fullName: u.fullName, username: u.username, email: u.email, role: u.role.name, status: u.status },
        { fullName: d.fullName, username: d.username, email: d.email, role: role.name, status: d.status },
      );
      if (change.changed) await c.audit({ action: "UPDATE", module: "Users", description: `Updated user “${d.username}”`, recordId: u.id, old: change.old, new: change.new });
      if (u.status !== d.status) await auditUserStatus(c, u.id, d.username, u.status, d.status);
    },
    { strict: true },
  );
}

export async function setUserStatus(id: string, status: ActiveStatus) {
  return act(
    "users.manage",
    async (c) => {
      const next = oneOf(status, ["ACTIVE", "INACTIVE"] as const);
      const u = await findUser(c, id);
      if (u.id === c.user.id) throw new UserError("You can't deactivate your own account.");
      if (u.status === next) return;
      if (next === "INACTIVE" && u.role.code === "SUPER_ADMIN") await assertSuperAdminRemains(c, u.id);
      await c.tx.user.update({ where: { id: u.id }, data: { status: next } });
      await auditUserStatus(c, u.id, u.username, u.status, next);
    },
    { strict: true },
  );
}

/** Also signs the user out everywhere. */
export async function resetPassword(id: string, input: s.ResetPasswordInput) {
  return act("users.manage", async (c) => {
    const d = parse(s.resetPasswordSchema, input);
    const u = await findUser(c, id);
    if (u.id === c.user.id) throw new UserError("Use My account to change your own password.");
    await c.tx.user.update({ where: { id: u.id }, data: { passwordHash: await bcrypt.hash(d.password, HASH_COST), sessionVersion: { increment: 1 } } });
    await c.audit({ action: "PASSWORD_RESET", module: "Users", description: `Reset password for “${u.username}”`, recordId: u.id });
  });
}

export async function deleteUser(id: string) {
  return act(
    "users.manage",
    async (c) => {
      const u = await findUser(c, id);
      if (u.id === c.user.id) throw new UserError("You can't delete your own account.");
      if (u.role.code === "SUPER_ADMIN" && u.status === "ACTIVE") await assertSuperAdminRemains(c, u.id);
      await c.tx.user.update({ where: { id: u.id }, data: { deletedAt: new Date(), deletedBy: c.user.id } });
      await c.audit({ action: "DELETE", module: "Users", description: `Moved user “${u.username}” to the recycle bin`, recordId: u.id });
    },
    { strict: true },
  );
}

export async function restoreUser(id: string) {
  return act("recycle.view", async ({ tx, user, audit }) => {
    const u = await tx.user.findFirst({ where: { id: asId(id), deletedAt: { not: null } } });
    if (!u) throw new UserError("That user is not in the recycle bin.");
    await tx.user.update({ where: { id: u.id }, data: { deletedAt: null, deletedBy: null, restoredAt: new Date(), restoredBy: user.id } });
    await audit({ action: "RESTORE", module: "Users", description: `Restored user “${u.username}”`, recordId: u.id });
  });
}

// ───────────────────────── Reference data ─────────────────────────

function refMeta(table: RefTable) {
  const meta = REF_TABLES.find((t) => t.key === table);
  if (!meta) throw new UserError("That list no longer exists.");
  return meta;
}

export async function saveRef(table: RefTable, id: string | null, input: s.RefInput) {
  return act("reference.manage", async ({ tx, audit }) => {
    const meta = refMeta(table);
    const d = parse(s.refSchema, input);
    const { model } = refModel(tx, meta.key);
    const data = { name: d.name, ...(meta.hasLocation ? { location: d.location } : {}) };
    // MySQL compares names without regard to capitalization.
    const same = await model.findFirst({ where: { name: d.name, NOT: id ? { id: asId(id) } : undefined } });
    if (same) throw new UserError(`“${same.name}” already exists in ${meta.label.toLowerCase()}${same.active ? "" : " (inactive)"}.`);
    if (id) {
      const r = await model.findUnique({ where: { id: asId(id) } });
      if (!r) throw new UserError("That value no longer exists.");
      await model.update({ where: { id: r.id }, data });
      const change = diff({ ...r }, data);
      if (change.changed) await audit({ action: "UPDATE", module: "Reference Data", description: `Updated ${meta.singular} “${d.name}”`, recordId: r.id, old: change.old, new: change.new });
      return;
    }
    const last = await model.aggregate({ _max: { sortOrder: true } });
    const r = await model.create({ data: { ...data, sortOrder: (last._max.sortOrder ?? 0) + 1 } });
    await audit({ action: "CREATE", module: "Reference Data", description: `Added ${meta.singular} “${r.name}”`, recordId: r.id, new: data });
  });
}

export async function setRefActive(table: RefTable, id: string, active: boolean) {
  return act("reference.manage", async ({ tx, audit }) => {
    const meta = refMeta(table);
    const { model } = refModel(tx, meta.key);
    const r = await model.findUnique({ where: { id: asId(id) } });
    if (!r) throw new UserError("That value no longer exists.");
    const next = active === true;
    await model.update({ where: { id: r.id }, data: { active: next } });
    await audit({ action: "STATUS_CHANGE", module: "Reference Data", description: `${next ? "Activated" : "Deactivated"} ${meta.singular} “${r.name}”`, recordId: r.id, old: { active: r.active }, new: { active: next } });
  });
}

export async function deleteRef(table: RefTable, id: string) {
  return act("reference.manage", async ({ tx, audit }) => {
    const meta = refMeta(table);
    const { model, usedBy } = refModel(tx, meta.key);
    const r = await model.findUnique({ where: { id: asId(id) }, include: { _count: { select: { [usedBy]: true } } } });
    if (!r) throw new UserError("That value no longer exists.");
    if (r._count![usedBy]) throw new UserError(`“${r.name}” is used by existing records. Deactivate it instead.`);
    await model.delete({ where: { id: r.id } });
    await audit({ action: "DELETE", module: "Reference Data", description: `Deleted unused ${meta.singular} “${r.name}”`, recordId: r.id, old: { name: r.name } });
  });
}

// ───────────────────────── Notifications and exports ─────────────────────────

export async function markNotificationsRead(keys: string[]) {
  return act(null, async ({ tx, user }) => {
    if (!Array.isArray(keys) || keys.length > 500 || keys.some((k) => typeof k !== "string" || k.length > 80)) throw new UserError("Reload the page and try again.");
    await tx.notification.createMany({ data: keys.map((key) => ({ userId: user.id, key })), skipDuplicates: true });
  });
}

export async function logExport(reportId: string, format: "PDF" | "Excel" | "CSV" | "Print", filters: string) {
  return act(
    null,
    async ({ role, audit }) => {
      const def = REPORTS.find((r) => r.id === reportId);
      if (!def || !can(role, def.perm)) throw new PermissionError();
      const kind = oneOf(format, ["PDF", "Excel", "CSV", "Print"] as const);
      await audit({ action: "EXPORT", module: "Reports", description: `Exported ${def.title} (${kind})`, new: { filters: String(filters).slice(0, 500) } });
    },
    { readOnly: true },
  );
}
