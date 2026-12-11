"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Pencil, Power, Shield, Trash2, Users } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Display";
import { showToast } from "@/components/ui/ToastProvider";
import { useDeleteTeamMutation, useUpdateTeamStatusMutation } from "@/features/team-management/services/teamApi";
import type { TeamListResult } from "@/features/team-management/types/team.types";
import type { UserRole } from "@/features/user-management/types/user.types";
import { apiErrorMessage, TeamStatusBadge } from "@/features/team-management/components/teamUi";

type TeamListItem = TeamListResult["teams"][number];
export function AdminTeamCard({ team, currentUserRole }: { team: TeamListItem; currentUserRole: UserRole }) {
  const [logoFailed, setLogoFailed] = useState(false);
  const [deleteTeam] = useDeleteTeamMutation(); const [changeStatus] = useUpdateTeamStatusMutation();
  const canManage = currentUserRole === "SUPER_ADMIN";
  async function statusAction() { try { await changeStatus({ teamId: team.id, teamStatus: team.teamStatus === "ACTIVE" ? "INACTIVE" : "ACTIVE" }).unwrap(); showToast.success("Team status updated."); } catch (error) { showToast.error(apiErrorMessage(error)); } }
  async function deleteAction() { if (!window.confirm(`Delete ${team.teamName} from ${team.tournamentName}? ${team.playerCount} active player memberships or historical matches will prevent deletion. Match dependency counts are unavailable until Match Management exists.`)) return; try { await deleteTeam(team.id).unwrap(); showToast.success("Team deleted."); } catch (error) { showToast.error(apiErrorMessage(error)); } }
  return <Card className="admin-team-card">
    <div className="team-card__head"><div className="team-card__logo" style={{ backgroundColor: team.jerseyPrimaryColor }}>
      {team.teamLogo && !logoFailed ? <Image alt={`${team.teamName} logo`} fill onError={() => setLogoFailed(true)} sizes="64px" src={team.teamLogo} unoptimized /> : <span>{team.shortName.slice(0, 3).toUpperCase()}</span>}
    </div><TeamStatusBadge status={team.teamStatus} /></div>
    <p className="team-card__tournament">{team.tournamentName} · {team.teamCode}</p><h2>{team.teamName}<small>{team.shortName}</small></h2>
    <div className="team-card__facts"><span><Shield size={15} /> {team.captainName ?? "Captain not assigned"}</span><span><Users size={15} /> {team.playerCount} players</span></div>
    <div className="team-card__actions"><Link className="ui-button ui-button--outline ui-button--small" href={`/admin/teams/${team.id}`}>View Details</Link><Link className="ui-button ui-button--outline ui-button--small" href={`/admin/teams/${team.id}/squad`}>Manage Squad</Link>
      {canManage && <><Link aria-label={`Edit ${team.teamName}`} className="ui-button ui-button--outline ui-button--small" href={`/admin/teams/${team.id}/edit`}><Pencil size={14} /> Edit</Link><Button aria-label={`${team.teamStatus === "ACTIVE" ? "Deactivate" : "Activate"} ${team.teamName}`} onClick={() => void statusAction()} size="small" variant="outline"><Power size={14} /></Button><Button aria-label={`Delete ${team.teamName}`} onClick={() => void deleteAction()} size="small" variant="danger"><Trash2 size={14} /></Button></>}
    </div>
  </Card>;
}
