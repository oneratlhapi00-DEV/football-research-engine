import { NextResponse } from "next/server";

import { getChatGPTUser } from "@/app/chatgpt-auth";

export async function authorizeOwner() {
  const user = await getChatGPTUser();
  const ownerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
  return Boolean(
    user && ownerEmail && user.email.trim().toLowerCase() === ownerEmail,
  );
}

export function configurationError(
  error: string,
  code: "SUPABASE_NOT_CONFIGURED" | "OPENAI_NOT_CONFIGURED",
) {
  return NextResponse.json({ error, code }, { status: 503 });
}

