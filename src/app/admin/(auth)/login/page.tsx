"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button, IconButton } from "@/components/ui/Button";
import { Card } from "@/components/ui/Display";
import { FormLabel, Input } from "@/components/ui/forms/FormFields";
import { showToast } from "@/components/ui/ToastProvider";

const LOGIN_SCHEMA = z.object({
  email: z.string().trim().min(1, "Enter your username or email.").refine(
    (value) => !value.includes("@") || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
    "Enter a valid email address.",
  ),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

type LoginFormValues = z.infer<typeof LOGIN_SCHEMA>;

export default function AdminLoginPage() {
  const router = useRouter();
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const { register, handleSubmit, formState: { errors, isValid } } = useForm<LoginFormValues>({
    resolver: zodResolver(LOGIN_SCHEMA),
    mode: "onChange",
  });

  async function handleLoginFormSubmit(formValues: LoginFormValues) {
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: formValues.email, password: formValues.password }),
      });
      const result = await response.json() as { error?: { message?: string } };

      if (!response.ok) {
        showToast.error(result.error?.message ?? "Could not sign in. Please try again.");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      showToast.error("Could not reach the sign-in service. Try again.");
    }
  }

  return (
    <Card className="login-card" aria-labelledby="login-heading" role="region">
      <div className="login-icon"><LockKeyhole size={22} aria-hidden="true" /></div>
      <p className="section-eyebrow">TOURNAMENT ADMINISTRATION</p>
      <h1 id="login-heading">Welcome back</h1>
      <p className="login-card__intro">Sign in to manage APL Season 3.</p>
      <form className="login-card__form" onSubmit={handleSubmit(handleLoginFormSubmit)} noValidate>
        <div className="login-field">
          <FormLabel error={errors.email?.message} errorId="email-error" htmlFor="email" required>Username or email</FormLabel>
          <div className="login-input-wrap"><Mail aria-hidden="true" size={17} /><Input id="email" autoComplete="username" placeholder="you@example.com" aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "email-error" : undefined} {...register("email")} /></div>
        </div>
        <div className="login-field">
          <FormLabel error={errors.password?.message} errorId="password-error" htmlFor="password" required>Password</FormLabel>
          <div className="login-input-wrap"><LockKeyhole aria-hidden="true" size={17} /><Input id="password" type={isPasswordVisible ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? "password-error" : undefined} {...register("password")} /><IconButton label={isPasswordVisible ? "Hide password" : "Show password"} className="login-password-toggle" icon={isPasswordVisible ? <EyeOff size={17} /> : <Eye size={17} />} onClick={() => setIsPasswordVisible((isVisible) => !isVisible)} /></div>
        </div>
        <Button className="login-submit" disabled={!isValid} type="submit">Sign in</Button>
      </form>
      <p className="login-card__footer">Admin access is reserved for authorized tournament staff.</p>
    </Card>
  );
}
