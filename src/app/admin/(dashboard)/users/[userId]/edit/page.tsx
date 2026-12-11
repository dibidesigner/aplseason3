import { Suspense } from "react";
import { PageHeader } from "@/components/ui/Display";
import { LoadingSpinner } from "@/components/ui/Display";
import { UserForm } from "@/features/user-management/components/UserForm";

export default function EditUserPage({ params }: { params: Promise<{ userId: string }> }) {
  return <><PageHeader description="Update account details, role, or status." eyebrow="USER MANAGEMENT" title="Edit admin user" /><Suspense fallback={<LoadingSpinner label="Loading user details" />}><ResolvedEditForm params={params} /></Suspense></>;
}

async function ResolvedEditForm({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  return <UserForm userId={userId} />;
}
