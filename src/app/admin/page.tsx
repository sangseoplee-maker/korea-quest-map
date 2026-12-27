import type { Metadata } from "next";
import AdminConsole from "@/components/console/AdminConsole";

export const metadata: Metadata = { title: "관리자 · My Tour Map", robots: { index: false, follow: false } };

export default function AdminPage() {
  return <AdminConsole />;
}
