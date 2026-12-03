/** About: placeholder (foundation). The screen builder replaces this file; keep the default export. */
import { MobileHeader, Screen } from "../../app";

export default function AboutScreen() {
  return (
    <Screen title="About">
      <MobileHeader back />
      <h1>About</h1>
      <p>Where the data comes from, how often it updates, and how SafePlate's estimate works.</p>
    </Screen>
  );
}
