import { getDeletedOfficers } from "@/services/officer.service";
import { ArchiveClient } from "./archive-client";

export const dynamic = "force-dynamic";

export default async function OfficersArchivePage() {
  const officers = await getDeletedOfficers();

  return <ArchiveClient officers={JSON.parse(JSON.stringify(officers))} />;
}
