import "dotenv/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

function parseDatabaseUrl(url: string) {
  const u = new URL(url);
  return {
    host: u.hostname,
    port: u.port ? Number(u.port) : 3306,
    user: u.username || "root",
    password: u.password || "",
    database: u.pathname.replace("/", ""),
  };
}

const dbUrl = process.env.DATABASE_URL!;
const config = parseDatabaseUrl(dbUrl);
const adapter = new PrismaMariaDb(config);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding database...");

  // ─── ROLES ───────────────────────────────────────────
  const superAdminRole = await prisma.role.upsert({
    where: { name: "Super Admin" },
    update: {},
    create: { name: "Super Admin", description: "Full system access" },
  });

  const boardSecRole = await prisma.role.upsert({
    where: { name: "Board Secretary" },
    update: {},
    create: { name: "Board Secretary", description: "Officer and governance management" },
  });

  const hrDevRole = await prisma.role.upsert({
    where: { name: "HR Development Specialist" },
    update: {},
    create: { name: "HR Development Specialist", description: "Training and development management" },
  });

  console.log("✅ Roles seeded");

  // ─── USERS ───────────────────────────────────────────
  const hashedPassword = await bcrypt.hash("password", 12);

  await prisma.user.upsert({
    where: { username: "superadmin" },
    update: {},
    create: {
      fullName: "Super Administrator",
      username: "superadmin",
      email: "superadmin@bmpccnag.com",
      passwordHash: hashedPassword,
      roleId: superAdminRole.id,
      status: "ACTIVE",
    },
  });

  await prisma.user.upsert({
    where: { username: "boardsec" },
    update: {},
    create: {
      fullName: "Board Secretary",
      username: "boardsec",
      email: "boardsecretary@bmpccnag.com",
      passwordHash: hashedPassword,
      roleId: boardSecRole.id,
      status: "ACTIVE",
    },
  });

  await prisma.user.upsert({
    where: { username: "hrdev" },
    update: {},
    create: {
      fullName: "HR Development Specialist",
      username: "hrdev",
      email: "hr@bmpccnag.com",
      passwordHash: hashedPassword,
      roleId: hrDevRole.id,
      status: "ACTIVE",
    },
  });

  console.log("✅ Users seeded");

  // ─── POSITIONS ─────────────────────────────────────
  const positions = [
    "Chairperson",
    "Vice Chairperson",
    "Secretary",
    "Treasurer",
    "Auditor",
    "Director",
    "Member",
    "Committee Head",
    "Committee Secretary",
    "Committee Member",
  ];

  for (const name of positions) {
    await prisma.position.upsert({
      where: { name },
      update: {},
      create: { name, status: "ACTIVE" },
    });
  }
  console.log("✅ Positions seeded");

  // ─── COMMITTEES ────────────────────────────────────
  const committees = [
    { name: "Board of Directors", description: "Governing body of the cooperative" },
    { name: "Audit Committee", description: "Internal audit and compliance" },
    { name: "Election Committee", description: "Manages cooperative elections" },
    { name: "Education Committee", description: "Training and education programs" },
    { name: "Credit Committee", description: "Loan approval and credit policies" },
    { name: "Ethics Committee", description: "Code of conduct and ethics" },
    { name: "Mediation & Conciliation Committee", description: "Conflict resolution" },
    { name: "Gender and Development Committee", description: "GAD initiatives" },
  ];

  for (const c of committees) {
    await prisma.committee.upsert({
      where: { name: c.name },
      update: {},
      create: { name: c.name, description: c.description, status: "ACTIVE" },
    });
  }
  console.log("✅ Committees seeded");

  // ─── BRANCHES ──────────────────────────────────────
  const branches = [
    { name: "Main Branch", location: "Main Office" },
    { name: "Branch 1", location: "Location 1" },
    { name: "Branch 2", location: "Location 2" },
    { name: "Branch 3", location: "Location 3" },
    { name: "Branch 4", location: "Location 4" },
  ];

  for (const b of branches) {
    await prisma.branch.upsert({
      where: { name: b.name },
      update: {},
      create: { name: b.name, location: b.location, status: "ACTIVE" },
    });
  }
  console.log("✅ Branches seeded");

  // ─── TRAINING TYPES ────────────────────────────────
  const trainingTypes = [
    "Mandatory Training",
    "Elective Training",
    "Seminar",
    "Workshop",
    "Conference",
    "Webinar",
    "On-the-Job Training",
  ];

  for (const name of trainingTypes) {
    await prisma.trainingType.upsert({
      where: { name },
      update: {},
      create: { name, status: "ACTIVE" },
    });
  }
  console.log("✅ Training types seeded");

  // ─── SAMPLE OFFICERS ───────────────────────────────
  const mainBranch = await prisma.branch.findUnique({ where: { name: "Main Branch" } });
  const chairPosition = await prisma.position.findUnique({ where: { name: "Chairperson" } });
  const bodCommittee = await prisma.committee.findUnique({ where: { name: "Board of Directors" } });
  const secPosition = await prisma.position.findUnique({ where: { name: "Secretary" } });
  const auditCommittee = await prisma.committee.findUnique({ where: { name: "Audit Committee" } });

  const officer1 = await prisma.officer.upsert({
    where: { id: 1 },
    update: {},
    create: {
      lastName: "Dela Cruz",
      firstName: "Juan",
      middleName: "Santos",
      dateOfBirth: new Date("1975-06-15"),
      civilStatus: "Married",
      address: "123 Main Street, Manila",
      spouse: "Maria Dela Cruz",
      status: "ACTIVE",
    },
  });

  await prisma.officerTerm.create({
    data: {
      officerId: officer1.id,
      positionId: chairPosition?.id,
      committeeId: bodCommittee?.id,
      branchId: mainBranch?.id,
      unit: "Main",
      role: "Board Chairperson",
      termStart: new Date("2024-01-01"),
      termEnd: new Date("2026-12-31"),
      isCurrent: true,
    },
  }).catch(() => {});

  const officer2 = await prisma.officer.upsert({
    where: { id: 2 },
    update: {},
    create: {
      lastName: "Santos",
      firstName: "Maria",
      middleName: "Reyes",
      dateOfBirth: new Date("1980-03-22"),
      civilStatus: "Single",
      address: "456 Oak Avenue, Quezon City",
      status: "ACTIVE",
    },
  });

  await prisma.officerTerm.create({
    data: {
      officerId: officer2.id,
      positionId: secPosition?.id,
      committeeId: auditCommittee?.id,
      branchId: mainBranch?.id,
      unit: "Main",
      role: "Audit Committee Secretary",
      termStart: new Date("2024-01-01"),
      termEnd: new Date("2026-12-31"),
      isCurrent: true,
    },
  }).catch(() => {});

  const officer3 = await prisma.officer.upsert({
    where: { id: 3 },
    update: {},
    create: {
      lastName: "Reyes",
      firstName: "Pedro",
      middleName: "Garcia",
      dateOfBirth: new Date("1968-11-08"),
      civilStatus: "Married",
      address: "789 Pine Road, Makati",
      spouse: "Ana Reyes",
      status: "INACTIVE",
      inactiveReason: "End of Term",
      inactiveDate: new Date("2023-12-31"),
    },
  });

  await prisma.officerTerm.create({
    data: {
      officerId: officer3.id,
      positionId: chairPosition?.id,
      committeeId: bodCommittee?.id,
      branchId: mainBranch?.id,
      unit: "Main",
      role: "Former Board Chairperson",
      termStart: new Date("2021-01-01"),
      termEnd: new Date("2023-12-31"),
      isCurrent: false,
    },
  }).catch(() => {});

  console.log("✅ Sample officers seeded");

  // ─── SAMPLE TRAININGS ──────────────────────────────
  const mandatoryType = await prisma.trainingType.findUnique({ where: { name: "Mandatory Training" } });
  const seminarType = await prisma.trainingType.findUnique({ where: { name: "Seminar" } });

  await prisma.training.upsert({
    where: { id: 1 },
    update: {},
    create: {
      topic: "Cooperative Governance Training",
      description: "Comprehensive training on cooperative governance principles and best practices.",
      venue: "BMPC Conference Hall",
      trainingDate: new Date("2026-06-15"),
      trainingTypeId: mandatoryType?.id,
      trainingMode: "F2F",
      organizer: "BMPC Training Division",
      resourceSpeaker: "Dr. Maria Santos",
      status: "UPCOMING",
    },
  });

  await prisma.training.upsert({
    where: { id: 2 },
    update: {},
    create: {
      topic: "Financial Literacy Seminar",
      description: "Enhancing financial literacy among cooperative officers.",
      venue: "Virtual (Zoom)",
      trainingDate: new Date("2025-12-10"),
      trainingTypeId: seminarType?.id,
      trainingMode: "VIRTUAL",
      organizer: "CDA",
      resourceSpeaker: "Prof. Juan Dela Cruz",
      status: "COMPLETED",
    },
  });

  console.log("✅ Sample trainings seeded");
  console.log("🎉 Database seeding completed!");
}

main()
  .catch((e) => {
    console.error("❌ Seeding error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
