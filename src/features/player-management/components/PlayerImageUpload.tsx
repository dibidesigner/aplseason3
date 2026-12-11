"use client";

import Image from "next/image";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/Display";
import { useUploadPlayerImageMutation } from "@/features/player-management/services/playerApi";
import { apiErrorMessage } from "@/features/team-management/components/teamUi";

export function PlayerImageUpload({ value, onChange }: { value: string | null; onChange: (value: string | null) => void }) {
  const [uploadImage, uploadState] = useUploadPlayerImageMutation(); const [error, setError] = useState("");
  async function upload(file?: File) {
    if (!file) return;
    setError("");
    if (file.size > 2 * 1024 * 1024) { setError("Choose an image smaller than 2 MB."); return; }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { setError("Use a JPG, JPEG, PNG, or WebP image."); return; }
    try { onChange((await uploadImage(file).unwrap()).profileImage); } catch (uploadError) { setError(apiErrorMessage(uploadError)); }
  }
  return <div className="player-image-upload"><div className="player-image-upload__preview">{value ? <Image alt="Player photo preview" fill sizes="96px" src={value} unoptimized /> : <span>Player</span>}</div><div>
    <label className="ui-button ui-button--outline ui-button--small player-image-upload__button">{uploadState.isLoading ? "Uploading…" : value ? "Replace photo" : "Upload photo"}<input accept="image/jpeg,image/png,image/webp" disabled={uploadState.isLoading} onChange={(event) => void upload(event.target.files?.[0])} type="file" /></label>
    {value && <Button className="player-image-upload__remove" onClick={() => onChange(null)} size="small" variant="ghost">Remove photo</Button>}
    <p className="ui-hint">JPG, JPEG, PNG, or WebP. Maximum 2 MB.</p>{error && <ErrorMessage>{error}</ErrorMessage>}
  </div></div>;
}
