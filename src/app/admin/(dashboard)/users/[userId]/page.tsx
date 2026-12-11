import { Suspense } from "react";
import { LoadingSpinner } from "@/components/ui/Display";
import { UserDetails } from "@/features/user-management/components/UserDetails";

export default function UserDetailsPage({ params }: { params: Promise<{ userId: string }> }) {
  return <Suspense fallback={<LoadingSpinner label="Loading user details" />}><ResolvedUserDetails params={params} /></Suspense>;
}

async function ResolvedUserDetails({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  return <UserDetails userId={userId} />;
}
