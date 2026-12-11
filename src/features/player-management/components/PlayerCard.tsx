"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Pencil, Power, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, StatusBadge } from "@/components/ui/Display";
import { showToast } from "@/components/ui/ToastProvider";
import { useDeletePlayerMutation, useUpdatePlayerStatusMutation } from "@/features/player-management/services/playerApi";
import type { PlayerListResult } from "@/features/player-management/types/player.types";
import type { UserRole } from "@/features/user-management/types/user.types";
import { apiErrorMessage } from "@/features/team-management/components/teamUi";
type PlayerItem = PlayerListResult["players"][number];

export function PlayerCard({ player, currentUserRole }: { player: PlayerItem; currentUserRole: UserRole }) {
  const [imageFailed, setImageFailed] = useState(false); const [deletePlayer] = useDeletePlayerMutation(); const [changeStatus] = useUpdatePlayerStatusMutation();
  const canManage = currentUserRole === "SUPER_ADMIN";
  async function toggleStatus() { try { await changeStatus({ playerId: player.id, playerStatus: player.playerStatus === "ACTIVE" ? "INACTIVE" : "ACTIVE" }).unwrap(); showToast.success("Player status updated."); } catch (error) { showToast.error(apiErrorMessage(error)); } }
  async function remove() { if (!window.confirm(`Delete ${player.fullName}? Any team membership history or match history will prevent deletion.`)) return; try { await deletePlayer(player.id).unwrap(); showToast.success("Player profile deleted."); } catch (error) { showToast.error(apiErrorMessage(error)); } }
  return <Card className="player-card">
    <div className="player-card__top"><div className="player-avatar">{player.profileImage && !imageFailed ? <Image alt={`${player.fullName} profile`} fill sizes="72px" onError={() => setImageFailed(true)} src={player.profileImage} unoptimized /> : <span>{player.displayName.slice(0, 1).toUpperCase()}</span>}</div><StatusBadge label={player.playerStatus === "ACTIVE" ? "Active" : "Inactive"} status={player.playerStatus === "ACTIVE" ? "active" : "neutral"} /></div>
    <div className="player-card__identity"><p>{player.playerCode}</p><h2><Link href={`/admin/players/${player.id}`}>{player.displayName}</Link></h2><span>{player.fullName}</span></div>
    <div className="player-card__facts"><span className="player-role-badge">{formatRole(player.playerRole)}</span><span>{formatStyle(player.battingStyle)} batter</span><span>{formatStyle(player.bowlingStyle)} bowler</span></div>
    <div className="player-card__memberships"><Users size={15} /><span>{player.activeMembershipCount ? player.memberships.map((membership) => `${membership.teamName} · ${membership.tournamentName}`).join(", ") : "No active team membership"}</span></div>
    <div className="player-card__actions"><Link className="ui-button ui-button--outline ui-button--small" href={`/admin/players/${player.id}`}>View profile</Link><Link className="ui-button ui-button--outline ui-button--small" href={`/admin/players/${player.id}/teams`}>Manage teams</Link>{canManage && <><Link aria-label={`Edit ${player.fullName}`} className="ui-button ui-button--outline ui-button--small" href={`/admin/players/${player.id}/edit`}><Pencil size={14} /> Edit</Link><Button onClick={() => void toggleStatus()} size="small" variant="outline"><Power size={14} />{player.playerStatus === "ACTIVE" ? "Deactivate" : "Activate"}</Button><Button aria-label={`Delete ${player.fullName}`} onClick={() => void remove()} size="small" variant="danger"><Trash2 size={14} /></Button></>}</div>
  </Card>;
}
export function formatRole(role: string) { return role.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase()); }
export function formatStyle(style: string) { return style === "NONE" ? "No" : style.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase()); }
