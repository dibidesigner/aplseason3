"use client";

import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/forms/FormFields";
import type { UserListFilters } from "@/features/user-management/types/user.types";

interface UserFiltersProps {
  filters: UserListFilters;
  onChange: (changes: Partial<UserListFilters>) => void;
}

export function UserFilters({ filters, onChange }: UserFiltersProps) {
  const nextSortOrder = filters.sortOrder === "asc" ? "desc" : "asc";

  return (
    <section aria-label="Search and filter users" className="user-filters">
      <label className="user-filter user-filter--search">
        <span>Search users</span>
        <Input autoComplete="off" onChange={(event) => onChange({ search: event.target.value })} placeholder="Search name, username, or email" value={filters.search} />
      </label>
      <label className="user-filter">
        <span>Role</span>
        <Select onChange={(event) => onChange({ role: event.target.value as UserListFilters["role"] })} value={filters.role}>
          <option value="ALL">All roles</option>
          <option value="SUPER_ADMIN">Super Admin</option>
          <option value="ADMIN">Admin</option>
        </Select>
      </label>
      <label className="user-filter">
        <span>Status</span>
        <Select onChange={(event) => onChange({ status: event.target.value as UserListFilters["status"] })} value={filters.status}>
          <option value="ALL">All statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="INACTIVE">Inactive</option>
        </Select>
      </label>
      <label className="user-filter">
        <span>Sort by</span>
        <Select onChange={(event) => onChange({ sortBy: event.target.value as UserListFilters["sortBy"] })} value={filters.sortBy}>
          <option value="fullName">Full name</option>
          <option value="username">Username</option>
          <option value="email">Email</option>
          <option value="createdAt">Date created</option>
          <option value="lastLoginAt">Last login</option>
        </Select>
      </label>
      <Button aria-label={`Sort ${nextSortOrder === "asc" ? "ascending" : "descending"}`} onClick={() => onChange({ sortOrder: nextSortOrder })} size="small" variant="outline">
        {filters.sortOrder === "asc" ? "A–Z ↑" : "Z–A ↓"}
      </Button>
    </section>
  );
}
