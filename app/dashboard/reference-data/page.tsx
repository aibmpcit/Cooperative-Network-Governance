import { prisma } from "@/lib/prisma";
import { ReferenceDataClient } from "./reference-data-client";

export const dynamic = "force-dynamic";

export default async function ReferenceDataPage() {
  const [positions, committees, branches, trainingTypes] = await Promise.all([
    prisma.position.findMany({ orderBy: { name: "asc" } }),
    prisma.committee.findMany({ orderBy: { name: "asc" } }),
    prisma.branch.findMany({ orderBy: { name: "asc" } }),
    prisma.trainingType.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <ReferenceDataClient
      positions={JSON.parse(JSON.stringify(positions))}
      committees={JSON.parse(JSON.stringify(committees))}
      branches={JSON.parse(JSON.stringify(branches))}
      trainingTypes={JSON.parse(JSON.stringify(trainingTypes))}
    />
  );
}
