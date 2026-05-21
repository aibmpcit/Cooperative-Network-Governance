import { ReportsClient } from "./reports-client";

export const metadata = {
  title: "Reports | BMPC CNAG",
  description: "Generate and export system reports",
};

export default function ReportsPage() {
  return (
    <div className="container mx-auto py-6">
      <ReportsClient />
    </div>
  );
}
