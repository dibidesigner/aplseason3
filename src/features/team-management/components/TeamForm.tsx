"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Card, ErrorMessage, LoadingSkeleton } from "@/components/ui/Display";
import { Input, Textarea } from "@/components/ui/forms/FormFields";
import { useGetTournamentsQuery } from "@/features/tournament-management/services/tournamentApi";
import { useCreateTeamMutation, useGetTeamByIdQuery, useUpdateTeamMutation } from "@/features/team-management/services/teamApi";
import { TeamLogoUpload } from "@/features/team-management/components/TeamLogoUpload";
import { apiErrorMessage } from "@/features/team-management/components/teamUi";
import type { CreateTeamInput } from "@/features/team-management/validations/team.validation";

const initial: CreateTeamInput = { tournamentId: "", teamName: "", shortName: "", teamCode: "", teamLogo: null, teamDescription: "", teamCaptainId: null, teamViceCaptainId: null, homeVenue: "", jerseyPrimaryColor: "#10243A", jerseySecondaryColor: "#1976D2", teamStatus: "ACTIVE" };

export function TeamForm({ teamId }: { teamId?: string }) {
  const tournaments = useGetTournamentsQuery({ search: "", status: "ALL", season: "ALL", visibility: "ALL", page: 1, pageSize: 100, sortBy: "startDate", sortOrder: "desc" });
  const existing = useGetTeamByIdQuery(teamId ?? "", { skip: !teamId });
  const eligible = tournaments.data?.tournaments.filter((t) => t.id === existing.data?.tournamentId || (!t.archivedAt && ["DRAFT", "UPCOMING", "ACTIVE"].includes(t.tournamentStatus))) ?? [];
  if (existing.isLoading || tournaments.isLoading) return <Card><LoadingSkeleton variant="block" /></Card>;
  if (existing.error) return <ErrorMessage>{apiErrorMessage(existing.error)}</ErrorMessage>;
  return <TeamFormFields key={teamId ?? "new-team"} teamId={teamId} eligible={eligible} initialValue={existing.data ?? initial} />;
}

function TeamFormFields({ teamId, eligible, initialValue }: { teamId?: string; eligible: Array<{ id: string; tournamentName: string; seasonNumber: number }>; initialValue: CreateTeamInput }) {
  const router = useRouter(); const [form, setForm] = useState<CreateTeamInput>(initialValue); const [error, setError] = useState("");
  const [createTeam, creating] = useCreateTeamMutation(); const [updateTeam, updating] = useUpdateTeamMutation();
  function update<K extends keyof CreateTeamInput>(key: K, value: CreateTeamInput[K]) { setForm((current) => ({ ...current, [key]: value })); }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError("");
    try {
      if (teamId) await updateTeam({ teamId, changes: form }).unwrap(); else { const result = await createTeam(form).unwrap(); router.push(`/admin/teams/${result.id}`); return; }
      router.push(`/admin/teams/${teamId}`);
    } catch (submitError) { setError(apiErrorMessage(submitError)); }
  }
  return <Card className="team-form-card"><form className="team-form" onSubmit={(event) => void submit(event)}>
    {error && <ErrorMessage>{error}</ErrorMessage>}
    <section><h2>Team information</h2><div className="team-form-grid">
      <label>Tournament<select className="ui-select" required value={form.tournamentId} onChange={(event) => update("tournamentId", event.target.value)}><option value="">Select a tournament</option>{eligible.map((tournament) => <option key={tournament.id} value={tournament.id}>{tournament.tournamentName} · Season {tournament.seasonNumber}</option>)}</select></label>
      <label>Team name<Input maxLength={100} required value={form.teamName} onChange={(event) => update("teamName", event.target.value)} /></label>
      <label>Short name<Input maxLength={20} required value={form.shortName} onChange={(event) => update("shortName", event.target.value)} /></label>
      <label>Team code<Input maxLength={20} required value={form.teamCode} onChange={(event) => update("teamCode", event.target.value.toUpperCase())} /></label>
      <label>Home venue<Input maxLength={120} value={form.homeVenue} onChange={(event) => update("homeVenue", event.target.value)} /></label>
      <label>Team status<select className="ui-select" value={form.teamStatus} onChange={(event) => update("teamStatus", event.target.value as CreateTeamInput["teamStatus"])}><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></select></label>
      <label className="team-form-grid__wide">Description<Textarea maxLength={2000} rows={4} value={form.teamDescription} onChange={(event) => update("teamDescription", event.target.value)} /></label>
      <div className="team-form-grid__wide"><span className="ui-label">Team logo</span><TeamLogoUpload onChange={(logo) => update("teamLogo", logo)} value={form.teamLogo} /></div>
    </div></section>
    <section><h2>Leadership</h2><p className="ui-hint">A team can be created without leadership. After registering players, assign captain and vice-captain from the <Link href={teamId ? `/admin/teams/${teamId}/squad` : "/admin/teams"}>team squad</Link>.</p></section>
    <section><h2>Jersey configuration</h2><div className="team-form-grid"><label>Primary color<Input type="color" value={form.jerseyPrimaryColor} onChange={(event) => update("jerseyPrimaryColor", event.target.value)} /></label><label>Secondary color<Input type="color" value={form.jerseySecondaryColor} onChange={(event) => update("jerseySecondaryColor", event.target.value)} /></label></div></section>
    <div className="team-form-actions"><Link className="ui-button ui-button--outline" href={teamId ? `/admin/teams/${teamId}` : "/admin/teams"}>Cancel</Link><Button disabled={creating.isLoading || updating.isLoading || eligible.length === 0} type="submit">{creating.isLoading || updating.isLoading ? "Saving…" : teamId ? "Save changes" : "Create team"}</Button></div>
    {eligible.length === 0 && <ErrorMessage>Create or configure a draft, upcoming, or active tournament before registering teams.</ErrorMessage>}
  </form></Card>;
}
