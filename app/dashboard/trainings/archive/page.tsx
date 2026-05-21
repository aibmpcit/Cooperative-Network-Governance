import { getDeletedTrainings } from "@/services/training.service";
import { ArchiveClient } from "./archive-client";

export const dynamic = "force-dynamic";

export default async function TrainingsArchivePage() {
  const trainings = await getDeletedTrainings();

  return <ArchiveClient trainings={JSON.parse(JSON.stringify(trainings))} />;
}
