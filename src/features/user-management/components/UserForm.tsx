"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, type Resolver } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Display";
import { FormLabel, Input, Select } from "@/components/ui/forms/FormFields";
import { showToast } from "@/components/ui/ToastProvider";
import { createUser, fetchUserById, updateUser, UserApiError } from "@/features/user-management/services/userApi";
import { createUserSchema, updateUserSchema } from "@/features/user-management/validations/user.validation";

const formSchema = createUserSchema;
type UserFormValues = z.infer<typeof formSchema>;
const blankValues: UserFormValues = { fullName: "", username: "", email: "", mobileNumber: "", password: "", confirmPassword: "", role: "ADMIN", status: "ACTIVE" };

export function UserForm({ userId }: { userId?: string }) {
  const editing = Boolean(userId);
  const [loading, setLoading] = useState(editing);
  const { register, handleSubmit, reset, setError, formState: { errors, isSubmitting } } = useForm<UserFormValues>({ resolver: zodResolver((editing ? updateUserSchema : formSchema) as typeof formSchema) as Resolver<UserFormValues>, defaultValues: blankValues });

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    fetchUserById(userId, controller.signal).then((user) => reset({ ...blankValues, fullName: user.fullName, username: user.username, email: user.email, mobileNumber: user.mobileNumber, role: user.role, status: user.status })).catch((error: unknown) => {
      if (!controller.signal.aborted) showToast.error(error instanceof Error ? error.message : "Could not load this user.");
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [userId, reset]);

  async function submit(values: UserFormValues) {
    try {
      if (userId) {
        const changes = { fullName: values.fullName, username: values.username, email: values.email, mobileNumber: values.mobileNumber, role: values.role, status: values.status };
        await updateUser(userId, changes);
      } else await createUser(values);
      showToast.success(editing ? "User details updated." : "User account created.");
      window.location.assign(editing ? `/admin/users/${userId}` : "/admin/users");
    } catch (error) {
      if (error instanceof UserApiError && error.fieldErrors) {
        for (const [field, messages] of Object.entries(error.fieldErrors)) setError(field as keyof UserFormValues, { message: messages[0] });
      }
      showToast.error(error instanceof Error ? error.message : "Could not save this user.");
    }
  }

  if (loading) return <p aria-busy="true" role="status">Loading user details…</p>;
  return <Card className="user-form-card"><form className="user-form" noValidate onSubmit={handleSubmit(submit)}>
    <div className="user-form__grid">
      <FormField id="fullName" label="Full name" required error={errors.fullName?.message}><Input autoComplete="name" id="fullName" {...register("fullName")} /></FormField>
      <FormField id="username" label="Username" required error={errors.username?.message}><Input autoComplete="username" id="username" {...register("username")} /></FormField>
      <FormField id="email" label="Email address" required error={errors.email?.message}><Input autoComplete="email" id="email" type="email" {...register("email")} /></FormField>
      <FormField id="mobileNumber" label="Mobile number" required error={errors.mobileNumber?.message}><Input autoComplete="tel" id="mobileNumber" placeholder="+14155550100" {...register("mobileNumber")} /></FormField>
      {!editing && <>
        <FormField id="password" label="Password" required error={errors.password?.message}><Input autoComplete="new-password" id="password" type="password" {...register("password")} /></FormField>
        <FormField id="confirmPassword" label="Confirm password" required error={errors.confirmPassword?.message}><Input autoComplete="new-password" id="confirmPassword" type="password" {...register("confirmPassword")} /></FormField>
      </>}
      <FormField id="role" label="Role" required error={errors.role?.message}><Select id="role" {...register("role")}><option value="ADMIN">Admin</option><option value="SUPER_ADMIN">Super Admin</option></Select></FormField>
      <FormField id="status" label="Status" required error={errors.status?.message}><Select id="status" {...register("status")}><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></Select></FormField>
    </div>
    {!editing && <p className="user-form__hint">Use at least 12 characters with upper and lowercase letters, a number, and a symbol.</p>}
    <div className="ui-dialog__actions"><Link className="ui-button ui-button--outline" href={userId ? `/admin/users/${userId}` : "/admin/users"}>Cancel</Link><Button disabled={isSubmitting} type="submit">{isSubmitting ? "Saving…" : editing ? "Save changes" : "Create user"}</Button></div>
  </form></Card>;
}

function FormField({ id, label, required, error, children }: { id: string; label: string; required?: boolean; error?: string; children: React.ReactNode }) {
  return <div className="user-form__field"><FormLabel error={error} errorId={`${id}-error`} htmlFor={id} required={required}>{label}</FormLabel>{children}</div>;
}
