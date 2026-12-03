/** Sign in: placeholder (foundation). The screen builder replaces this file; keep the default export. */
import { MobileHeader, Screen } from "../../app";

export default function LoginScreen() {
  return (
    <Screen title="Sign in">
      <MobileHeader back />
      <h1>Sign in</h1>
      <p>Sign in to follow places and get alerts.</p>
    </Screen>
  );
}
