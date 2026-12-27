import { auth } from "@clerk/nextjs/server";

import { addSession, dbConnect } from "@/db/model";

export const POST = async (req: Request) => {
  try {
    const { userId } = await auth();
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const body = await req.json();
    const id = typeof body?.id === "string" ? body.id.trim() : "";
    const title =
      typeof body?.title === "string" && body.title.trim()
        ? body.title.trim()
        : "New Chat";
    const model =
      typeof body?.model === "string" && body.model.trim()
        ? body.model.trim()
        : undefined;
    const createdAt = body?.createdAt ?? Date.now();

    if (!id) {
      return Response.json(
        { error: "Session id is required" },
        { status: 400 },
      );
    }

    const created = await addSession({
      id,
      clerkId: userId,
      title,
      model,
      createdAt,
    });

    const createdAtMs =
      created && "createdAt" in created && created.createdAt
        ? new Date(created.createdAt as Date | string | number).getTime()
        : Date.now();

    return Response.json(
      {
        id,
        title,
        model,
        createdAt: createdAtMs,
        messages: [],
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/addRemoteSession error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to create session";
    return Response.json({ error: message }, { status: 500 });
  }
};
