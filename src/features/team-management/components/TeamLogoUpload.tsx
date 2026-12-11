"use client";

import Image from "next/image";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/Display";
import { useUploadTeamLogoMutation } from "@/features/team-management/services/teamApi";
import { apiErrorMessage } from "@/features/team-management/components/teamUi";

export function TeamLogoUpload({ value, onChange }: { value: string | null; onChange: (value: string | null) => void }) {
  const [uploadLogo, uploadState] = useUploadTeamLogoMutation(); const [error, setError] = useState("");
  async function upload(file?: File) {
    if (!file) return;
    setError("");
    if (file.size > 2 * 1024 * 1024) { setError("Choose an image smaller than 2 MB."); return; }
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) { setError("Use a PNG, JPEG, or WebP image."); return; }
    try { onChange((await uploadLogo(file).unwrap()).logoUrl); } catch (uploadError) { setError(apiErrorMessage(uploadError)); }
  }
  return <div className="team-logo-upload">
    <div className="team-logo-upload__preview">{value ? <Image alt="Team logo preview" fill sizes="88px" src={value} unoptimized /> : <span>Logo</span>}</div>
    <div><label className="ui-button ui-button--outline ui-button--small team-logo-upload__button">{uploadState.isLoading ? "Uploading…" : "Choose logo"}<input accept="image/png,image/jpeg,image/webp" disabled={uploadState.isLoading} onChange={(event) => void upload(event.target.files?.[0])} type="file" /></label>{value && <Button className="team-logo-upload__remove" onClick={() => onChange(null)} size="small" variant="ghost">Remove logo</Button>}<p className="ui-hint">PNG, JPEG or WebP. Maximum 2 MB.</p>{error && <ErrorMessage>{error}</ErrorMessage>}</div>
  </div>;
}
