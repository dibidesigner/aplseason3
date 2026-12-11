"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Pencil } from "lucide-react";
import { Card, LoadingSpinner } from "@/components/ui/Display";
import { PageHeader } from "@/components/ui/Display";
import { UserActions } from "@/features/user-management/components/UserActions";
import { UserStatusBadge } from "@/features/user-management/components/UserStatusBadge";
import { fetchUserById } from "@/features/user-management/services/userApi";
import type { User } from "@/features/user-management/types/user.types";
import { useCurrentAdmin } from "@/features/user-management/hooks/useCurrentAdmin";

export function UserDetails({ userId }: { userId: string }) {
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { currentUser } = useCurrentAdmin();
  const load = useCallback(() => { fetchUserById(userId).then(setUser).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Could not load this user.")); }, [userId]);
  useEffect(() => { load(); }, [load]);
  if (error) return <Card role="alert"><p>{error}</p><Link href="/admin/users">Return to users</Link></Card>;
  if (!user) return <LoadingSpinner label="Loading user details" />;
  return <>
    <PageHeader action={<div className="user-detail-actions"><Link className="ui-button ui-button--outline" href="/admin/users"><ArrowLeft size={16} /> Users</Link><Link className="ui-button ui-button--primary" href={`/admin/users/${user.id}/edit`}><Pencil size={16} /> Edit user</Link></div>} description="Account details and management actions." eyebrow="USER MANAGEMENT" title={user.fullName} />
    <Card className="user-detail-card"><dl className="user-detail-grid">
      <Detail label="Full name" value={user.fullName} /><Detail label="Username" value={`@${user.username}`} /><Detail label="Email" value={user.email} /><Detail label="Mobile number" value={user.mobileNumber} /><Detail label="Role" value={user.role === "SUPER_ADMIN" ? "Super Admin" : "Admin"} /><div><dt>Status</dt><dd><UserStatusBadge status={user.status} /></dd></div><Detail label="Last login" value={user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : "Never"} /><Detail label="Created" value={new Date(user.createdAt).toLocaleString()} /><Detail label="Last updated" value={new Date(user.updatedAt).toLocaleString()} />
    </dl></Card>
    {currentUser && <Card className="user-detail-card"><h2>Account actions</h2><UserActions currentUserId={currentUser.id} onChanged={load} user={user} /></Card>}
  </>;
}

function Detail({ label, value }: { label: string; value: string }) { return <div><dt>{label}</dt><dd>{value}</dd></div>; }
