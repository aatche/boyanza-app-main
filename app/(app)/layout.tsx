import { AuthProvider } from "@/lib/auth";
import { BottomNav } from "@/components/bottom-nav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <main className="pb-20">{children}</main>
      <BottomNav />
    </AuthProvider>
  );
}
