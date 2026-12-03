/** Home: placeholder (foundation). The screen builder replaces this file; keep the default export. */
import { MobileHeader, Screen } from "../../app";

export default function HomeScreen() {
  return (
    <Screen title="Home">
      <MobileHeader />
      <h1>Home</h1>
      <p>The feed of places near you: recently inspected, places you follow, most improved, and a Help me choose card.</p>
    </Screen>
  );
}
