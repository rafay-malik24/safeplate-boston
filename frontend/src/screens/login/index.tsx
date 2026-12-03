/** Sign in (/login): the account.js sign-in form beside "Why have an account?"; success returns to ?next=. */
import { AuthPage } from "./auth";

export default function LoginScreen() {
  return <AuthPage mode="signin" />;
}
