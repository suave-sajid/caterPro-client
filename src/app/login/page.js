import AuthForm from "@/components/auth/auth-form";
import { isGoogleAuthConfigured } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <AuthForm mode="login" googleAuthEnabled={isGoogleAuthConfigured()} />
  );
}
