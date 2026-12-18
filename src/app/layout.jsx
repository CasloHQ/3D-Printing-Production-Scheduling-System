import "@fontsource-variable/inter";
import "./style.css";
import { Navigation } from "../components/navigation";
export const metadata = {
  title: "Printworks | Production scheduling",
  description: "Local 3D print production scheduling workspace",
};
export const dynamic = "force-dynamic";
export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="skip">
          Skip to content
        </a>
        <Navigation zone={Intl.DateTimeFormat().resolvedOptions().timeZone} />
        <main id="main">{children}</main>
      </body>
    </html>
  );
}
