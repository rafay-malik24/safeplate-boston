/** 404: any path the app doesn't know. Calm and factual, with a way back. */
import { MobileHeader, Screen } from "../../app";
import { Button } from "../../ui";

export default function NotFoundScreen() {
  return (
    <Screen title="Page not found">
      <MobileHeader back={{ fallback: "/" }} />
      <h1>Page not found</h1>
      <p>There's no page at this address. It may have moved, or the link may have a typo.</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 24 }}>
        <Button to="/" state={{ sp: { nav: "tab" } }} variant="primary" icon="home">Go to Home</Button>
        <Button to="/search" state={{ sp: { nav: "tab" } }} icon="search">Search restaurants</Button>
      </div>
    </Screen>
  );
}
