import "dotenv/config";
import bcrypt from "bcryptjs";
import { subHours } from "date-fns";
import { prisma } from "../lib/prisma";
import { isCurrentTerm } from "../lib/terms";
import type { Attendee, AuditLog, Dependent, Education, Officer, OfficerTerm, RefItem, StatusChange, Training } from "../lib/types";
import { relDate, todayStr } from "../lib/utils";

// Sample data for development: fictional people, never for production use.

const T0 = "2026-01-05T08:00:00.000Z";
const ts = { createdAt: T0, updatedAt: T0 };
const live = { deletedAt: null, deletedBy: null, restoredAt: null, restoredBy: null };

function ref(prefix: string, names: (string | [string, string] | [string, string, boolean])[]): RefItem[] {
  return names.map((n, i) => {
    const [name, location, active] = Array.isArray(n) ? n : [n, undefined, true];
    return {
      id: `${prefix}-${i + 1}`,
      name,
      active: active ?? true,
      ...(location !== undefined ? { location } : {}),
      ...ts,
    };
  });
}

function buildSeed() {
  const positions = ref("pos", ["Chairperson", "Vice-Chairperson", "Secretary", "Treasurer", "Member"]);
  const committees = ref("com", [
    "Board of Directors",
    "Audit Committee",
    "Election Committee",
    "Credit Committee",
    "Ethics Committee",
    "Mediation and Conciliation Committee",
    "Education and Training Committee",
    "Gender and Development Committee",
  ]);
  const branches = ref("br", [
    ["Barbaza Main Office", "Poblacion, Barbaza, Antique"],
    ["Tibiao Branch", "Poblacion, Tibiao, Antique"],
    ["Culasi Branch", "Centro Norte, Culasi, Antique"],
    ["San Jose Branch", "San Jose de Buenavista, Antique"],
  ]);
  const units = ref("unit", [
    "Administration",
    "Finance",
    "Credit and Collection",
    "Savings and Deposits",
    "Marketing",
    ["Consumer Store", undefined as unknown as string, false],
  ]);
  const committeeRoles = ref("crole", ["Chairperson", "Vice-Chairperson", "Secretary", "Member"]);
  const educationalAttainments = ref("educ", [
    "Elementary Graduate",
    "High School Graduate",
    "Vocational / Technical",
    "College Undergraduate",
    "College Graduate",
    "Master's Degree",
    "Doctorate",
  ]);
  const civilStatuses = ref("cs", ["Single", "Married", "Widowed", "Separated"]);
  const trainingTypes = ref("tt", ["Seminar", "Workshop", "Orientation", "Conference"]);

  // committee / position / role lookups
  const C = { bod: "com-1", audit: "com-2", elec: "com-3", credit: "com-4", ethics: "com-5", med: "com-6", edu: "com-7", gad: "com-8" };
  const P = { chair: "pos-1", vice: "pos-2", sec: "pos-3", treas: "pos-4", member: "pos-5" };
  const R = { chair: "crole-1", vice: "crole-2", sec: "crole-3", member: "crole-4" };
  const B = { main: "br-1", tibiao: "br-2", culasi: "br-3", sj: "br-4" };

  const roles = [
    { id: "role-1", code: "SUPER_ADMIN" as const, name: "Super Admin", ...ts },
    { id: "role-2", code: "BOARD_SECRETARY" as const, name: "Board Secretary", ...ts },
    { id: "role-3", code: "HR_DEV" as const, name: "HR Development Specialist", ...ts },
  ];

  const users = [
    { id: "usr-1", fullName: "Juan Miguel Dela Peña", username: "superadmin", email: "superadmin@barbazampc.coop", roleId: "role-1" },
    { id: "usr-2", fullName: "Maria Cristina Belarmino", username: "boardsec", email: "boardsecretary@barbazampc.coop", roleId: "role-2" },
    { id: "usr-3", fullName: "Kristine Joy Panaguiton", username: "hrdev", email: "hr@barbazampc.coop", roleId: "role-3" },
    { id: "usr-4", fullName: "Paolo Andres Sumaylo", username: "psumaylo", email: "psumaylo@barbazampc.coop", roleId: "role-2", status: "INACTIVE" as const },
  ].map((u) => ({
    status: "ACTIVE" as const,
    lastLoginAt: null,
    ...live,
    ...ts,
    ...u,
  }));

  type OSeed = Partial<Officer> & Pick<Officer, "lastName" | "firstName" | "middleName" | "sex">;
  const oSeeds: OSeed[] = [
    { firstName: "Rosario", middleName: "Dela Cruz", lastName: "Magbanua", sex: "Female", dateOfBirth: "1968-04-12", civilStatusId: "cs-2", spouseName: "Ernesto Magbanua", occupation: "Retired Public School Teacher", employer: "DepEd Antique (retired)", membershipDate: "1998-06-15", address: "Purok 3, Poblacion, Barbaza, Antique" },
    { firstName: "Eduardo", middleName: "Villanueva", lastName: "Tan", sex: "Male", dateOfBirth: "1971-09-03", civilStatusId: "cs-2", spouseName: "Liza Tan", occupation: "Rice Farmer and Trader", employer: "Self-employed", membershipDate: "2002-01-20", address: "Brgy. Malabor, Tibiao, Antique" },
    { firstName: "Maricel", middleName: "Santos", lastName: "Alcantara", sex: "Female", dateOfBirth: "1983-11-22", civilStatusId: "cs-1", occupation: "Municipal Records Officer", employer: "LGU Barbaza", membershipDate: "2009-03-02", address: "Brgy. Ipil, Barbaza, Antique" },
    { firstName: "Ramon", middleName: "Fernandez", lastName: "Javier", sex: "Male", dateOfBirth: "1975-02-14", civilStatusId: "cs-2", spouseName: "Annaliza Javier", occupation: "Certified Public Accountant", employer: "Javier & Associates", membershipDate: "2005-07-11", address: "Brgy. Lisub, Barbaza, Antique" },
    { firstName: "Lourdes", middleName: "Gonzales", lastName: "Bautista", sex: "Female", dateOfBirth: "1965-06-30", civilStatusId: "cs-3", occupation: "Sari-sari Store Owner", employer: "Self-employed", membershipDate: "1995-10-05", address: "Centro Sur, Culasi, Antique" },
    { firstName: "Antonio", middleName: "Reyes", lastName: "Salvador", suffix: "Sr.", sex: "Male", dateOfBirth: "1950-01-17", civilStatusId: "cs-2", spouseName: "Remedios Salvador", occupation: "Retired Municipal Agriculturist", employer: "LGU Barbaza (retired)", membershipDate: "1988-02-01", address: "Purok 1, Poblacion, Barbaza, Antique", status: "INACTIVE", endOfTerm: "2016-03-25", inactiveReason: "Retired from cooperative service after completing the maximum consecutive terms." },
    { firstName: "Teresita", middleName: "Mendoza", lastName: "Ocampo", sex: "Female", dateOfBirth: "1960-08-08", civilStatusId: "cs-2", spouseName: "Roberto Ocampo", occupation: "Midwife", employer: "Rural Health Unit, Barbaza", membershipDate: "1990-05-19", address: "Brgy. San Ramon, Barbaza, Antique" },
    { firstName: "Jose", middleName: "Ramos", lastName: "Lim", sex: "Male", dateOfBirth: "1979-12-01", civilStatusId: "cs-2", spouseName: "Cherry Lim", occupation: "Bank Branch Supervisor", employer: "Rural Bank of San Jose", membershipDate: "2008-09-09", address: "Brgy. 4, San Jose de Buenavista, Antique" },
    { firstName: "Nenita", middleName: "Castillo", lastName: "Aquino", sex: "Female", dateOfBirth: "1986-05-25", civilStatusId: "cs-2", spouseName: "Dennis Aquino", occupation: "Bookkeeper", employer: "Tibiao Fish Port Market Vendors Assn.", membershipDate: "2012-04-16", address: "Brgy. Importante, Tibiao, Antique" },
    { firstName: "Fernando", middleName: "Pascual", lastName: "Navarro", sex: "Male", dateOfBirth: "1948-03-11", civilStatusId: "cs-2", spouseName: "Gloria Navarro", occupation: "Retired Postmaster", employer: "PhilPost (retired)", membershipDate: "1987-08-08", address: "Brgy. Cadiao, Barbaza, Antique", status: "INACTIVE", endOfTerm: "2016-03-25", inactiveReason: "Deceased (passed away in 2017)." },
    { firstName: "Grace", middleName: "Villareal", lastName: "Soriano", sex: "Female", dateOfBirth: "1977-07-19", civilStatusId: "cs-2", spouseName: "Arnel Soriano", occupation: "High School Teacher", employer: "Culasi National High School", membershipDate: "2004-11-30", address: "Brgy. Flores, Culasi, Antique" },
    { firstName: "Rodel", middleName: "Abad", lastName: "Montero", sex: "Male", dateOfBirth: "1981-10-09", civilStatusId: "cs-1", occupation: "Barangay Kagawad", employer: "Brgy. Bayubay, Barbaza", membershipDate: "2010-02-22", address: "Brgy. Bayubay, Barbaza, Antique" },
    { firstName: "Analyn", middleName: "Torres", lastName: "Gallardo", sex: "Female", dateOfBirth: "1988-01-28", civilStatusId: "cs-2", spouseName: "Jayson Gallardo", occupation: "Social Worker", employer: "MSWDO Tibiao", membershipDate: "2014-06-06", address: "Brgy. Tuno, Tibiao, Antique" },
    { firstName: "Benjamin", middleName: "Cruz", lastName: "Evangelista", sex: "Male", dateOfBirth: "1973-04-04", civilStatusId: "cs-4", occupation: "Agricultural Technician", employer: "Office of the Provincial Agriculturist", membershipDate: "2001-03-15", address: "Brgy. 7, San Jose de Buenavista, Antique" },
    { firstName: "Cecilia", middleName: "Flores", lastName: "Dimaculangan", sex: "Female", dateOfBirth: "1969-09-15", civilStatusId: "cs-2", spouseName: "Ricardo Dimaculangan", occupation: "Lupon Tagapamayapa Member", employer: "Brgy. Poblacion, Barbaza", membershipDate: "1999-12-12", address: "Purok 5, Poblacion, Barbaza, Antique" },
    { firstName: "Mark Anthony", middleName: "Ladrido", lastName: "Sumugat", sex: "Male", dateOfBirth: "1984-02-02", civilStatusId: "cs-1", occupation: "Seafarer", employer: "Overseas (Marine Engineer)", membershipDate: "2007-05-05", address: "Brgy. Igcalawagan, Culasi, Antique", status: "INACTIVE", endOfTerm: "2021-08-31", inactiveReason: "Resigned to work overseas as a marine engineer." },
  ];

  const officers: Officer[] = oSeeds.map((o, i) => ({
    id: `off-${String(i + 1).padStart(2, "0")}`,
    officerNo: `BMPC-OF-${String(i + 1).padStart(4, "0")}`,
    suffix: "",
    dateOfBirth: null,
    civilStatusId: null,
    contactNumber: `0917 ${String(5100000 + i * 731).slice(0, 3)} ${String(4000 + i * 173).slice(0, 4)}`,
    email: `${o.firstName.toLowerCase().replace(/\s+/g, "")}.${o.lastName.toLowerCase()}@gmail.com`,
    address: "",
    photo: null,
    spouseName: "",
    occupation: "",
    employer: "",
    membershipDate: null,
    status: "ACTIVE",
    endOfTerm: null,
    inactiveReason: "",
    ...live,
    ...ts,
    ...o,
  }));

  // [officer#, committee, position, role, branch, start, end, current, unit?]
  type TS = [number, string, string, string, string, string, string | null, boolean, string?];
  const CUR_END = "2027-03-27";
  const tSeeds: TS[] = [
    // Board of Directors — chairperson lineage
    [6, C.bod, P.chair, R.chair, B.main, "2010-03-27", "2016-03-25", false, "unit-1"],
    [7, C.bod, P.chair, R.chair, B.main, "2016-03-26", "2023-03-24", false, "unit-1"],
    [1, C.bod, P.chair, R.chair, B.main, "2023-03-25", CUR_END, true, "unit-1"],
    // Board of Directors — other seats
    [7, C.bod, P.member, R.member, B.main, "2010-03-27", "2016-03-25", false],
    [1, C.bod, P.member, R.member, B.main, "2019-03-30", "2023-03-24", false],
    [2, C.bod, P.vice, R.vice, B.tibiao, "2021-03-27", CUR_END, true],
    [3, C.bod, P.sec, R.sec, B.main, "2022-03-26", relDate(18), true, "unit-1"],
    [4, C.bod, P.treas, R.member, B.main, "2020-03-28", CUR_END, true, "unit-2"],
    [5, C.bod, P.member, R.member, B.culasi, "2019-03-30", CUR_END, true],
    // Audit Committee
    [10, C.audit, P.sec, R.sec, B.main, "2010-03-27", "2016-03-25", false],
    [5, C.audit, P.chair, R.chair, B.culasi, "2013-03-23", "2019-03-29", false],
    [11, C.audit, P.sec, R.sec, B.culasi, "2016-03-26", "2022-03-25", false],
    [8, C.audit, P.member, R.member, B.sj, "2016-03-26", "2019-03-29", false],
    [8, C.audit, P.chair, R.chair, B.sj, "2019-03-30", relDate(40), true],
    [9, C.audit, P.sec, R.sec, B.tibiao, "2022-03-26", CUR_END, true],
    // Credit Committee
    [2, C.credit, P.member, R.member, B.tibiao, "2016-03-26", "2021-03-26", false, "unit-3"],
    [16, C.credit, P.member, R.member, B.culasi, "2012-03-24", "2016-03-25", false, "unit-6"],
    [16, C.credit, P.chair, R.chair, B.culasi, "2016-03-26", "2021-08-31", false, "unit-3"],
    [11, C.credit, P.chair, R.chair, B.culasi, "2022-03-26", CUR_END, true, "unit-3"],
    // Other committees
    [7, C.ethics, P.chair, R.chair, B.main, "2023-03-25", CUR_END, true],
    [12, C.elec, P.chair, R.chair, B.main, "2021-03-27", relDate(55), true],
    [13, C.edu, P.member, R.member, B.tibiao, "2019-03-30", "2023-03-24", false],
    [13, C.gad, P.chair, R.chair, B.tibiao, "2023-03-25", CUR_END, true],
    [14, C.edu, P.chair, R.chair, B.sj, "2020-03-28", CUR_END, true, "unit-5"],
    [15, C.med, P.chair, R.chair, B.main, "2018-03-24", relDate(25), true],
  ];
  const terms: OfficerTerm[] = tSeeds.map(([o, committeeId, positionId, committeeRoleId, branchId, termStart, termEnd, isCurrent, unitId], i) => ({
    id: `term-${String(i + 1).padStart(3, "0")}`,
    officerId: `off-${String(o).padStart(2, "0")}`,
    committeeId,
    positionId,
    committeeRoleId,
    branchId,
    unitId: unitId ?? null,
    termStart,
    termEnd,
    isCurrent,
    remarks: "",
    ...ts,
  }));

  const dependents: Dependent[] = [
    ["off-01", "Paolo Magbanua", "Son", "1995-02-11"],
    ["off-01", "Patricia Magbanua", "Daughter", "1998-07-23"],
    ["off-02", "Erika Tan", "Daughter", "2004-10-02"],
    ["off-04", "Ramon Javier Jr.", "Son", "2008-01-15"],
    ["off-07", "Roberto Ocampo Jr.", "Son", "1988-05-05"],
    ["off-09", "Dianne Aquino", "Daughter", "2015-09-19"],
    ["off-13", "Jaycee Gallardo", "Son", "2017-12-03"],
  ].map(([officerId, name, relationship, dateOfBirth], i) => ({ id: `dep-${i + 1}`, officerId, name, relationship, dateOfBirth, ...ts }));

  const education: Education[] = (
    [
      ["off-01", "educ-6", "West Visayas State University", "Master of Arts in Education", 2004],
      ["off-01", "educ-5", "University of Antique", "Bachelor of Elementary Education", 1989],
      ["off-02", "educ-2", "Tibiao National High School", "", 1988],
      ["off-03", "educ-5", "University of Antique", "BS Office Administration", 2004],
      ["off-04", "educ-5", "University of San Agustin", "BS Accountancy", 1996],
      ["off-05", "educ-4", "St. Anthony's College", "BS Commerce", null],
      ["off-07", "educ-3", "Antique School of Midwifery", "Midwifery", 1980],
      ["off-08", "educ-5", "University of Iloilo", "BS Business Administration", 2000],
      ["off-11", "educ-6", "University of Antique", "MA in Teaching Mathematics", 2010],
      ["off-14", "educ-5", "Central Philippine University", "BS Agriculture", 1994],
    ] as const
  ).map(([officerId, attainmentId, school, course, yearGraduated], i) => ({ id: `edu-${i + 1}`, officerId, attainmentId, school, course, yearGraduated, ...ts }));

  const statusChanges: StatusChange[] = officers
    .filter((o) => o.status === "INACTIVE")
    .map((o, i) => ({
      id: `sc-${i + 1}`,
      officerId: o.id,
      status: "INACTIVE" as const,
      effectiveDate: o.endOfTerm!,
      endOfTerm: o.endOfTerm,
      reason: o.inactiveReason,
      changedBy: "usr-1",
      createdAt: `${o.endOfTerm}T09:00:00.000Z`,
    }));

  type TrSeed = Omit<Training, keyof typeof live | "createdAt" | "updatedAt" | "id">;
  const trSeeds: TrSeed[] = [
    { title: "Basic Cooperative Course for New Officers", description: "Pre-service course on cooperative principles, RA 9520, and the duties of elected officers.", venue: "BMPC Training Hall, Barbaza", startDate: "2025-11-14", endDate: "2025-11-15", trainingTypeId: "tt-3", mode: "F2F", organizer: "Barbaza MPC Education Committee", resourceSpeaker: "Atty. Ma. Teresa Lagdameo", status: "COMPLETED", cancelReason: "" },
    { title: "Cooperative Governance and Management", description: "Board roles, policy formulation, and governance accountability for cooperative directors.", venue: "Antique Provincial Capitol Social Hall, San Jose", startDate: "2026-02-19", endDate: "2026-02-20", trainingTypeId: "tt-1", mode: "F2F", organizer: "CDA Iloilo Extension Office", resourceSpeaker: "Dr. Leonardo P. Castañeda", status: "COMPLETED", cancelReason: "" },
    { title: "Fundamentals of Cooperative Accounting for Non-Accountants", description: "Reading financial statements, budgeting, and internal control for committee officers.", venue: "BMPC Training Hall, Barbaza", startDate: "2026-04-23", endDate: "2026-04-24", trainingTypeId: "tt-2", mode: "F2F", organizer: "Barbaza MPC", resourceSpeaker: "Ramon F. Javier, CPA", status: "COMPLETED", cancelReason: "" },
    { title: "Gender and Development Orientation", description: "GAD mainstreaming, harmonized GAD guidelines, and the cooperative GAD plan and budget.", venue: "Zoom", startDate: "2026-06-17", endDate: null, trainingTypeId: "tt-3", mode: "VIRTUAL", organizer: "Antique Federation of Cooperatives", resourceSpeaker: "Prof. Ana Liza Gumban", status: "COMPLETED", cancelReason: "" },
    { title: "Credit Risk Management for Credit Committees", description: "Loan evaluation, delinquency monitoring, and credit policy review.", venue: "Google Meet", startDate: "2026-09-10", endDate: null, trainingTypeId: "tt-1", mode: "VIRTUAL", organizer: "CDA Iloilo Extension Office", resourceSpeaker: "Engr. Victor M. Dalisay", status: "COMPLETED", cancelReason: "" },
    { title: "Mediation and Conciliation Skills Training", description: "Hands-on dispute resolution for the Mediation and Conciliation Committee.", venue: "Culasi Branch Conference Room", startDate: "2026-10-08", endDate: null, trainingTypeId: "tt-2", mode: "F2F", organizer: "Barbaza MPC", resourceSpeaker: "Atty. Gerardo B. Villaflor", status: "CANCELLED", cancelReason: "Postponed because of Typhoon signal no. 2 over Antique; to be rescheduled in 2027." },
    { title: "Strategic Planning Workshop 2027–2029", description: "Board and committee officers draft the three-year development plan.", venue: "Tibiao Kawa Hot Bath Resort Function Hall", startDate: relDate(5), endDate: relDate(6), trainingTypeId: "tt-2", mode: "F2F", organizer: "Barbaza MPC Board of Directors", resourceSpeaker: "Dr. Leonardo P. Castañeda", status: "UPCOMING", cancelReason: "" },
    { title: "Regional Cooperative Congress", description: "Annual congress of Western Visayas cooperatives: policy updates and best practices.", venue: "Iloilo Convention Center, Iloilo City", startDate: relDate(21), endDate: relDate(23), trainingTypeId: "tt-4", mode: "F2F", organizer: "Cooperative Development Authority Region VI", resourceSpeaker: "Various speakers", status: "UPCOMING", cancelReason: "" },
  ];
  const trainings: Training[] = trSeeds.map((t, i) => ({ id: `trn-${i + 1}`, ...t, ...live, ...ts }));

  // [training#, officer#, attendance]
  const attSeeds: [number, number, Attendee["attendance"]][] = [
    [1, 3, "PRESENT"], [1, 9, "PRESENT"], [1, 12, "PRESENT"], [1, 13, "ABSENT"],
    [2, 1, "PRESENT"], [2, 2, "PRESENT"], [2, 3, "PRESENT"], [2, 4, "PRESENT"], [2, 5, "ABSENT"], [2, 7, "PRESENT"],
    [3, 8, "PRESENT"], [3, 9, "PRESENT"], [3, 11, "PRESENT"], [3, 4, "PRESENT"], [3, 1, "ABSENT"],
    [4, 13, "PRESENT"], [4, 7, "PRESENT"], [4, 15, "ABSENT"], [4, 3, "PRESENT"],
    [5, 11, "PRESENT"], [5, 2, "PRESENT"], [5, 8, "ABSENT"],
    [6, 15, "PENDING"],
    [7, 1, "PENDING"], [7, 2, "PENDING"], [7, 3, "PENDING"], [7, 4, "PENDING"], [7, 14, "PENDING"],
    [8, 1, "PENDING"], [8, 7, "PENDING"],
  ];
  const attendees: Attendee[] = attSeeds.map(([t, o, attendance], i) => ({
    id: `att-${i + 1}`,
    trainingId: `trn-${t}`,
    officerId: `off-${String(o).padStart(2, "0")}`,
    attendance,
certificate: null,
    ...ts,
  }));

  const now = new Date();
  const log = (h: number, userId: string, userName: string, action: AuditLog["action"], module: AuditLog["module"], description: string, recordId: string | null = null, oldValues: AuditLog["oldValues"] = null, newValues: AuditLog["newValues"] = null): AuditLog => ({
    id: `log-seed-${h}-${action}`,
    userId,
    userName,
    action,
    module,
    description,
    recordId,
    oldValues,
    newValues,
    ipAddress: "192.168.1." + (10 + (h % 40)),
    createdAt: subHours(now, h).toISOString(),
  });
  const SA = ["usr-1", "Juan Miguel Dela Peña"] as const;
  const BS = ["usr-2", "Maria Cristina Belarmino"] as const;
  const HR = ["usr-3", "Kristine Joy Panaguiton"] as const;
  const auditLogs: AuditLog[] = [
    log(150, ...SA, "LOGIN", "Auth", "Signed in"),
    log(149, ...SA, "UPDATE", "Reference Data", "Deactivated unit “Consumer Store”", "unit-6", { active: true }, { active: false }),
    log(126, ...BS, "LOGIN", "Auth", "Signed in"),
    log(125, ...BS, "UPDATE", "Officers", "Updated officer BMPC-OF-0009 (Nenita C. Aquino)", "off-09", { contactNumber: "0917 000 0000" }, { contactNumber: "0917 517 5584" }),
    log(101, ...HR, "FAILED_LOGIN", "Auth", "Failed sign-in attempt for “hrdev”"),
    log(100, ...HR, "LOGIN", "Auth", "Signed in"),
    log(99, ...HR, "CREATE", "Trainings", "Created training “Regional Cooperative Congress”", "trn-8"),
    log(98, ...HR, "CREATE", "Attendance", "Added 2 attendees to “Regional Cooperative Congress”", "trn-8"),
    log(74, ...BS, "CREATE", "Officer Terms", "Recorded Credit Committee Chairperson term for Grace V. Soriano", "term-019"),
    log(52, ...SA, "UPDATE", "Users", "Updated user “psumaylo”", "usr-4", { status: "ACTIVE" }, { status: "INACTIVE" }),
    log(51, ...SA, "STATUS_CHANGE", "Users", "Deactivated user “psumaylo”", "usr-4"),
    log(30, ...HR, "UPDATE", "Trainings", "Updated training “Strategic Planning Workshop 2027–2029”", "trn-7", { venue: "BMPC Training Hall" }, { venue: "Tibiao Kawa Hot Bath Resort Function Hall" }),
    log(28, ...HR, "EXPORT", "Reports", "Exported Training List (PDF)"),
    log(6, ...BS, "EXPORT", "Reports", "Exported Leadership History (Excel)"),
    log(5, ...BS, "LOGOUT", "Auth", "Signed out"),
  ].reverse();

  return { roles, users, officers, terms, dependents, education, statusChanges, refs: { positions, committees, branches, units, committeeRoles, educationalAttainments, civilStatuses, trainingTypes }, trainings, attendees, auditLogs };
}

const DATES = new Set(["dateOfBirth", "membershipDate", "endOfTerm", "termStart", "termEnd", "effectiveDate", "startDate", "endDate", "createdAt", "updatedAt"]);
const row = (o: object) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v && DATES.has(k) ? new Date(v) : v]));
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the sample rows match the models by construction
const rows = (l: object[]): any[] => l.map(row);

async function main() {
  if (await prisma.user.count()) {
    console.log("The database already has accounts, so nothing was seeded. To start over, empty it first with: npx prisma db push --force-reset");
    return;
  }
  const d = buildSeed();
  // With ADMIN_PASSWORD set, only the dropdown lists and one Super Admin are created: no sample people.
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (adminPassword !== undefined) {
    if (adminPassword.length < 8) throw new Error("ADMIN_PASSWORD must be at least 8 characters.");
    const username = process.env.ADMIN_USERNAME || "admin";
    Object.assign(d, { officers: [], terms: [], dependents: [], education: [], statusChanges: [], trainings: [], attendees: [], auditLogs: [] });
    d.users = [{ ...d.users[0]!, id: "usr-admin", fullName: process.env.ADMIN_NAME || "System Administrator", username, email: process.env.ADMIN_EMAIL || `${username}@example.invalid` }];
  }
  const passwordHash = await bcrypt.hash(adminPassword ?? "password", 12);
  const today = todayStr();
  const ref = (l: RefItem[]) => l.map((r, i) => ({ ...(row(r) as RefItem & { createdAt: Date; updatedAt: Date }), sortOrder: i + 1 }));
  await prisma.$transaction([
    prisma.role.createMany({ data: rows(d.roles) }),
    prisma.user.createMany({ data: rows(d.users).map((u) => ({ ...u, passwordHash })) }),
    prisma.position.createMany({ data: ref(d.refs.positions) }),
    prisma.committee.createMany({ data: ref(d.refs.committees) }),
    prisma.branch.createMany({ data: ref(d.refs.branches) }),
    prisma.unit.createMany({ data: ref(d.refs.units) }),
    prisma.committeeRole.createMany({ data: ref(d.refs.committeeRoles) }),
    prisma.educationalAttainment.createMany({ data: ref(d.refs.educationalAttainments) }),
    prisma.civilStatus.createMany({ data: ref(d.refs.civilStatuses) }),
    prisma.trainingType.createMany({ data: ref(d.refs.trainingTypes) }),
    prisma.officer.createMany({ data: rows(d.officers) }),
    prisma.officerTerm.createMany({ data: rows(d.terms.map((t) => ({ ...t, isCurrent: isCurrentTerm(t.termStart, t.termEnd, today) }))) }),
    prisma.dependent.createMany({ data: rows(d.dependents) }),
    prisma.officerEducation.createMany({ data: rows(d.education) }),
    prisma.officerStatusChange.createMany({ data: rows(d.statusChanges) }),
    prisma.training.createMany({ data: rows(d.trainings) }),
    prisma.trainingAttendee.createMany({ data: rows(d.attendees).map(({ certificate: _, ...a }) => a) }),
    prisma.auditLog.createMany({ data: rows(d.auditLogs).map((l) => ({ ...l, oldValues: l.oldValues ?? undefined, newValues: l.newValues ?? undefined })) }),
  ]);
  if (adminPassword !== undefined) return console.log(`Created the dropdown lists and the Super Admin account “${d.users[0]!.username}”.`);
  console.log(`Seeded ${d.officers.length} officers, ${d.terms.length} terms, ${d.trainings.length} trainings, and ${d.users.length} accounts (password: "password").`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
