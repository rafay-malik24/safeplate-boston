/** Chain comparison: placeholder (foundation). The screen builder replaces this file; keep the default export. */
import { MobileHeader, Screen } from "../../app";

export default function ChainScreen() {
  return (
    <Screen title="Chain comparison">
      <MobileHeader back />
      <h1>Chain comparison</h1>
      <p>Every location of one chain side by side: latest result, date and SafePlate's estimate.</p>
    </Screen>
  );
}
