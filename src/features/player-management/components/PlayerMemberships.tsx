"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, EmptyState, ErrorMessage, LoadingSkeleton } from "@/components/ui/Display";
import { Input, Select } from "@/components/ui/forms/FormFields";
import { showToast } from "@/components/ui/ToastProvider";
import { useGetTournamentsQuery } from "@/features/tournament-management/services/tournamentApi";
import { useGetTeamsQuery } from "@/features/team-management/services/teamApi";
import { useAssignPlayerToTeamMutation, useGetPlayerMembershipsQuery, useRemovePlayerMembershipMutation, useUpdatePlayerMembershipMutation } from "@/features/player-management/services/playerApi";
import type { PlayerMembershipView } from "@/features/player-management/types/player.types";
import type { PlayingRole } from "@/features/team-management/types/team.types";
import { useCurrentAdmin } from "@/features/user-management/hooks/useCurrentAdmin";
import { apiErrorMessage } from "@/features/team-management/components/teamUi";

export function PlayerMemberships({ playerId }: { playerId: string }) {
  const [tournamentId, setTournamentId] = useState(""); const [teamId, setTeamId] = useState(""); const [jerseyNumber, setJerseyNumber] = useState(""); const [playingRole, setPlayingRole] = useState<PlayingRole>("BATTER"); const [availability, setAvailability] = useState<PlayerMembershipView["availability"]>("AVAILABLE"); const [error, setError] = useState("");
  const tournaments = useGetTournamentsQuery({ search: "", status: "ALL", season: "ALL", visibility: "ALL", page: 1, pageSize: 100, sortBy: "startDate", sortOrder: "desc" });
  const teams = useGetTeamsQuery({ search: "", tournamentId, status: "ACTIVE", page: 1, pageSize: 100, sortBy: "teamName", sortOrder: "asc" }, { skip: !tournamentId });
  const memberships = useGetPlayerMembershipsQuery(playerId); const [assign, assignState] = useAssignPlayerToTeamMutation(); const { currentUser } = useCurrentAdmin(); const isSuperAdmin = currentUser?.role === "SUPER_ADMIN";
  const [release] = useRemovePlayerMembershipMutation();
  async function addPlayer() {
    setError(""); if (!teamId || !tournamentId || jerseyNumber === "") { setError("Select a tournament and team and enter a jersey number."); return; }
    const previous = memberships.data?.find((item) => item.tournamentId === tournamentId && item.membershipStatus === "ACTIVE" && item.teamId !== teamId);
    if (previous && !window.confirm(`Transfer this player from ${previous.teamName} to the selected team? Their previous team membership and captaincy will be safely released.`)) return;
    try { await assign({ playerId, membership: { tournamentId, teamId, jerseyNumber: Number(jerseyNumber), playingRole, availability, ...(previous ? { transferFromTeamId: previous.teamId } : {}) } }).unwrap(); showToast.success(previous ? "Player transferred; previous membership history was preserved." : "Player assigned to team."); setJerseyNumber(""); }
    catch (assignError) { const message = apiErrorMessage(assignError); setError(message); showToast.error(message); }
  }
  async function removeMembership(membership: PlayerMembershipView) {
    if (!window.confirm(`Release ${membership.teamName} membership for ${membership.tournamentName}? The history record will be preserved.`)) return;
    try { await release({ playerId, membershipId: membership.id }).unwrap(); showToast.success("Player released from the active squad."); } catch (removeError) { showToast.error(apiErrorMessage(removeError)); }
  }
  const activeTournaments = tournaments.data?.tournaments.filter((item) => !item.archivedAt && ["DRAFT", "UPCOMING", "ACTIVE"].includes(item.tournamentStatus)) ?? [];
  return <>
    {isSuperAdmin && <Card className="player-assignment-card"><h3>Assign to a team</h3><p>Players have one active team per tournament. Reassigning a player requires a confirmed transfer and preserves the former membership.</p>{error && <ErrorMessage>{error}</ErrorMessage>}
      <div className="player-assignment-fields"><label>Tournament<Select onChange={(event) => { setTournamentId(event.target.value); setTeamId(""); }} value={tournamentId}><option value="">Select tournament</option>{activeTournaments.map((item) => <option key={item.id} value={item.id}>{item.tournamentName}</option>)}</Select></label>
        <label>Team<Select disabled={!tournamentId} onChange={(event) => setTeamId(event.target.value)} value={teamId}><option value="">Select team</option>{teams.data?.teams.map((item) => <option key={item.id} value={item.id}>{item.teamName}</option>)}</Select></label>
        <label>Jersey number<Input max={999} min={0} onChange={(event) => setJerseyNumber(event.target.value)} type="number" value={jerseyNumber} /></label>
        <label>Playing role<Select onChange={(event) => setPlayingRole(event.target.value as PlayingRole)} value={playingRole}><option value="BATTER">Batter</option><option value="BOWLER">Bowler</option><option value="ALL_ROUNDER">All-rounder</option><option value="WICKET_KEEPER">Wicket keeper</option></Select></label>
        <label>Availability<Select onChange={(event) => setAvailability(event.target.value as PlayerMembershipView["availability"])} value={availability}><option value="AVAILABLE">Available</option><option value="UNAVAILABLE">Unavailable</option><option value="INJURED">Injured</option><option value="RETIRED">Retired</option></Select></label>
        <Button disabled={assignState.isLoading || !tournamentId || !teamId || jerseyNumber === ""} onClick={() => void addPlayer()}>{assignState.isLoading ? "Saving…" : "Assign player"}</Button>
      </div>
    </Card>}
    {memberships.error && <ErrorMessage>{apiErrorMessage(memberships.error)}</ErrorMessage>}
    {memberships.isLoading ? <LoadingSkeleton variant="block" /> : memberships.data?.length ? <div className="player-membership-list">{memberships.data.map((membership) => <MembershipRow isSuperAdmin={isSuperAdmin} key={membership.id} membership={membership} onRelease={() => void removeMembership(membership)} playerId={playerId} />)}</div> : <Card><EmptyState title="No team memberships yet" description="Assign this player to a team when they are registered for a tournament." /></Card>}
  </>;
}

function MembershipRow({ membership, playerId, isSuperAdmin, onRelease }: { membership: PlayerMembershipView; playerId: string; isSuperAdmin: boolean; onRelease: () => void }) {
  const [jerseyNumber, setJerseyNumber] = useState(String(membership.jerseyNumber)); const [playingRole, setPlayingRole] = useState(membership.playingRole); const [availability, setAvailability] = useState(membership.availability);
  const [update, updateState] = useUpdatePlayerMembershipMutation(); const active = membership.membershipStatus === "ACTIVE";
  async function save() { try { await update({ playerId, membershipId: membership.id, changes: { jerseyNumber: Number(jerseyNumber), playingRole, availability } }).unwrap(); showToast.success("Membership details saved."); } catch (error) { showToast.error(apiErrorMessage(error)); } }
  return <Card className="player-membership-row"><div className="player-membership-row__team"><div className="player-membership-row__logo">{membership.teamLogo ? <Image alt="" fill sizes="44px" src={membership.teamLogo} unoptimized /> : <span>{membership.teamName.slice(0, 1)}</span>}</div><div><strong>{membership.teamName}</strong><small>{membership.tournamentName}</small><span className={`membership-state membership-state--${membership.membershipStatus.toLowerCase()}`}>{membership.membershipStatus} · {membership.availability}</span></div></div>
    <div className="player-membership-row__fields"><label>Jersey<Input disabled={!isSuperAdmin || !active} max={999} min={0} onChange={(event) => setJerseyNumber(event.target.value)} type="number" value={jerseyNumber} /></label><label>Role<Select disabled={!isSuperAdmin || !active} onChange={(event) => setPlayingRole(event.target.value as PlayingRole)} value={playingRole}><option value="BATTER">Batter</option><option value="BOWLER">Bowler</option><option value="ALL_ROUNDER">All-rounder</option><option value="WICKET_KEEPER">Wicket keeper</option></Select></label><label>Availability<Select disabled={!isSuperAdmin || !active} onChange={(event) => setAvailability(event.target.value as PlayerMembershipView["availability"])} value={availability}><option value="AVAILABLE">Available</option><option value="UNAVAILABLE">Unavailable</option><option value="INJURED">Injured</option><option value="RETIRED">Retired</option></Select></label></div>
    <div className="player-membership-row__actions"><span>Joined {new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(membership.joinedAt))}</span>{isSuperAdmin && active && <><Button disabled={updateState.isLoading} onClick={() => void save()} size="small" variant="outline">Save</Button><Button onClick={onRelease} size="small" variant="danger">Release</Button></>}</div>
    {membership.membershipStatus === "RELEASED" && <Link href={`/admin/teams/${membership.teamId}`}>View team</Link>}
  </Card>;
}
