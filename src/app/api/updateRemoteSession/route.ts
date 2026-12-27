import { auth } from "@clerk/nextjs/server";

import { dbConnect, renameSession } from "@/db/model";

export const PATCH = async (req: Request) => {
  try {
    const { userId } = await auth();
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const body = await req.json();
    const id = typeof body?.id === "string" ? body.id.trim() : "";
    const title = typeof body?.title === "string" ? body.title : undefined;
    const model = typeof body?.model === "string" ? body.model : undefined;

    if (!id) {
      return Response.json(
        { error: "Session id is required" },
        { status: 400 },
      );
    }

    if (title === undefined && model === undefined) {
      return Response.json(
        { error: "Nothing to update" },
        { status: 400 },
      );
    }

    const updated = await renameSession(id, userId, { title, model });
    if (!updated) {
      return Response.json({ error: "Session not found" }, { status: 404 });
    }

    return Response.json({ ok: true, id, title: updated.title, model: updated.model });
  } catch (error) {
    console.error("PATCH /api/updateRemoteSession error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to update session";
    return Response.json({ error: message }, { status: 500 });
  }
};
