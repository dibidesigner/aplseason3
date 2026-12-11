"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch, type Resolver } from "react-hook-form";
import { Button } from "@/components/ui/Button";
import { Card, ErrorMessage, LoadingSkeleton } from "@/components/ui/Display";
import { Checkbox, FormLabel, Input, Select, Textarea } from "@/components/ui/forms/FormFields";
import { showToast } from "@/components/ui/ToastProvider";
import { PLAYING_SKILLS } from "@/features/player-management/types/player.types";
import { createPlayerSchema, type CreatePlayerInput, type PlayerFormInput } from "@/features/player-management/validations/player.validation";
import { useCreatePlayerMutation, useGetPlayerByIdQuery, useUpdatePlayerMutation } from "@/features/player-management/services/playerApi";
import { PlayerImageUpload } from "@/features/player-management/components/PlayerImageUpload";
import { apiErrorMessage } from "@/features/team-management/components/teamUi";

const defaults: PlayerFormInput = { playerCode: "", fullName: "", displayName: "", profileImage: "", dateOfBirth: "", mobileNumber: "", email: "", city: "", playerRole: "BATSMAN", battingStyle: "RIGHT_HANDED", bowlingStyle: "NONE", playingSkills: [], biography: "", playerStatus: "ACTIVE" };
const skillLabels: Record<(typeof PLAYING_SKILLS)[number], string> = { BATTING: "Batting", BOWLING: "Bowling", FIELDING: "Fielding", WICKET_KEEPING: "Wicket Keeping", CAPTAINCY: "Captaincy" };

export function PlayerForm({ playerId }: { playerId?: string }) {
  const router = useRouter(); const editing = Boolean(playerId);
  const existing = useGetPlayerByIdQuery(playerId ?? "", { skip: !playerId });
  const [createPlayer, createState] = useCreatePlayerMutation(); const [updatePlayer, updateState] = useUpdatePlayerMutation();
  const { register, control, reset, setValue, setError, handleSubmit, formState: { errors } } = useForm<PlayerFormInput, unknown, CreatePlayerInput>({ resolver: zodResolver(createPlayerSchema) as Resolver<PlayerFormInput, unknown, CreatePlayerInput>, defaultValues: defaults });
  const profileImage = useWatch({ control, name: "profileImage" });
  useEffect(() => { if (existing.data) reset({ ...existing.data, dateOfBirth: existing.data.dateOfBirth ?? "", mobileNumber: existing.data.mobileNumber ?? "", email: existing.data.email ?? "", profileImage: existing.data.profileImage ?? "" }); }, [existing.data, reset]);

  async function submit(values: CreatePlayerInput) {
    try {
      if (playerId) { await updatePlayer({ playerId, changes: values }).unwrap(); showToast.success("Player profile updated."); router.push(`/admin/players/${playerId}`); }
      else { const player = await createPlayer(values).unwrap(); showToast.success("Player profile created."); router.push(`/admin/players/${player.id}`); }
    } catch (error) {
      const fieldErrors = getFieldErrors(error);
      for (const [field, messages] of Object.entries(fieldErrors ?? {})) setError(field as keyof PlayerFormInput, { message: messages[0] });
      showToast.error(apiErrorMessage(error));
    }
  }

  if (existing.isLoading) return <Card><LoadingSkeleton variant="block" /></Card>;
  if (existing.error) return <ErrorMessage>{apiErrorMessage(existing.error)}</ErrorMessage>;
  return <Card className="player-form-card"><form className="player-form" noValidate onSubmit={handleSubmit(submit)}>
    <section><h2>Personal information</h2><div className="player-form-grid">
      <Field id="fullName" label="Player full name" error={errors.fullName?.message} required><Input autoComplete="name" id="fullName" {...register("fullName")} /></Field>
      <Field id="displayName" label="Display name" error={errors.displayName?.message} required><Input id="displayName" {...register("displayName")} /></Field>
      <Field id="playerCode" label="Player code" error={errors.playerCode?.message} required><Input id="playerCode" maxLength={24} {...register("playerCode", { onChange: (event) => setValue("playerCode", event.target.value.toUpperCase()) })} /></Field>
      <Field id="dateOfBirth" label="Date of birth" error={errors.dateOfBirth?.message}><Input id="dateOfBirth" type="date" {...register("dateOfBirth")} /></Field>
      <Field id="mobileNumber" label="Mobile number (admin only)" error={errors.mobileNumber?.message}><Input autoComplete="tel" id="mobileNumber" placeholder="+14155550100" {...register("mobileNumber")} /></Field>
      <Field id="email" label="Email (admin only)" error={errors.email?.message}><Input autoComplete="email" id="email" type="email" {...register("email")} /></Field>
      <Field id="city" label="City" error={errors.city?.message}><Input id="city" {...register("city")} /></Field>
      <div className="player-form-grid__wide"><FormLabel>Profile photograph</FormLabel><PlayerImageUpload value={profileImage || null} onChange={(value) => setValue("profileImage", value ?? "", { shouldDirty: true })} /></div>
    </div></section>
    <section><h2>Cricket information</h2><div className="player-form-grid">
      <Field id="playerRole" label="Player role" error={errors.playerRole?.message} required><Select id="playerRole" {...register("playerRole")}><option value="BATSMAN">Batsman</option><option value="BOWLER">Bowler</option><option value="ALL_ROUNDER">All-rounder</option><option value="WICKET_KEEPER">Wicket keeper</option></Select></Field>
      <Field id="battingStyle" label="Batting style" error={errors.battingStyle?.message} required><Select id="battingStyle" {...register("battingStyle")}><option value="RIGHT_HANDED">Right handed</option><option value="LEFT_HANDED">Left handed</option></Select></Field>
      <Field id="bowlingStyle" label="Bowling style" error={errors.bowlingStyle?.message} required><Select id="bowlingStyle" {...register("bowlingStyle")}><option value="NONE">Does not bowl</option><option value="RIGHT_ARM_FAST">Right arm fast</option><option value="RIGHT_ARM_MEDIUM">Right arm medium</option><option value="RIGHT_ARM_SPIN">Right arm spin</option><option value="LEFT_ARM_FAST">Left arm fast</option><option value="LEFT_ARM_MEDIUM">Left arm medium</option><option value="LEFT_ARM_SPIN">Left arm spin</option><option value="OTHER">Other</option></Select></Field>
      <div className="player-form-grid__wide"><FormLabel>Playing skills</FormLabel><div className="player-skill-options">{PLAYING_SKILLS.map((skill) => <Checkbox key={skill} label={skillLabels[skill]} value={skill} {...register("playingSkills")} />)}</div>{errors.playingSkills?.message && <ErrorMessage>{errors.playingSkills.message}</ErrorMessage>}</div>
    </div></section>
    <section><h2>Player description</h2><div className="player-form-grid"><Field className="player-form-grid__wide" id="biography" label="Biography" error={errors.biography?.message}><Textarea id="biography" maxLength={3000} rows={5} {...register("biography")} /></Field><Field id="playerStatus" label="Status" error={errors.playerStatus?.message} required><Select id="playerStatus" {...register("playerStatus")}><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></Select></Field></div></section>
    <div className="player-form-actions"><Link className="ui-button ui-button--outline" href={playerId ? `/admin/players/${playerId}` : "/admin/players"}>Cancel</Link><Button disabled={createState.isLoading || updateState.isLoading} type="submit">{createState.isLoading || updateState.isLoading ? "Saving…" : editing ? "Save changes" : "Create player"}</Button></div>
  </form></Card>;
}

function Field({ id, label, error, required, className = "", children }: { id: string; label: string; error?: string; required?: boolean; className?: string; children: React.ReactNode }) { return <div className={`player-form-field ${className}`}><FormLabel error={error} errorId={`${id}-error`} htmlFor={id} required={required}>{label}</FormLabel>{children}</div>; }
function getFieldErrors(error: unknown): Record<string, string[]> | null { if (typeof error === "object" && error !== null && "data" in error) { const data = error.data; if (typeof data === "object" && data !== null && "error" in data && typeof data.error === "object" && data.error !== null && "details" in data.error) return data.error.details as Record<string, string[]>; } return null; }
