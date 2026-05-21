import { getOfficers } from "@/services/officer.service";
import { prisma } from "@/lib/prisma";
import { OfficersClient } from "./officers-client";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{
    page?: string;
    search?: string;
    status?: string;
    positionId?: string;
    committeeId?: string;
    branchId?: string;
  }>;
}

export default async function OfficersPage({ searchParams }: PageProps) {
  const params = await searchParams;

  const [result, positions, committees, branches] = await Promise.all([
    getOfficers({
      page: params.page ? Number(params.page) : 1,
      search: params.search || undefined,
      status: params.status || undefined,
      positionId: params.positionId ? Number(params.positionId) : undefined,
      committeeId: params.committeeId ? Number(params.committeeId) : undefined,
      branchId: params.branchId ? Number(params.branchId) : undefined,
    }),
    prisma.position.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" } }),
    prisma.committee.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" } }),
    prisma.branch.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" } }),
  ]);

  return (
    <OfficersClient
      officers={JSON.parse(JSON.stringify(result.officers))}
      total={result.total}
      page={result.page}
      totalPages={result.totalPages}
      positions={JSON.parse(JSON.stringify(positions))}
      committees={JSON.parse(JSON.stringify(committees))}
      branches={JSON.parse(JSON.stringify(branches))}
      filters={params}
    />
  );
}
