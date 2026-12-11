export const USER_ROLES = ["SUPER_ADMIN", "ADMIN"] as const;
export const USER_STATUSES = ["ACTIVE", "INACTIVE"] as const;

export type UserRole = typeof USER_ROLES[number];
export type UserStatus = typeof USER_STATUSES[number];

export interface User {
  id: string;
  fullName: string;
  username: string;
  email: string;
  mobileNumber: string;
  role: UserRole;
  profileImage?: string | null;
  status: UserStatus;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UserListFilters {
  search: string;
  role: UserRole | "ALL";
  status: UserStatus | "ALL";
  page: number;
  pageSize: number;
  sortBy: "fullName" | "username" | "email" | "createdAt" | "lastLoginAt";
  sortOrder: "asc" | "desc";
}

export interface UserListResult {
  users: User[];
  pagination: {
    page: number;
    pageSize: number;
    totalUsers: number;
    totalPages: number;
  };
  statistics: {
    totalUsers: number;
    activeUsers: number;
    inactiveUsers: number;
    superAdmins: number;
  };
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
  message?: string;
}

export interface ApiFailure {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Record<string, string[]>;
  };
}
