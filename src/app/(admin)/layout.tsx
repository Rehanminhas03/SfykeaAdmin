export const dynamic = "force-dynamic";

import Sidebar from "@/components/layout/Sidebar";
import Navbar from "@/components/layout/Navbar";
import AdminAuthGuard from "@/components/layout/AdminAuthGuard";
import ReduxProvider from "@/components/providers/ReduxProvider";
import AdminEventsConnector from "@/components/providers/AdminEventsConnector";
import { SidebarProvider } from "@/contexts/SidebarContext";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ReduxProvider>
      <SidebarProvider>
        <div className="min-h-screen bg-background-light">
          <AdminAuthGuard />
          <AdminEventsConnector />
          <Sidebar />
          <Navbar />
          <main className="ml-0 lg:ml-[260px] pt-20 p-4 sm:p-6 max-w-[1600px] mx-auto">
            {children}
          </main>
        </div>
      </SidebarProvider>
    </ReduxProvider>
  );
}
