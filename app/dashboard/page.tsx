import { auth } from "@/lib/auth";
import { getDashboardStats, getTrainingDashboardStats } from "@/services/dashboard.service";
import { StatsCard } from "@/components/dashboard/stats-card";
import { CommitteeChart, PositionChart } from "@/components/dashboard/charts";
import { RecentActivity } from "@/components/dashboard/recent-activity";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await auth();
  const userRole = session?.user?.role;

  if (userRole === "HR Development Specialist") {
    return <HRDashboard />;
  }

  const stats = await getDashboardStats();

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard
          title="Total Officers"
          value={stats.totalOfficers}
          iconName="Users"
          gradient="gradient-primary"
          delay={0}
        />
        <StatsCard
          title="Active Officers"
          value={stats.activeOfficers}
          iconName="UserCheck"
          gradient="gradient-emerald"
          delay={1}
        />
        <StatsCard
          title="Inactive Officers"
          value={stats.inactiveOfficers}
          iconName="UserX"
          gradient="gradient-rose"
          delay={2}
        />
        {userRole === "Super Admin" && (
          <StatsCard
            title="Upcoming Trainings"
            value={stats.upcomingTrainings}
            iconName="CalendarClock"
            gradient="gradient-gold"
            delay={3}
          />
        )}
        {userRole === "Board Secretary" && (
          <StatsCard
            title="Completed Trainings"
            value={stats.completedTrainings}
            iconName="CheckCircle2"
            gradient="gradient-gold"
            delay={3}
          />
        )}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CommitteeChart data={stats.officersPerCommittee} />
        <PositionChart data={stats.officersPerPosition} />
      </div>

      {/* Recent Activity - Super Admin only */}
      {userRole === "Super Admin" && (
        <RecentActivity logs={stats.recentAuditLogs} />
      )}
    </div>
  );
}

async function HRDashboard() {
  const stats = await getTrainingDashboardStats();

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatsCard title="Upcoming Trainings" value={stats.upcomingTrainings} iconName="CalendarClock" gradient="gradient-primary" delay={0} />
        <StatsCard title="Completed Trainings" value={stats.completedTrainings} iconName="CheckCircle2" gradient="gradient-emerald" delay={1} />
        <StatsCard title="Cancelled Trainings" value={stats.cancelledTrainings} iconName="XCircle" gradient="gradient-rose" delay={2} />
        <StatsCard title="Total Attendees" value={stats.totalAttendees} iconName="UsersRound" gradient="gradient-gold" delay={3} />
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-6 animate-fade-in">
        <h3 className="text-base font-semibold text-slate-800 mb-4 flex items-center gap-2">
          Recent Trainings
        </h3>
        {stats.recentTrainings.length === 0 ? (
          <div className="text-center py-8 text-slate-400">No trainings found</div>
        ) : (
          <div className="space-y-3">
            {stats.recentTrainings.map((training: any) => (
              <div key={training.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 transition-colors">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-700 truncate">{training.topic}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {training.trainingType?.name} • {training.trainingDate ? new Date(training.trainingDate).toLocaleDateString() : "TBD"}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-slate-500">{training._count.attendees} attendees</span>
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${training.status === "UPCOMING" ? "bg-blue-100 text-blue-700" : training.status === "COMPLETED" ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                    {training.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
