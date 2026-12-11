"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Display";
import { Checkbox, FormLabel, Input, Select, Textarea } from "@/components/ui/forms/FormFields";
import { showToast } from "@/components/ui/ToastProvider";
import { TournamentLogoUpload } from "@/features/tournament-management/components/TournamentLogoUpload";
import { getTournamentErrorMessage } from "@/features/tournament-management/services/tournamentErrors";
import { useCreateTournamentMutation, useGetTournamentByIdQuery, useUpdateTournamentMutation } from "@/features/tournament-management/services/tournamentApi";
import { createTournamentSchema, updateTournamentSchema, type TournamentFormInput } from "@/features/tournament-management/validations/tournament.validation";

const defaultValues: TournamentFormInput = {
  tournamentName: "APL Season 3",
  tournamentCode: "APL-S3",
  seasonNumber: 3,
  tournamentLogo: "",
  description: "",
  startDate: "",
  endDate: "",
  registrationStartDate: "",
  registrationEndDate: "",
  venue: "",
  city: "",
  state: "",
  country: "",
  totalTeams: 4,
  totalOvers: 20,
  matchFormat: "T20",
  customOvers: null,
  maximumPlayingXI: 11,
  maximumSubstitutePlayers: 4,
  tournamentStatus: "DRAFT",
  visibility: "PRIVATE",
  pointsConfiguration: { winPoints: 2, tiePoints: 1, noResultPoints: 1, lossPoints: 0, nrrEnabled: true, superOverEnabled: false },
};

type TournamentFormOutput = z.output<typeof createTournamentSchema>;

export function TournamentForm({ tournamentId }: { tournamentId?: string }) {
  const router = useRouter();
  const isEditing = Boolean(tournamentId);
  const { data: existingTournament, isLoading: isLoadingTournament } = useGetTournamentByIdQuery(tournamentId ?? "", { skip: !tournamentId });
  const [createTournament, { isLoading: isCreating }] = useCreateTournamentMutation();
  const [updateTournament, { isLoading: isUpdating }] = useUpdateTournamentMutation();
  const schema = isEditing ? updateTournamentSchema : createTournamentSchema;
  const { register, handleSubmit, control, setValue, reset, setError, formState: { errors } } = useForm<TournamentFormInput, unknown, TournamentFormOutput>({
    resolver: zodResolver(schema as typeof createTournamentSchema) as Resolver<TournamentFormInput, unknown, TournamentFormOutput>,
    defaultValues,
  });
  const matchFormat = useWatch({ control, name: "matchFormat" });
  const tournamentLogo = useWatch({ control, name: "tournamentLogo" });
  const isSubmitting = isCreating || isUpdating;

  useEffect(() => {
    if (!existingTournament) return;
    reset({
      tournamentName: existingTournament.tournamentName,
      tournamentCode: existingTournament.tournamentCode,
      seasonNumber: existingTournament.seasonNumber,
      tournamentLogo: existingTournament.tournamentLogo ?? "",
      description: existingTournament.description,
      startDate: existingTournament.startDate,
      endDate: existingTournament.endDate,
      registrationStartDate: existingTournament.registrationStartDate,
      registrationEndDate: existingTournament.registrationEndDate,
      venue: existingTournament.venue,
      city: existingTournament.city,
      state: existingTournament.state,
      country: existingTournament.country,
      totalTeams: existingTournament.totalTeams,
      totalOvers: existingTournament.totalOvers,
      matchFormat: existingTournament.matchFormat,
      customOvers: existingTournament.customOvers,
      maximumPlayingXI: existingTournament.maximumPlayingXI,
      maximumSubstitutePlayers: existingTournament.maximumSubstitutePlayers,
      tournamentStatus: existingTournament.tournamentStatus,
      visibility: existingTournament.visibility,
      pointsConfiguration: existingTournament.pointsConfiguration,
    });
  }, [existingTournament, reset]);

  async function submit(values: TournamentFormOutput) {
    try {
      if (tournamentId) {
        if (!window.confirm(`Save updates to ${values.tournamentName}?`)) return;
        await updateTournament({ tournamentId, changes: values }).unwrap();
        showToast.success("Tournament details updated.");
        router.push(`/admin/tournaments/${tournamentId}`);
      } else {
        const created = await createTournament({ ...values, tournamentStatus: "DRAFT", visibility: "PRIVATE" }).unwrap();
        showToast.success("Tournament created as a private draft.");
        router.push(`/admin/tournaments/${created.id}`);
      }
    } catch (error) {
      applyApiFieldErrors(error, setError);
      showToast.error(getTournamentErrorMessage(error));
    }
  }

  if (tournamentId && isLoadingTournament) return <p aria-busy="true" role="status">Loading tournament settings…</p>;
  if (tournamentId && !existingTournament) return <Card role="alert"><p>Tournament could not be loaded.</p><Link href="/admin/tournaments">Return to tournaments</Link></Card>;

  return <Card className="tournament-form-card"><form className="tournament-form" noValidate onSubmit={handleSubmit(submit)}>
    <FormSection description="Name this season and set its public identity." title="A. Basic information">
      <Field id="tournamentName" label="Tournament name" error={errors.tournamentName?.message} required><Input id="tournamentName" {...register("tournamentName")} /></Field>
      <Field id="tournamentCode" label="Tournament code" error={errors.tournamentCode?.message} required><Input autoCapitalize="characters" id="tournamentCode" {...register("tournamentCode")} /></Field>
      <Field id="seasonNumber" label="Season number" error={errors.seasonNumber?.message} required><Input id="seasonNumber" min="1" type="number" {...register("seasonNumber", { valueAsNumber: true })} /></Field>
      <div className="tournament-field--wide"><TournamentLogoUpload error={errors.tournamentLogo?.message} onChange={(value) => setValue("tournamentLogo", value, { shouldDirty: true, shouldValidate: true })} value={tournamentLogo} /></div>
      <div className="tournament-field--wide"><Field id="description" label="Tournament description" error={errors.description?.message}><Textarea id="description" rows={4} {...register("description")} /></Field></div>
    </FormSection>

    <FormSection description="Registration closes before the tournament begins." title="B. Schedule">
      <DateField id="registrationStartDate" label="Registration opens" error={errors.registrationStartDate?.message} register={register} />
      <DateField id="registrationEndDate" label="Registration closes" error={errors.registrationEndDate?.message} register={register} />
      <DateField id="startDate" label="Tournament starts" error={errors.startDate?.message} register={register} />
      <DateField id="endDate" label="Tournament ends" error={errors.endDate?.message} register={register} />
    </FormSection>

    <FormSection description="Set the host venue and location." title="C. Location">
      <Field id="venue" label="Venue" error={errors.venue?.message} required><Input id="venue" {...register("venue")} /></Field>
      <Field id="city" label="City" error={errors.city?.message} required><Input id="city" {...register("city")} /></Field>
      <Field id="state" label="State or region" error={errors.state?.message} required><Input id="state" {...register("state")} /></Field>
      <Field id="country" label="Country" error={errors.country?.message} required><Input id="country" {...register("country")} /></Field>
    </FormSection>

    <FormSection description="Overs are fixed for T10 and T20; custom tournaments can use 1–50 overs." title="D. Match configuration">
      <Field id="matchFormat" label="Match format" error={errors.matchFormat?.message} required><Select id="matchFormat" {...register("matchFormat", { onChange: (event) => { const format = event.target.value; if (format === "T10") { setValue("totalOvers", 10); setValue("customOvers", null); } if (format === "T20") { setValue("totalOvers", 20); setValue("customOvers", null); } if (format === "CUSTOM") { setValue("totalOvers", 20); setValue("customOvers", 20); } } })}><option value="T10">T10</option><option value="T20">T20</option><option value="CUSTOM">Custom</option></Select></Field>
      <Field id="totalOvers" label="Overs per innings" error={errors.totalOvers?.message} required><Input id="totalOvers" max="50" min="1" type="number" {...register("totalOvers", { valueAsNumber: true, onChange: (event) => { if (matchFormat === "CUSTOM") setValue("customOvers", Number(event.target.value)); } })} /></Field>
      {matchFormat === "CUSTOM" && <Field id="customOvers" label="Custom overs value" error={errors.customOvers?.message} required><Input id="customOvers" max="50" min="1" type="number" {...register("customOvers", { valueAsNumber: true })} /></Field>}
      <Field id="totalTeams" label="Planned teams" error={errors.totalTeams?.message} required><Input id="totalTeams" max="32" min="1" type="number" {...register("totalTeams", { valueAsNumber: true })} /></Field>
      <Field id="maximumPlayingXI" label="Maximum playing XI size" error={errors.maximumPlayingXI?.message} required><Input id="maximumPlayingXI" max="15" min="1" type="number" {...register("maximumPlayingXI", { valueAsNumber: true })} /></Field>
      <Field id="maximumSubstitutePlayers" label="Maximum substitutes" error={errors.maximumSubstitutePlayers?.message} required><Input id="maximumSubstitutePlayers" max="15" min="0" type="number" {...register("maximumSubstitutePlayers", { valueAsNumber: true })} /></Field>
    </FormSection>

    <FormSection description="Configure standings points and match rules." title="E. Tournament rules">
      <Field id="pointsConfiguration.winPoints" label="Win points" error={errors.pointsConfiguration?.winPoints?.message}><Input id="pointsConfiguration.winPoints" max="100" min="0" type="number" {...register("pointsConfiguration.winPoints", { valueAsNumber: true })} /></Field>
      <Field id="pointsConfiguration.tiePoints" label="Tie points" error={errors.pointsConfiguration?.tiePoints?.message}><Input id="pointsConfiguration.tiePoints" max="100" min="0" type="number" {...register("pointsConfiguration.tiePoints", { valueAsNumber: true })} /></Field>
      <Field id="pointsConfiguration.noResultPoints" label="No result points" error={errors.pointsConfiguration?.noResultPoints?.message}><Input id="pointsConfiguration.noResultPoints" max="100" min="0" type="number" {...register("pointsConfiguration.noResultPoints", { valueAsNumber: true })} /></Field>
      <Field id="pointsConfiguration.lossPoints" label="Loss points" error={errors.pointsConfiguration?.lossPoints?.message}><Input id="pointsConfiguration.lossPoints" max="100" min="0" type="number" {...register("pointsConfiguration.lossPoints", { valueAsNumber: true })} /></Field>
      <Checkbox label="Net run rate is used for standings" {...register("pointsConfiguration.nrrEnabled")} />
      <Checkbox label="Super Over is enabled for tied matches" {...register("pointsConfiguration.superOverEnabled")} />
    </FormSection>

    <FormSection description="New tournaments start private and unpublished. Use the publish action after review." title="F. Publishing">
      <Field id="tournamentStatus" label="Tournament status"><Select disabled id="tournamentStatus" value={isEditing ? existingTournament?.tournamentStatus : "DRAFT"}><option value="DRAFT">Draft</option><option value="UPCOMING">Upcoming</option><option value="ACTIVE">Active</option><option value="COMPLETED">Completed</option><option value="CANCELLED">Cancelled</option></Select></Field>
      <Field id="visibility" label="Public visibility"><Select disabled id="visibility" value={isEditing ? existingTournament?.visibility : "PRIVATE"}><option value="PRIVATE">Private</option><option value="PUBLIC">Public</option></Select></Field>
      <p className="tournament-publishing-help">Status and visibility change through the publish, unpublish, and lifecycle actions so server rules are applied.</p>
    </FormSection>

    <div className="tournament-form__actions"><Link className="ui-button ui-button--outline" href={tournamentId ? `/admin/tournaments/${tournamentId}` : "/admin/tournaments"}>Cancel</Link><Button disabled={isSubmitting} type="submit">{isSubmitting ? "Saving…" : isEditing ? "Save changes" : "Create tournament"}</Button></div>
  </form></Card>;
}

function FormSection({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return <section className="tournament-form-section"><div className="tournament-form-section__heading"><h2>{title}</h2><p>{description}</p></div><div className="tournament-form-section__grid">{children}</div></section>;
}

function Field({ id, label, required, error, children }: { id: string; label: string; required?: boolean; error?: string; children: React.ReactNode }) {
  return <div className="tournament-form-field"><FormLabel error={error} errorId={`${id.replaceAll(".", "-")}-error`} htmlFor={id} required={required}>{label}</FormLabel>{children}</div>;
}

function DateField({ id, label, error, register }: { id: "startDate" | "endDate" | "registrationStartDate" | "registrationEndDate"; label: string; error?: string; register: ReturnType<typeof useForm<TournamentFormInput>>["register"] }) {
  return <Field id={id} label={label} error={error} required><Input id={id} type="date" {...register(id)} /></Field>;
}

function applyApiFieldErrors(error: unknown, setError: ReturnType<typeof useForm<TournamentFormInput>>["setError"]) {
  if (typeof error !== "object" || error === null || !("data" in error)) return;
  const response = error.data;
  if (typeof response !== "object" || response === null || !("error" in response) || typeof response.error !== "object" || response.error === null || !("details" in response.error)) return;
  const details = response.error.details;
  if (typeof details !== "object" || details === null) return;
  for (const [field, messages] of Object.entries(details)) {
    const message = Array.isArray(messages) ? messages[0] : undefined;
    if (typeof message === "string") setError(field as keyof TournamentFormInput, { message });
  }
}
