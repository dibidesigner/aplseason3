"use client";

import Link from "next/link";
import { useState } from "react";
import { Pencil, Trash2, KeyRound, Power } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Display";
import { showToast } from "@/components/ui/ToastProvider";
import { ResetPasswordDialog } from "@/features/user-management/components/ResetPasswordDialog";
import { changeUserStatus, deleteUser } from "@/features/user-management/services/userApi";
import type { User } from "@/features/user-management/types/user.types";

export function UserActions({ user, currentUserId, onChanged }: { user: User; currentUserId: string; onChanged: () => void }) {
  const [resetOpen, setResetOpen] = useState(false);
  const isSelf = user.id === currentUserId;

  async function toggleStatus() {
    const nextStatus = user.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    if (nextStatus === "INACTIVE" && !window.confirm(`Deactivate ${user.fullName}? They will be signed out.`)) return;
    try {
      await changeUserStatus(user.id, nextStatus);
      showToast.success(`${user.fullName} is now ${nextStatus.toLowerCase()}.`);
      onChanged();
    } catch (error) { showToast.error(error instanceof Error ? error.message : "Could not change user status."); }
  }

  async function removeUser() {
    if (!window.confirm(`Delete ${user.fullName} (${user.email})? This hides the account and revokes its sessions.`)) return;
    try {
      await deleteUser(user.id);
      showToast.success(`${user.fullName} was deleted.`);
      onChanged();
    } catch (error) { showToast.error(error instanceof Error ? error.message : "Could not delete user."); }
  }

  return <>
    <div className="user-row-actions">
      <Link className="ui-button ui-button--outline ui-button--small" href={`/admin/users/${user.id}`} aria-label={`View ${user.fullName}`}>View</Link>
      <Link className="ui-button ui-button--outline ui-button--small" href={`/admin/users/${user.id}/edit`} aria-label={`Edit ${user.fullName}`}><Pencil size={14} /> Edit</Link>
      <Button aria-label={`Reset ${user.fullName}'s password`} onClick={() => setResetOpen(true)} size="small" variant="outline"><KeyRound size={14} /> Reset</Button>
      {!isSelf && <Button aria-label={`${user.status === "ACTIVE" ? "Deactivate" : "Activate"} ${user.fullName}`} onClick={toggleStatus} size="small" variant="outline"><Power size={14} /> {user.status === "ACTIVE" ? "Deactivate" : "Activate"}</Button>}
      {!isSelf && <Button aria-label={`Delete ${user.fullName}`} onClick={removeUser} size="small" variant="danger"><Trash2 size={14} /></Button>}
    </div>
    <ResetPasswordDialog isOpen={resetOpen} onClose={() => setResetOpen(false)} onSuccess={onChanged} userId={user.id} userName={user.fullName} />
  </>;
}

export function DeleteUserConfirmation({ user, onCancel, onDelete }: { user: User; onCancel: () => void; onDelete: () => Promise<void> }) {
  return <Card className="user-confirmation"><h2>Delete {user.fullName}?</h2><p>This account will be hidden and all sessions will be revoked.</p><div className="ui-dialog__actions"><Button onClick={onCancel} variant="outline">Cancel</Button><Button onClick={() => void onDelete()} variant="danger">Delete user</Button></div></Card>;
}
