import { z } from "zod";
import { todayStr } from "./utils";

// Shared between client forms (React Hook Form) and the server actions,
// which validate every input again.

const req = (msg: string) => z.string().trim().min(1, msg);
const isDate = (s: string) => {
  if (!/^(19|20|21)\d{2}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};
const date = (msg: string) => z.string().refine(isDate, msg);
const optDate = z.string().refine((s) => !s || isDate(s), "Use a valid date");
const optEmail = z.union([z.literal(""), z.string().trim().max(191).email("Enter a valid email address")]);
const today = todayStr;

export const loginSchema = z.object({
  identifier: req("Enter your username or email").max(191),
  password: z.string().min(1, "Enter your password").max(200),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const dependentSchema = z.object({
  id: z.string().optional(),
  name: req("Name is required").max(120),
  relationship: req("Relationship is required").max(40),
  dateOfBirth: optDate,
});

export const educationSchema = z.object({
  id: z.string().optional(),
  attainmentId: req("Choose an educational attainment"),
  school: req("School or institution is required").max(160),
  course: z.string().trim().max(160),
  yearGraduated: z
    .string()
    .regex(/^(\d{4})?$/, "Use a 4-digit year")
    .refine((y) => !y || (Number(y) >= 1930 && Number(y) <= new Date().getFullYear() + 1), "Year is out of range"),
});

export const termFieldsSchema = z.object({
  committeeId: req("Choose a committee"),
  positionId: req("Choose a position"),
  committeeRoleId: z.string(),
  branchId: req("Choose a branch"),
  unitId: z.string(),
  termStart: date("Term start is required"),
  termEnd: optDate,
  remarks: z.string().trim().max(255),
});

export const termSchema = termFieldsSchema
  .extend({ closePrevious: z.boolean() })
  .refine((d) => !d.termEnd || d.termEnd >= d.termStart, {
    path: ["termEnd"],
    message: "Term end must be on or after term start",
  });
export type TermInput = z.infer<typeof termSchema>;

const anyText = z.string().max(255).optional();
const draftTermSchema = z.object({
  committeeId: anyText,
  positionId: anyText,
  committeeRoleId: anyText,
  branchId: anyText,
  unitId: anyText,
  termStart: anyText,
  termEnd: anyText,
  remarks: anyText,
});

export const officerSchema = z
  .object({
    officerNo: req("Officer ID No. is required").max(30),
    lastName: req("Last name is required").max(60),
    firstName: req("First name is required").max(60),
    middleName: z.string().trim().max(60),
    suffix: z.string().trim().max(10),
    dateOfBirth: optDate,
    sex: z.enum(["Male", "Female"], { message: "Choose sex" }),
    civilStatusId: z.string(),
    contactNumber: z
      .string()
      .trim()
      .regex(/^(\+?[\d][\d\s-]{6,16})?$/, "Enter a valid contact number"),
    email: optEmail,
    address: z.string().trim().max(255),
    photo: z.string().max(3_000_000, "Photo must be 2 MB or smaller").nullable(),
    spouseName: z.string().trim().max(120),
    occupation: z.string().trim().max(120),
    employer: z.string().trim().max(120),
    membershipDate: optDate,
    dependents: z.array(dependentSchema).max(30),
    education: z.array(educationSchema).max(30),
    withInitialTerm: z.boolean(),
    // Checked in full below, and only when a first assignment is being recorded.
    initialTerm: draftTermSchema,
  })
  .superRefine((d, ctx) => {
    if (d.dateOfBirth && d.dateOfBirth > today())
      ctx.addIssue({ code: "custom", path: ["dateOfBirth"], message: "Date of birth can't be in the future" });
    if (d.membershipDate && d.membershipDate > today())
      ctx.addIssue({ code: "custom", path: ["membershipDate"], message: "Membership date can't be in the future" });
    if (d.withInitialTerm) {
      const r = termFieldsSchema.safeParse({ committeeRoleId: "", unitId: "", termEnd: "", remarks: "", ...d.initialTerm });
      if (!r.success)
        for (const issue of r.error.issues)
          ctx.addIssue({ code: "custom", path: ["initialTerm", ...issue.path.map(String)], message: issue.message });
      else if (r.data.termEnd && r.data.termEnd < r.data.termStart)
        ctx.addIssue({ code: "custom", path: ["initialTerm", "termEnd"], message: "Term end must be on or after term start" });
    }
  });
export type OfficerInput = z.infer<typeof officerSchema>;

export const statusSchema = z
  .object({
    status: z.enum(["ACTIVE", "INACTIVE"]),
    effectiveDate: date("Effective date is required"),
    endOfTerm: optDate,
    reason: z.string().trim().max(500),
  })
  .superRefine((d, ctx) => {
    if (d.status === "INACTIVE") {
      if (!d.endOfTerm)
        ctx.addIssue({ code: "custom", path: ["endOfTerm"], message: "End of Term date is required when setting an officer inactive" });
      else if (d.endOfTerm > today())
        ctx.addIssue({ code: "custom", path: ["endOfTerm"], message: "End of term can't be in the future" });
      if (!d.reason)
        ctx.addIssue({ code: "custom", path: ["reason"], message: "Reason for inactive status is required" });
    }
  });
export type StatusInput = z.infer<typeof statusSchema>;

export const endTermSchema = z.object({
  termEnd: date("Term end date is required"),
  remarks: z.string().trim().max(255),
});
export type EndTermInput = z.infer<typeof endTermSchema>;

export const trainingSchema = z
  .object({
    title: req("Topic / title is required").max(200),
    description: z.string().trim().max(2000),
    venue: req("Venue is required").max(200),
    startDate: date("Training date is required"),
    endDate: optDate,
    trainingTypeId: req("Choose a training type"),
    mode: z.enum(["F2F", "VIRTUAL"], { message: "Choose a mode" }),
    organizer: req("Organizer is required").max(160),
    resourceSpeaker: z.string().trim().max(160),
    status: z.enum(["UPCOMING", "COMPLETED", "CANCELLED"]),
    cancelReason: z.string().trim().max(500),
  })
  .superRefine((d, ctx) => {
    if (d.endDate && d.endDate < d.startDate)
      ctx.addIssue({ code: "custom", path: ["endDate"], message: "End date must be on or after the training date" });
    if (d.status === "CANCELLED" && !d.cancelReason)
      ctx.addIssue({ code: "custom", path: ["cancelReason"], message: "Give a reason for cancelling" });
    if (d.status === "COMPLETED" && d.startDate > today())
      ctx.addIssue({ code: "custom", path: ["status"], message: "A training dated in the future can't be completed yet" });
  });
export type TrainingInput = z.infer<typeof trainingSchema>;

const username = z
  .string()
  .trim()
  .min(3, "Username needs at least 3 characters")
  .max(30)
  .regex(/^[a-z0-9._]+$/, "Use lowercase letters, numbers, dots, or underscores");
const password = z.string().min(8, "Password needs at least 8 characters").max(72);

export const userSchema = z.object({
  fullName: req("Full name is required").max(120),
  username,
  email: z.string().trim().max(191).email("Enter a valid email address"),
  roleId: req("Choose a role"),
  status: z.enum(["ACTIVE", "INACTIVE"]),
  password: z.string(),
});
export const userCreateSchema = userSchema.extend({ password });
export type UserInput = z.infer<typeof userSchema>;

export const resetPasswordSchema = z
  .object({ password, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Passwords don't match" });
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const changePasswordSchema = z
  .object({ current: z.string().min(1, "Enter your current password").max(200), password, confirm: z.string() })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Passwords don't match" })
  .refine((d) => d.password !== d.current, { path: ["password"], message: "Choose a password different from the current one" });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export const refSchema = z.object({
  name: req("Name is required").max(80),
  location: z.string().trim().max(160),
});
export type RefInput = z.infer<typeof refSchema>;
