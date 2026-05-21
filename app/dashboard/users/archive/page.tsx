import { getDeletedUsers } from "../actions";
import { ArchiveClient } from "./archive-client";

export const dynamic = "force-dynamic";

export default async function UsersArchivePage() {
  const users = await getDeletedUsers();

  return <ArchiveClient users={JSON.parse(JSON.stringify(users))} />;
}
