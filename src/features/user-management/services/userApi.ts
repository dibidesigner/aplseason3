import type {
  ApiFailure,
  ApiSuccess,
  User,
  UserListFilters,
  UserListResult,
  UserRole,
  UserStatus,
} from "@/features/user-management/types/user.types";
import type { CreateUserInput, UpdateUserInput } from "@/features/user-management/validations/user.validation";

export class UserApiError extends Error {
  constructor(message: string, readonly code: string, readonly fieldErrors?: Record<string, string[]>) {
    super(message);
    this.name = "UserApiError";
  }
}

async function requestApi<Data>(url: string, options: RequestInit = {}): Promise<ApiSuccess<Data>> {
  const response = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
    cache: "no-store",
  });

  const result = await response.json() as ApiSuccess<Data> | ApiFailure;
  if (!response.ok || !result.success) {
    const failure = result as ApiFailure;
    throw new UserApiError(
      failure.error?.message ?? "The request could not be completed.",
      failure.error?.code ?? "REQUEST_FAILED",
      failure.error?.details,
    );
  }

  return result as ApiSuccess<Data>;
}

export async function fetchUsers(filters: UserListFilters, signal?: AbortSignal): Promise<UserListResult> {
  const query = new URLSearchParams({
    search: filters.search,
    role: filters.role,
    status: filters.status,
    page: String(filters.page),
    pageSize: String(filters.pageSize),
    sortBy: filters.sortBy,
    sortOrder: filters.sortOrder,
  });
  const response = await requestApi<UserListResult>(`/api/users?${query.toString()}`, { signal });
  return response.data;
}

export async function fetchUserById(userId: string, signal?: AbortSignal): Promise<User> {
  const response = await requestApi<User>(`/api/users/${encodeURIComponent(userId)}`, { signal });
  return response.data;
}

export async function createUser(input: CreateUserInput): Promise<User> {
  const response = await requestApi<User>("/api/users", { method: "POST", body: JSON.stringify(input) });
  return response.data;
}

export async function updateUser(userId: string, input: UpdateUserInput): Promise<User> {
  const response = await requestApi<User>(`/api/users/${encodeURIComponent(userId)}`, { method: "PUT", body: JSON.stringify(input) });
  return response.data;
}

export async function deleteUser(userId: string): Promise<void> {
  await requestApi<{ userId: string }>(`/api/users/${encodeURIComponent(userId)}`, { method: "DELETE" });
}

export async function changeUserStatus(userId: string, status: UserStatus): Promise<User> {
  const response = await requestApi<User>(`/api/users/${encodeURIComponent(userId)}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
  return response.data;
}

export async function resetUserPassword(userId: string, newPassword: string, confirmPassword: string): Promise<void> {
  await requestApi<{ userId: string }>(`/api/users/${encodeURIComponent(userId)}/reset-password`, {
    method: "POST",
    body: JSON.stringify({ newPassword, confirmPassword }),
  });
}

export function getUserRoleLabel(role: UserRole): string {
  return role === "SUPER_ADMIN" ? "Super Admin" : "Admin";
}
