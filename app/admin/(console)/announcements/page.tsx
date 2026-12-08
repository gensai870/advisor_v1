import { createClient } from "@/lib/supabase-server";
import { isAdminEmail } from "@/lib/members";
import AnnouncementsAdmin from "@/components/AnnouncementsAdmin";

export const dynamic = "force-dynamic";

export default async function AdminAnnouncementsPage() {
  const { data } = await createClient().auth.getUser();
  if (!isAdminEmail(data.user?.email)) {
    return (
      <div className="mx-auto max-w-3xl p-6">
        <p className="rounded-2xl bg-white p-6 text-sm text-slate-800 shadow-sm">
          このページを表示する権限がありません。管理者のアカウントで、ログインし直してください。
        </p>
      </div>
    );
  }
  return <AnnouncementsAdmin />;
}
