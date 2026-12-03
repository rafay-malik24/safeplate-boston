/** Search: placeholder (foundation). The screen builder replaces this file; keep the default export. */
import { MobileHeader, Screen } from "../../app";

export default function SearchScreen() {
  return (
    <Screen title="Search">
      <MobileHeader />
      <h1>Search</h1>
      <p>Search restaurants by name, cuisine or neighborhood, with filters for result, risk and recent inspections.</p>
    </Screen>
  );
}
