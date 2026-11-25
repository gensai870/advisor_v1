import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";
import { isAdminEmail } from "@/lib/members";

export const dynamic = "force-dynamic";

// ログイン中のユーザーが管理者か（ADMIN_EMAILS）を返す。メール等は返さない。
export async function GET() {
  const { data } = await createClient().auth.getUser();
  return NextResponse.json({ admin: isAdminEmail(data.user?.email) });
}
