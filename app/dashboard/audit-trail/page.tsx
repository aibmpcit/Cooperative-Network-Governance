import { prisma } from "@/lib/prisma";
import { AuditTrailClient } from "./audit-trail-client";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ page?: string; module?: string; actionType?: string; search?: string }>;
}

export default async function AuditTrailPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const page = params.page ? Number(params.page) : 1;
  const limit = 20;

  const where: any = {};
  if (params.module) where.module = params.module;
  if (params.actionType) where.actionType = params.actionType;
  if (params.search) {
    where.description = { contains: params.search };
  }
  
  console.log("AUDIT TRAIL QUERY WHERE:", where);

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      include: { user: { select: { fullName: true, username: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.auditLog.count({ where }),
  ]);

  return (
    <AuditTrailClient
      logs={JSON.parse(JSON.stringify(logs))}
      total={total}
      page={page}
      totalPages={Math.ceil(total / limit)}
      filters={params}
    />
  );
}
