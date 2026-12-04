import { SidebarShell } from "@/components/SidebarShell";
import { HomeGridSlot } from "@/components/SidebarHome";

/**
 * Home, Product, Experience, Photography and Playground share the sidebar layout.
 * Keeping it in the layout means the sidebar stays mounted between pages.
 */
export default function SidebarLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen overflow-x-clip bg-white">
      <SidebarShell>
        <HomeGridSlot>{children}</HomeGridSlot>
      </SidebarShell>
    </div>
  );
}
