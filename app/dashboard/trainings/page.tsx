import { getTrainings } from "@/services/training.service";
import { prisma } from "@/lib/prisma";
import { TrainingsClient } from "./trainings-client";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<{ page?: string; search?: string; status?: string; trainingTypeId?: string }>;
}

export default async function TrainingsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const [result, trainingTypes, officers] = await Promise.all([
    getTrainings({
      page: params.page ? Number(params.page) : 1,
      search: params.search || undefined,
      status: params.status || undefined,
      trainingTypeId: params.trainingTypeId ? Number(params.trainingTypeId) : undefined,
    }),
    prisma.trainingType.findMany({ where: { status: "ACTIVE" }, orderBy: { name: "asc" } }),
    prisma.officer.findMany({ where: { status: "ACTIVE", deletedAt: null }, orderBy: { lastName: "asc" } }),
  ]);

  return (
    <TrainingsClient
      trainings={JSON.parse(JSON.stringify(result.trainings))}
      total={result.total}
      page={result.page}
      totalPages={result.totalPages}
      trainingTypes={JSON.parse(JSON.stringify(trainingTypes))}
      officers={JSON.parse(JSON.stringify(officers))}
      filters={params}
    />
  );
}
