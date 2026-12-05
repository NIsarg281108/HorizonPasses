import Navbar from "./Navbar";
import Footer from "./Footer";
import AdminSubNav from "../Admin/AdminSubNav";
import { Outlet } from "react-router";
import { ErrorBoundary } from "react-error-boundary";
import ErrorFallBack from "./ErrorFallBack";

function Layout() {
  return (
    <div className="hp-app-shell">
      <Navbar />
      <AdminSubNav />
      <main className="hp-main">
        <ErrorBoundary FallbackComponent={ErrorFallBack}>
          <Outlet />
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
  );
}

export default Layout;