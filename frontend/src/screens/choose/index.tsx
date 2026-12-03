/** Help me choose: placeholder (foundation). The screen builder replaces this file; keep the default export. */
import { MobileHeader, Screen } from "../../app";

export default function ChooseScreen() {
  return (
    <Screen title="Help me choose">
      <MobileHeader back />
      <h1>Help me choose</h1>
      <p>Answer a few questions and the list re-ranks to the places that fit.</p>
    </Screen>
  );
}
