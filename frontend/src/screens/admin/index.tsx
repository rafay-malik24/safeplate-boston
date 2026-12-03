/** Admin: placeholder (foundation). The screen builder replaces this file; keep the default export. */
import { MobileHeader, Screen } from "../../app";

export default function AdminScreen() {
  return (
    <Screen title="Admin">
      <MobileHeader back />
      <h1>Admin</h1>
      <p>A demo of the alert trigger: record an inspection and see who gets alerted.</p>
    </Screen>
  );
}
