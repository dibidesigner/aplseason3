"use client";

import Link from "next/link";
import { useMemo } from "react";
import { ArrowLeft, ArrowRight, Plus, RefreshCw, Users } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, DataTable, EmptyState, ErrorMessage, LoadingSkeleton, PageHeader } from "@/components/ui/Display";
import { UserActions } from "@/features/user-management/components/UserActions";
import { UserFilters } from "@/features/user-management/components/UserFilters";
import { UserStatusBadge } from "@/features/user-management/components/UserStatusBadge";
import { useUsers } from "@/features/user-management/hooks/useUsers";
import { useCurrentAdmin } from "@/features/user-management/hooks/useCurrentAdmin";
import type { User } from "@/features/user-management/types/user.types";

export function UserList() {
  const { filters, result, isLoading, errorMessage, updateFilters, refreshUsers } = useUsers();
  const { currentUser } = useCurrentAdmin();
  const columns = useMemo(() => [
    { header: "User", cell: (user: User) => <span className="user-table-identity"><strong>{user.fullName}</strong><small>@{user.username}</small></span> },
    { header: "Contact", cell: (user: User) => <span className="user-table-identity"><span>{user.email}</span><small>{user.mobileNumber}</small></span> },
    { header: "Role", cell: (user: User) => user.role === "SUPER_ADMIN" ? "Super Admin" : "Admin" },
    { header: "Status", cell: (user: User) => <UserStatusBadge status={user.status} /> },
    { header: "Last login", cell: (user: User) => user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString() : "Never" },
    { header: "Actions", cell: (user: User) => <UserActions currentUserId={currentUser?.id ?? ""} onChanged={refreshUsers} user={user} /> },
  ], [currentUser?.id, refreshUsers]);

  return <>
    <PageHeader action={<Link className="ui-button ui-button--primary" href="/admin/users/new"><Plus size={17} /> Add user</Link>} description="Create and manage admin accounts, roles, and access." eyebrow="ACCESS CONTROL" title="User management" />
    <section aria-label="User statistics" className="user-stat-grid">
      <Stat title="Total accounts" value={result?.statistics.totalUsers} loading={isLoading} /><Stat title="Active" value={result?.statistics.activeUsers} loading={isLoading} /><Stat title="Inactive" value={result?.statistics.inactiveUsers} loading={isLoading} /><Stat title="Super admins" value={result?.statistics.superAdmins} loading={isLoading} />
    </section>
    <Card className="user-list-card"><UserFilters filters={filters} onChange={updateFilters} />
      {errorMessage && <div className="user-list-error"><ErrorMessage>{errorMessage}</ErrorMessage><Button onClick={refreshUsers} size="small" variant="outline"><RefreshCw size={14} /> Retry</Button></div>}
      {isLoading && !result ? <div aria-busy="true" className="user-list-loading"><LoadingSkeleton variant="block" /><LoadingSkeleton variant="block" /></div> : result?.users.length ? <>
        <DataTable columns={columns} getRowKey={(user) => user.id} label="Admin user accounts" rows={result.users} />
        <div className="user-pagination"><span>Showing {result.pagination.totalUsers ? (result.pagination.page - 1) * result.pagination.pageSize + 1 : 0}–{Math.min(result.pagination.page * result.pagination.pageSize, result.pagination.totalUsers)} of {result.pagination.totalUsers}</span><div><Button disabled={filters.page <= 1 || isLoading} onClick={() => updateFilters({ page: filters.page - 1 })} size="small" variant="outline"><ArrowLeft size={15} /> Previous</Button><span>Page {result.pagination.page} of {result.pagination.totalPages}</span><Button disabled={filters.page >= result.pagination.totalPages || isLoading} onClick={() => updateFilters({ page: filters.page + 1 })} size="small" variant="outline">Next <ArrowRight size={15} /></Button></div></div>
      </> : errorMessage ? null : <EmptyState action={<Link className="ui-button ui-button--primary" href="/admin/users/new">Create the first user</Link>} description="Try changing the filters or add an admin account." icon={<Users size={24} />} title="No users found" />}
    </Card>
  </>;
}

function Stat({ title, value, loading }: { title: string; value?: number; loading: boolean }) { return <Card className="user-stat"><span>{title}</span><strong>{loading && value === undefined ? "—" : value ?? 0}</strong></Card>; }
