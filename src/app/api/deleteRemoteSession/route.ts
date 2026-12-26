import { auth } from "@clerk/nextjs/server";

import { dbConnect, deleteSession } from "@/db/model";

async function handleDelete(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const id = new URL(req.url).searchParams.get("id")?.trim();
    if (!id) {
      return Response.json(
        { error: "Session id is required" },
        { status: 400 },
      );
    }

    const deleted = await deleteSession(id, userId);
    if (!deleted) {
      return Response.json({ error: "Session not found" }, { status: 404 });
    }

    return Response.json({ ok: true, id });
  } catch (error) {
    console.error("DELETE /api/deleteRemoteSession error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to delete session";
    return Response.json({ error: message }, { status: 500 });
  }
}

export const DELETE = handleDelete;
