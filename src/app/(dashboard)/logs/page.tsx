import { LoggingDashboard } from "@/components/dashboard/LoggingDashboard";

export const metadata = {
  title: "System Logs - AI Voice Interview Platform",
  description: "Monitor application logs, performance metrics, and system health in real-time.",
};

export default function LogsPage() {
  return <LoggingDashboard />;
}