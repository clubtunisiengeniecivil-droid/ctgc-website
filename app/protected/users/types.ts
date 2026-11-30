
export type AssignedRole = {
  role_id: number | string;
  role_name: string;
  assigned_at: string | null;
};

export type DirectoryUser = {
  user_id: string;
  full_name: string | null;
  roles: AssignedRole[];
};

export type AvailableRole = {
  role_id: number | string;
  role_name: string;
};

export type RoleDirectory = {
  total_users: number;
  users: DirectoryUser[];
  available_roles: AvailableRole[];
};

export type RoleHistoryEntry = {
  id: string;
  target_user_id: string;
  target_name: string | null;
  role_name: string;
  action: string;
  changed_by: string | null;
  changed_by_name: string | null;
  changed_at: string;
};
