import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";

// 管理者ページのログアウト。303 で、管理者用のログイン画面を GET で開かせる。
export async function POST(request: Request) {
  await createClient().auth.signOut();
  return NextResponse.redirect(new URL("/admin/login", request.url), 303);
}
