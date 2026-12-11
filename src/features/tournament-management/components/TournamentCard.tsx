"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Archive, CalendarDays, MapPin, Pencil, Power, Send, Trash2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Display";
import { showToast } from "@/components/ui/ToastProvider";
import { getTournamentErrorMessage } from "@/features/tournament-management/services/tournamentErrors";
import {
  useArchiveTournamentMutation,
  useDeleteTournamentMutation,
  usePublishTournamentMutation,
  useUnpublishTournamentMutation,
  useUpdateTournamentStatusMutation,
} from "@/features/tournament-management/services/tournamentApi";
import type { Tournament } from "@/features/tournament-management/types/tournament.types";
import type { UserRole } from "@/features/user-management/types/user.types";
import { TournamentStatusBadge, TournamentVisibilityBadge } from "@/features/tournament-management/components/TournamentStatusBadge";

export function TournamentCard({ tournament, currentUserRole }: { tournament: Tournament; currentUserRole: UserRole }) {
  const [logoFailed, setLogoFailed] = useState(false);
  const [publish] = usePublishTournamentMutation();
  const [unpublish] = useUnpublishTournamentMutation();
  const [changeStatus] = useUpdateTournamentStatusMutation();
  const [archive] = useArchiveTournamentMutation();
  const [deleteTournament] = useDeleteTournamentMutation();
  const canManage = currentUserRole === "SUPER_ADMIN";
  const canActivate = tournament.tournamentStatus === "UPCOMING" && tournament.startDate <= new Date().toISOString().slice(0, 10);
  const location = [tournament.venue, tournament.city, tournament.state, tournament.country].filter(Boolean).join(", ");

  async function performAction(action: () => Promise<unknown>, successMessage: string) {
    try { await action(); showToast.success(successMessage); }
    catch (error) { showToast.error(getTournamentErrorMessage(error)); }
  }

  async function confirmDeletion() {
    if (!window.confirm(`Delete “${tournament.tournamentName}” (${tournament.tournamentCode})? The record will be soft-deleted. Tournaments with teams or matches cannot be deleted.`)) return;
    await performAction(() => deleteTournament(tournament.id).unwrap(), "Tournament deleted.");
  }

  return <Card className="tournament-card">
    <div className="tournament-card__heading">
      <div className="tournament-card__identity">
        <div className="tournament-card__logo">
          {tournament.tournamentLogo && !logoFailed ? <Image alt={`${tournament.tournamentName} logo`} fill onError={() => setLogoFailed(true)} sizes="64px" src={tournament.tournamentLogo} unoptimized /> : <span aria-hidden="true">{tournament.tournamentName.split(/\s+/).map((word) => word[0]).slice(0, 3).join("").toUpperCase()}</span>}
        </div>
        <div className="tournament-card__title"><span className="tournament-card__season">Season {tournament.seasonNumber} · {tournament.tournamentCode}</span><h2><Link href={`/admin/tournaments/${tournament.id}`}>{tournament.tournamentName}</Link></h2></div>
      </div>
      <div className="tournament-card__badges"><TournamentStatusBadge status={tournament.tournamentStatus} /><TournamentVisibilityBadge visibility={tournament.visibility} />{tournament.archivedAt && <span className="tournament-archived-label">Archived</span>}</div>
    </div>
    <p className="tournament-card__description">{tournament.description || "No tournament description added."}</p>
    <div className="tournament-card__facts">
      <span><CalendarDays size={15} />{formatDate(tournament.startDate)} – {formatDate(tournament.endDate)}</span>
      <span><MapPin size={15} />{location}</span>
      <span>{tournament.totalTeams} planned teams · {tournament.matchFormat === "CUSTOM" ? `${tournament.totalOvers} overs` : tournament.matchFormat}</span>
    </div>
    <div className="tournament-card__footer">
      <Link className="ui-button ui-button--outline ui-button--small" href={`/admin/tournaments/${tournament.id}`}>View details</Link>
      {canManage && <div className="tournament-card__actions">
        {!tournament.archivedAt && <Link aria-label={`Edit ${tournament.tournamentName}`} className="ui-button ui-button--outline ui-button--small tournament-action-link" href={`/admin/tournaments/${tournament.id}/edit`}><Pencil size={14} /> Edit</Link>}
        {tournament.tournamentStatus === "DRAFT" && <Button onClick={() => void performAction(() => publish(tournament.id).unwrap(), "Tournament published.")} size="small" variant="primary"><Send size={14} /> Publish</Button>}
        {tournament.tournamentStatus === "UPCOMING" && tournament.visibility === "PUBLIC" && <Button onClick={() => void performAction(() => unpublish(tournament.id).unwrap(), "Tournament returned to private draft.")} size="small" variant="outline"><Undo2 size={14} /> Unpublish</Button>}
        {canActivate && <Button onClick={() => void performAction(() => changeStatus({ tournamentId: tournament.id, tournamentStatus: "ACTIVE" }).unwrap(), "Tournament activated.")} size="small" variant="outline"><Power size={14} /> Activate</Button>}
        {tournament.tournamentStatus === "ACTIVE" && <Button onClick={() => void performAction(() => changeStatus({ tournamentId: tournament.id, tournamentStatus: "COMPLETED" }).unwrap(), "Tournament completed.")} size="small" variant="outline">Complete</Button>}
        {["DRAFT", "UPCOMING", "ACTIVE"].includes(tournament.tournamentStatus) && <Button onClick={() => void performAction(() => changeStatus({ tournamentId: tournament.id, tournamentStatus: "CANCELLED" }).unwrap(), "Tournament cancelled.")} size="small" variant="outline">Cancel</Button>}
        {tournament.tournamentStatus === "COMPLETED" && !tournament.archivedAt && <Button onClick={() => void performAction(() => archive(tournament.id).unwrap(), "Tournament archived.")} size="small" variant="outline"><Archive size={14} /> Archive</Button>}
        {!tournament.archivedAt && tournament.tournamentStatus !== "ACTIVE" && <Button aria-label={`Delete ${tournament.tournamentName}`} onClick={() => void confirmDeletion()} size="small" variant="danger"><Trash2 size={14} /></Button>}
      </div>}
    </div>
  </Card>;
}

function formatDate(date: string) { return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`)); }
