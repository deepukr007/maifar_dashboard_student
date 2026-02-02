import { useEffect, useState } from "react";
import { Activity, Heart, Moon, Wind, AlertCircle, TrendingUp } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { HealthMetricCard } from "@/components/HealthMetricCard";
import { HeartRateChart } from "@/components/HeartRateChart";
import { SleepStatusChart } from "@/components/SleepStatusChart";
import { DataTimeline } from "@/components/DataTimeline";
import { AllRecordsTable } from "@/components/AllRecordsTable";
import { DetailedStats } from "@/components/DetailedStats";
import healthData from "@/data/health-data.json";

interface HealthDataPoint {
  timestamp: string;
  HeartRate: number;
  motionStatus: number;
  breathInform: number;
  sleepStatus: number;
  abnormalSleep: number;
  motionStatus_str: string;
  breathInform_str: string;
  sleepStatus_str: string;
  abnormalSleep_str: string;
}

const Index = () => {
  const [data] = useState<HealthDataPoint[]>(healthData);
  const [stats, setStats] = useState({
    avgHeartRate: 0,
    maxHeartRate: 0,
    minHeartRate: 0,
    totalRecords: 0,
    abnormalReadings: 0,
  });

  useEffect(() => {
    if (data.length > 0) {
      const heartRates = data.map((d) => d.HeartRate);
      const abnormals = data.filter(
        (d) =>
          d.breathInform_str !== "normal" ||
          d.abnormalSleep_str === "absence of sleep" ||
          d.abnormalSleep_str === "long periods of abnormal absence of sleep"
      );

      setStats({
        avgHeartRate: Math.round(heartRates.reduce((a, b) => a + b, 0) / heartRates.length),
        maxHeartRate: Math.max(...heartRates),
        minHeartRate: Math.min(...heartRates),
        totalRecords: data.length,
        abnormalReadings: abnormals.length,
      });
    }
  }, [data]);

  const getHeartRateStatus = (avg: number) => {
    if (avg >= 60 && avg <= 100) return "normal";
    if (avg < 60 || (avg > 100 && avg <= 110)) return "warning";
    return "alert";
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-gradient-to-br from-primary to-accent">
              <Activity className="w-8 h-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-foreground">Health Monitoring Dashboard</h1>
              <p className="text-muted-foreground">Real-time health metrics and analysis</p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Key Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <HealthMetricCard
            title="Average Heart Rate"
            value={stats.avgHeartRate}
            unit="bpm"
            icon={Heart}
            status={getHeartRateStatus(stats.avgHeartRate)}
            description="Last 24 hours average"
          />
          <HealthMetricCard
            title="Peak Heart Rate"
            value={stats.maxHeartRate}
            unit="bpm"
            icon={TrendingUp}
            status="normal"
            description="Maximum recorded rate"
          />
          <HealthMetricCard
            title="Total Records"
            value={stats.totalRecords}
            icon={Activity}
            status="normal"
            description="Data points collected"
          />
          <HealthMetricCard
            title="Abnormal Readings"
            value={stats.abnormalReadings}
            icon={AlertCircle}
            status={stats.abnormalReadings > 100 ? "alert" : "warning"}
            description="Requires attention"
          />
        </div>

        {/* Tabs for different views */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-grid">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="detailed">Detailed Stats</TabsTrigger>
            <TabsTrigger value="timeline">Timeline</TabsTrigger>
            <TabsTrigger value="all-records">All Records</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <HeartRateChart data={data} />
              <SleepStatusChart data={data} />
            </div>

            {/* Additional Metrics */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <HealthMetricCard
                title="Breathing Status"
                value={data.filter((d) => d.breathInform_str === "normal").length}
                unit="normal readings"
                icon={Wind}
                status="normal"
                description="Out of total measurements"
              />
              <HealthMetricCard
                title="Deep Sleep Records"
                value={data.filter((d) => d.sleepStatus_str === "deep sleep").length}
                icon={Moon}
                status="normal"
                description="Quality rest periods"
              />
              <HealthMetricCard
                title="Active Periods"
                value={data.filter((d) => d.motionStatus_str === "active").length}
                icon={Activity}
                status="normal"
                description="Movement detected"
              />
            </div>
          </TabsContent>

          <TabsContent value="detailed">
            <DetailedStats data={data} />
          </TabsContent>

          <TabsContent value="timeline">
            <DataTimeline data={data} />
          </TabsContent>

          <TabsContent value="all-records">
            <AllRecordsTable data={data} />
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/50 mt-12 py-6 bg-card">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>Health Monitoring System • Data updated in real-time</p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
