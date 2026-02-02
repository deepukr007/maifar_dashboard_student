import { useEffect, useMemo, useState } from "react";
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

type StatusType = "normal" | "warning" | "alert";

const SLEEP_GIF_SRC = "/sleep.gif";

const Index = () => {
  const [data] = useState<HealthDataPoint[]>(healthData);
  const [seniorMode, setSeniorMode] = useState(true);

  const sortedData = useMemo(() => {
    return [...data].sort((a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp));
  }, [data]);

  const [stats, setStats] = useState({
    avgHeartRate: 0,
    maxHeartRate: 0,
    minHeartRate: 0,
    totalRecords: 0,
    abnormalReadings: 0,
    tachycardiaCount: 0,
    bradycardiaCount: 0,
    irregularBreathingCount: 0,
    outOfBedEvents: 0,
    awakenings: 0,
    sleepEfficiency: 0,
    caregiverScore: 0,
  });

  useEffect(() => {
    if (sortedData.length === 0) return;

    const heartRates = sortedData.map((d) => d.HeartRate);
    const totalRecords = sortedData.length;

    const isOutOfBed = (s: string) => s.toLowerCase().startsWith("not have");
    const isAsleep = (s: string) => s === "deep sleep" || s === "light sleep";

    // ---- Counts
    const tachycardiaCount = sortedData.filter((d) => d.HeartRate > 100).length;
    const bradycardiaCount = sortedData.filter((d) => d.HeartRate < 50).length;

    const irregularBreathingCount = sortedData.filter(
      (d) =>
        d.breathInform_str === "Breathing too shallow" ||
        d.breathInform_str === "Breathing too deeply"
    ).length;

    const severeSleepFlags = sortedData.filter(
      (d) =>
        d.abnormalSleep_str === "absence of sleep" ||
        d.abnormalSleep_str === "long periods of abnormal absence of sleep"
    ).length;

    let outOfBedEvents = 0;
    let awakenings = 0;
    for (let i = 1; i < sortedData.length; i++) {
      const prev = sortedData[i - 1];
      const cur = sortedData[i];
      if (isOutOfBed(cur.sleepStatus_str) && !isOutOfBed(prev.sleepStatus_str)) outOfBedEvents++;
      if (cur.sleepStatus_str === "sober" && isAsleep(prev.sleepStatus_str)) awakenings++;
    }

    // ---- Sleep efficiency estimate (based on intervals between samples)
    let asleepMinutes = 0;
    let awakeMinutes = 0;
    for (let i = 0; i < sortedData.length - 1; i++) {
      const cur = sortedData[i];
      const next = sortedData[i + 1];
      const deltaMin = Math.max(0, (Date.parse(next.timestamp) - Date.parse(cur.timestamp)) / 60000);
      if (isAsleep(cur.sleepStatus_str)) asleepMinutes += deltaMin;
      if (cur.sleepStatus_str === "sober") awakeMinutes += deltaMin;
    }
    const sleepEfficiency =
      asleepMinutes + awakeMinutes > 0
        ? Math.round((asleepMinutes / (asleepMinutes + awakeMinutes)) * 100)
        : 0;

    // ---- Abnormal readings (exclude "During the detection process")
    const abnormalReadings = sortedData.filter(
      (d) =>
        ((d.breathInform_str !== "normal" && d.breathInform_str !== "During the detection process") ||
          d.abnormalSleep_str === "absence of sleep" ||
          d.abnormalSleep_str === "long periods of abnormal absence of sleep")
    ).length;

    // ---- Caregiver attention score (0–100)
    const ratio = (n: number) => (totalRecords === 0 ? 0 : n / totalRecords);
    const effPenalty = sleepEfficiency ? Math.max(0, (85 - sleepEfficiency) / 85) : 0;
    const risk =
      0.25 * ratio(tachycardiaCount + bradycardiaCount) +
      0.2 * ratio(irregularBreathingCount) +
      0.2 * ratio(severeSleepFlags) +
      0.15 * Math.min(1, outOfBedEvents / 3) +
      0.1 * Math.min(1, awakenings / 5) +
      0.1 * effPenalty;
    const caregiverScore = Math.round(Math.min(100, Math.max(0, risk * 100)));

    setStats({
      avgHeartRate: Math.round(heartRates.reduce((a, b) => a + b, 0) / heartRates.length),
      maxHeartRate: Math.max(...heartRates),
      minHeartRate: Math.min(...heartRates),
      totalRecords,
      abnormalReadings,
      tachycardiaCount,
      bradycardiaCount,
      irregularBreathingCount,
      outOfBedEvents,
      awakenings,
      sleepEfficiency,
      caregiverScore,
    });
  }, [sortedData]);

  const getHeartRateStatus = (avg: number) => {
    if (avg >= 60 && avg <= 100) return "normal";
    if (avg < 60 || (avg > 100 && avg <= 110)) return "warning";
    return "alert";
  };

  const getCaregiverStatus = (score: number): StatusType => {
    if (score >= 70) return "alert";
    if (score >= 40) return "warning";
    return "normal";
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card">
        <div className="container mx-auto px-4 py-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-gradient-to-br from-primary to-accent">
                <Heart className="w-8 h-8 text-white animate-pulse" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-foreground">Sleep Tracker Dashboard</h1>
                <p className="text-muted-foreground">
                  Enfoque para personas mayores: alertas nocturnas y métricas útiles para cuidadores.
                </p>
                <div className="mt-2 flex flex-wrap gap-2 text-xs text-muted-foreground">
                  <span className="px-2 py-1 rounded-full border border-border/60 bg-background/50">JSON powered</span>
                  <span className="px-2 py-1 rounded-full border border-border/60 bg-background/50">Client-side</span>
                  <span className="px-2 py-1 rounded-full border border-border/60 bg-background/50">
                    {seniorMode ? "Modo Senior" : "Modo estándar"}
                  </span>
                </div>
              </div>
            </div>

            {/* Functional GIF toggle (Senior Mode) */}
            <button
              type="button"
              onClick={() => setSeniorMode((v) => !v)}
              className="group flex items-center gap-3 rounded-2xl border border-border/60 bg-background/40 px-3 py-2 shadow-sm hover:bg-background/60 transition"
              aria-pressed={seniorMode}
              title="Activar/Desactivar modo senior"
            >
              <div className="relative">
                <img
                  src={SLEEP_GIF_SRC}
                  alt="Sleep animation"
                  className={`h-12 w-12 rounded-xl object-cover border border-border/60 ${
                    seniorMode ? "opacity-100" : "opacity-60 grayscale"
                  }`}
                />
                <span
                  className={`absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-full px-2 py-0.5 text-[10px] font-medium border ${
                    seniorMode
                      ? "bg-primary/10 text-primary border-primary/20"
                      : "bg-muted/40 text-muted-foreground border-border/60"
                  }`}
                >
                  {seniorMode ? "ON" : "OFF"}
                </span>
              </div>
              <div className="text-left">
                <div className="text-sm font-semibold text-foreground">Modo Senior</div>
                <div className="text-xs text-muted-foreground">
                  {seniorMode ? "Prioriza riesgos" : "Vista general"}
                </div>
              </div>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Key Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {seniorMode ? (
            <>
              <HealthMetricCard
                title="Frecuencia cardíaca promedio"
                value={stats.avgHeartRate}
                unit="bpm"
                icon={Heart}
                status={getHeartRateStatus(stats.avgHeartRate)}
                description="Promedio del periodo seleccionado"
              />
              <HealthMetricCard
                title="Alertas cardíacas"
                value={stats.tachycardiaCount + stats.bradycardiaCount}
                unit="eventos"
                icon={Heart}
                status={stats.tachycardiaCount + stats.bradycardiaCount > 10 ? "alert" : "warning"}
                description={`${stats.tachycardiaCount} taqui • ${stats.bradycardiaCount} bradi`}
              />
              <HealthMetricCard
                title="Alertas respiratorias"
                value={stats.irregularBreathingCount}
                unit="eventos"
                icon={Wind}
                status={stats.irregularBreathingCount > 10 ? "alert" : "warning"}
                description="Muy profunda o superficial"
              />
              <HealthMetricCard
                title="Atención del cuidador"
                value={stats.caregiverScore}
                unit="/100"
                icon={AlertCircle}
                status={getCaregiverStatus(stats.caregiverScore)}
                description="Prioridad de revisión"
              />
            </>
          ) : (
            <>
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
            </>
          )}
        </div>

        {/* Tabs for different views */}
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-grid">
            <TabsTrigger value="overview">Resumen</TabsTrigger>
            <TabsTrigger value="detailed">Estadísticas</TabsTrigger>
            <TabsTrigger value="timeline">Timeline</TabsTrigger>
            <TabsTrigger value="all-records">Registros</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* Charts Section */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <HeartRateChart data={sortedData} />
              <SleepStatusChart data={sortedData} />
            </div>

            {/* Additional Metrics */}
            {seniorMode ? (
              <>
                <div className="rounded-2xl border border-border/60 bg-card p-4">
                  <div className="flex items-start gap-3">
                    <img
                      src={SLEEP_GIF_SRC}
                      alt="Sleep animation"
                      className="h-12 w-12 rounded-xl object-cover border border-border/60"
                    />
                    <div>
                      <div className="text-sm font-semibold text-foreground">Enfoque para mayores</div>
                      <p className="text-sm text-muted-foreground">
                        Destacamos señales relevantes en personas mayores: posibles salidas de la cama, respiración
                        irregular y cambios de frecuencia cardíaca.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <HealthMetricCard
                    title="Eficiencia del sueño"
                    value={stats.sleepEfficiency}
                    unit="%"
                    icon={Moon}
                    status={stats.sleepEfficiency >= 85 ? "normal" : stats.sleepEfficiency >= 75 ? "warning" : "alert"}
                    description="Dormido vs. despierto en cama"
                  />
                  <HealthMetricCard
                    title="Salidas de la cama"
                    value={stats.outOfBedEvents}
                    unit="eventos"
                    icon={Activity}
                    status={stats.outOfBedEvents >= 3 ? "alert" : stats.outOfBedEvents >= 1 ? "warning" : "normal"}
                    description="Posible deambulación nocturna"
                  />
                  <HealthMetricCard
                    title="Despertares"
                    value={stats.awakenings}
                    unit="eventos"
                    icon={TrendingUp}
                    status={stats.awakenings >= 5 ? "alert" : stats.awakenings >= 2 ? "warning" : "normal"}
                    description="Transiciones a despierto"
                  />
                </div>
              </>
            ) : (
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
            )}
          </TabsContent>

          <TabsContent value="detailed">
            <DetailedStats data={sortedData} />
          </TabsContent>

          <TabsContent value="timeline">
            <DataTimeline data={sortedData} />
          </TabsContent>

          <TabsContent value="all-records">
            <AllRecordsTable data={sortedData} />
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="border-t border-border/50 mt-12 py-6 bg-card">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>Sleep Monitoring System • Modo Senior para personas mayores y cuidadores</p>
        </div>
      </footer>
    </div>
  );
};

export default Index;
