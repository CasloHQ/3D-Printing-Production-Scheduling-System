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
        <Navigation />
        <main>{children}</main>
      </body>
    </html>
  );
}
