import { auth } from "@/lib/auth";
import { getNotifications } from "@/services/notification.service";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const userId = Number(session.user.id);
    const roleName = (session.user as any).role;
    
    if (isNaN(userId)) {
      return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
    }

    const notifications = await getNotifications(userId, roleName);
    return NextResponse.json(notifications);
  } catch (error: any) {
    console.error("Error in GET /api/notifications:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
