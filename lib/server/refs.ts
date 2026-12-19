import "server-only";
import type { Prisma } from "@prisma/client";
import type { RefTable } from "../types";

export interface RefRow {
  id: string;
  name: string;
  active: boolean;
  location?: string;
  createdAt: Date;
  updatedAt: Date;
  _count?: Record<string, number>;
}

/** The reference tables share one shape, so one narrow interface covers them all. */
export interface RefDelegate {
  findMany(a: object): Promise<RefRow[]>;
  findFirst(a: object): Promise<RefRow | null>;
  findUnique(a: object): Promise<RefRow | null>;
  create(a: object): Promise<RefRow>;
  update(a: object): Promise<RefRow>;
  delete(a: object): Promise<RefRow>;
  aggregate(a: object): Promise<{ _max: { sortOrder: number | null } }>;
}

const MODELS = {
  positions: ["position", "terms"],
  committees: ["committee", "terms"],
  branches: ["branch", "terms"],
  units: ["unit", "terms"],
  committeeRoles: ["committeeRole", "terms"],
  educationalAttainments: ["educationalAttainment", "education"],
  civilStatuses: ["civilStatus", "officers"],
  trainingTypes: ["trainingType", "trainings"],
} as const satisfies Record<RefTable, readonly [keyof Prisma.TransactionClient, string]>;

export function refModel(db: Prisma.TransactionClient, table: RefTable) {
  const [model, usedBy] = MODELS[table];
  return { model: db[model] as unknown as RefDelegate, usedBy };
}
