/** Create account (/register): the account.js create form (shared schema rules shown up front); success returns to ?next=. */
import { AuthPage } from "../login/auth";

export default function RegisterScreen() {
  return <AuthPage mode="create" />;
}
