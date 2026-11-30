
"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { RoleDirectory } from "./types";

type ActionResult = {
  success: boolean;
  message: string;
  directory?: RoleDirectory;
};

function validUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

async function getAuthenticatedClient() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  return supabase;
}

export async function searchUsersAction(
  search: string
): Promise<ActionResult> {
  try {
    const supabase = await getAuthenticatedClient();
    const normalized = search.trim().slice(0, 100);

    const { data, error } = await supabase.rpc(
      "admin_list_user_roles",
      { p_search: normalized || null }
    );

    if (error) throw error;

    return {
      success: true,
      message: "Users loaded.",
      directory: data as RoleDirectory,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Unable to load users.",
    };
  }
}

export async function assignRoleAction(
  userId: string,
  roleName: string
): Promise<ActionResult> {
  try {
    if (!validUuid(userId)) {
      throw new Error("Invalid user identifier.");
    }

    if (!/^[a-z_]{2,64}$/.test(roleName)) {
      throw new Error("Invalid role.");
    }

    const supabase = await getAuthenticatedClient();

    const { error } = await supabase.rpc("admin_assign_role", {
      p_user_id: userId,
      p_role_name: roleName,
    });

    if (error) throw error;

    revalidatePath("/protected/users");

    return {
      success: true,
      message: `Role "${roleName}" assigned successfully.`,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Role assignment failed.",
    };
  }
}

export async function revokeRoleAction(
  userId: string,
  roleName: string
): Promise<ActionResult> {
  try {
    if (!validUuid(userId)) {
      throw new Error("Invalid user identifier.");
    }

    if (!/^[a-z_]{2,64}$/.test(roleName)) {
      throw new Error("Invalid role.");
    }

    const supabase = await getAuthenticatedClient();

    const { error } = await supabase.rpc("admin_revoke_role", {
      p_user_id: userId,
      p_role_name: roleName,
    });

    if (error) throw error;

    revalidatePath("/protected/users");

    return {
      success: true,
      message: `Role "${roleName}" revoked successfully.`,
    };
  } catch (error) {
    return {
      success: false,
      message:
        error instanceof Error ? error.message : "Role revocation failed.",
    };
  }
}
