"use client";

import Image from "next/image";
import { useState } from "react";
import { FormLabel, Input } from "@/components/ui/forms/FormFields";

interface TournamentLogoUploadProps {
  value: string | null;
  onChange: (value: string) => void;
  error?: string;
}

export function TournamentLogoUpload({ value, onChange, error }: TournamentLogoUploadProps) {
  const [imageUnavailable, setImageUnavailable] = useState(false);
  const previewSource = value?.trim();
  return (
    <div className="tournament-logo-field">
      <FormLabel error={error} errorId="tournamentLogo-error" htmlFor="tournamentLogo">Tournament logo</FormLabel>
      <div className="tournament-logo-field__control">
        <div aria-label={previewSource && !imageUnavailable ? "Tournament logo preview" : "No tournament logo selected"} className="tournament-logo-preview" role="img">
          {previewSource && !imageUnavailable ? <Image alt="Tournament logo preview" fill onError={() => setImageUnavailable(true)} sizes="72px" src={previewSource} unoptimized /> : <span>APL</span>}
        </div>
        <div className="tournament-logo-field__input">
          <Input aria-describedby={error ? "tournamentLogo-error" : "tournament-logo-help"} aria-invalid={Boolean(error)} autoComplete="url" id="tournamentLogo" onChange={(event) => { setImageUnavailable(false); onChange(event.target.value); }} placeholder="https://example.com/logo.png" type="url" value={value ?? ""} />
          <small id="tournament-logo-help">Provide a publicly accessible image URL or a local path such as /logos/apl.png.</small>
        </div>
      </div>
    </div>
  );
}
