/** Restaurant: placeholder (foundation). The screen builder replaces this file; keep the default export. */
import { useParams } from "react-router";
import { MobileHeader, Screen } from "../../app";

export default function RestaurantScreen() {
  const { licenseNo } = useParams();
  return (
    <Screen title="Restaurant">
      <MobileHeader back />
      <h1>Restaurant</h1>
      <p>The store page for license {licenseNo}: latest result, SafePlate's estimate and the inspection timeline.</p>
    </Screen>
  );
}
