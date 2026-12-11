"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Display";
import { FormLabel, Input } from "@/components/ui/forms/FormFields";
import { resetUserPassword } from "@/features/user-management/services/userApi";
import { resetUserPasswordSchema } from "@/features/user-management/validations/user.validation";
import { showToast } from "@/components/ui/ToastProvider";

type ResetPasswordFormValues = z.infer<typeof resetUserPasswordSchema>;

interface ResetPasswordDialogProps {
  userId: string;
  userName: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function ResetPasswordDialog({ userId, userName, isOpen, onClose, onSuccess }: ResetPasswordDialogProps) {
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetUserPasswordSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });

  if (!isOpen) return null;

  async function submitPasswordReset(values: ResetPasswordFormValues) {
    try {
      await resetUserPassword(userId, values.newPassword, values.confirmPassword);
      showToast.success(`Password reset for ${userName}. Existing sessions were signed out.`);
      reset();
      onClose();
      onSuccess();
    } catch (error) {
      showToast.error(error instanceof Error ? error.message : "Could not reset the password.");
    }
  }

  return (
    <div className="ui-dialog-backdrop">
      <Card aria-labelledby="reset-password-title" aria-modal="true" className="ui-dialog" role="dialog">
        <h2 id="reset-password-title">Reset password</h2>
        <p>Set a new password for <strong>{userName}</strong>. The user’s current sessions will be signed out.</p>
        <form className="user-form" onSubmit={handleSubmit(submitPasswordReset)} noValidate>
          <div className="user-form__field">
            <FormLabel error={errors.newPassword?.message} errorId="reset-password-error" htmlFor="new-password" required>New password</FormLabel>
            <Input autoComplete="new-password" id="new-password" type="password" aria-invalid={Boolean(errors.newPassword)} aria-describedby={errors.newPassword ? "reset-password-error" : undefined} {...register("newPassword")} />
          </div>
          <div className="user-form__field">
            <FormLabel error={errors.confirmPassword?.message} errorId="confirm-reset-password-error" htmlFor="confirm-new-password" required>Confirm new password</FormLabel>
            <Input autoComplete="new-password" id="confirm-new-password" type="password" aria-invalid={Boolean(errors.confirmPassword)} aria-describedby={errors.confirmPassword ? "confirm-reset-password-error" : undefined} {...register("confirmPassword")} />
          </div>
          <div className="ui-dialog__actions">
            <Button disabled={isSubmitting} onClick={() => { reset(); onClose(); }} variant="outline">Cancel</Button>
            <Button disabled={isSubmitting} type="submit">{isSubmitting ? "Saving…" : "Reset password"}</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
