"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import {
  Activity,
  AlertTriangle,
  CheckCircle,
  XCircle,
  TrendingUp,
  TrendingDown,
  Shield,
  Users,
  HardDrive,
  Cpu,
  MemoryStick,
} from "lucide-react"
import { SystemMetricsChart } from "@/components/system-metrics-chart"
import { DeploymentStatus } from "@/components/deployment-status"
import { AlertsPanel } from "@/components/alerts-panel"
import { ServiceHealth } from "@/components/service-health"

export default function MonitoringDashboard() {
  const [systemData, setSystemData] = useState({
    cpu: 45,
    memory: 62,
    disk: 38,
    network: 23,
    uptime: "15d 4h 32m",
    activeConnections: 1247,
    totalRequests: 892456,
    errorRate: 0.02,
  })

  const [alerts, setAlerts] = useState([
    {
      id: 1,
      type: "warning",
      title: "High Memory Usage",
      message: "Memory usage has exceeded 80% on production server",
      timestamp: "2 minutes ago",
      severity: "medium",
    },
    {
      id: 2,
      type: "info",
      title: "Deployment Completed",
      message: "Version 2.1.4 successfully deployed to production",
      timestamp: "15 minutes ago",
      severity: "low",
    },
    {
      id: 3,
      type: "error",
      title: "Database Connection Issue",
      message: "Intermittent connection timeouts detected",
      timestamp: "1 hour ago",
      severity: "high",
    },
  ])

  const [services, setServices] = useState([
    { name: "Open Interpreter", status: "healthy", uptime: "99.9%", responseTime: "45ms" },
    { name: "n8n Workflows", status: "healthy", uptime: "99.8%", responseTime: "32ms" },
    { name: "PostgreSQL", status: "warning", uptime: "99.5%", responseTime: "78ms" },
    { name: "Redis Cache", status: "healthy", uptime: "100%", responseTime: "12ms" },
    { name: "Load Balancer", status: "healthy", uptime: "99.9%", responseTime: "8ms" },
  ])

  const [deployments, setDeployments] = useState([
    {
      id: 1,
      version: "v2.1.4",
      status: "completed",
      timestamp: "15 minutes ago",
      duration: "3m 42s",
      author: "DevOps Team",
    },
    {
      id: 2,
      version: "v2.1.3",
      status: "completed",
      timestamp: "2 hours ago",
      duration: "4m 18s",
      author: "John Doe",
    },
    {
      id: 3,
      version: "v2.1.2",
      status: "failed",
      timestamp: "1 day ago",
      duration: "2m 15s",
      author: "Jane Smith",
    },
  ])

  // Simulate real-time updates
  useEffect(() => {
    const interval = setInterval(() => {
      setSystemData((prev) => ({
        ...prev,
        cpu: Math.max(20, Math.min(90, prev.cpu + (Math.random() - 0.5) * 10)),
        memory: Math.max(30, Math.min(95, prev.memory + (Math.random() - 0.5) * 8)),
        disk: Math.max(20, Math.min(80, prev.disk + (Math.random() - 0.5) * 5)),
        network: Math.max(10, Math.min(60, prev.network + (Math.random() - 0.5) * 15)),
        activeConnections: Math.max(
          800,
          Math.min(2000, prev.activeConnections + Math.floor((Math.random() - 0.5) * 100)),
        ),
        totalRequests: prev.totalRequests + Math.floor(Math.random() * 50),
      }))
    }, 5000)

    return () => clearInterval(interval)
  }, [])

  const getStatusColor = (status: string) => {
    switch (status) {
      case "healthy":
        return "text-accent"
      case "warning":
        return "text-chart-4"
      case "error":
        return "text-destructive"
      default:
        return "text-muted-foreground"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "healthy":
        return <CheckCircle className="h-4 w-4" />
      case "warning":
        return <AlertTriangle className="h-4 w-4" />
      case "error":
        return <XCircle className="h-4 w-4" />
      default:
        return <Activity className="h-4 w-4" />
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <Shield className="h-8 w-8 text-primary" />
                <h1 className="text-2xl font-bold text-card-foreground">DevOps Automation Platform</h1>
              </div>
              <Badge variant="secondary" className="bg-accent text-accent-foreground">
                Production
              </Badge>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-sm text-muted-foreground">Last updated: {new Date().toLocaleTimeString()}</div>
              <Button variant="outline" size="sm">
                <Activity className="h-4 w-4 mr-2" />
                Refresh
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-6 py-8">
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="services">Services</TabsTrigger>
            <TabsTrigger value="deployments">Deployments</TabsTrigger>
            <TabsTrigger value="alerts">Alerts</TabsTrigger>
            <TabsTrigger value="logs">Logs</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            {/* System Metrics Overview */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">CPU Usage</CardTitle>
                  <Cpu className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-card-foreground">{systemData.cpu.toFixed(1)}%</div>
                  <Progress value={systemData.cpu} className="mt-2" />
                  <p className="text-xs text-muted-foreground mt-2">
                    {systemData.cpu > 80 ? (
                      <span className="text-destructive flex items-center gap-1">
                        <TrendingUp className="h-3 w-3" /> High usage
                      </span>
                    ) : (
                      <span className="text-accent flex items-center gap-1">
                        <TrendingDown className="h-3 w-3" /> Normal
                      </span>
                    )}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Memory Usage</CardTitle>
                  <MemoryStick className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-card-foreground">{systemData.memory.toFixed(1)}%</div>
                  <Progress value={systemData.memory} className="mt-2" />
                  <p className="text-xs text-muted-foreground mt-2">
                    {systemData.memory > 80 ? (
                      <span className="text-chart-4 flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" /> Warning
                      </span>
                    ) : (
                      <span className="text-accent flex items-center gap-1">
                        <CheckCircle className="h-3 w-3" /> Good
                      </span>
                    )}
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Disk Usage</CardTitle>
                  <HardDrive className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-card-foreground">{systemData.disk.toFixed(1)}%</div>
                  <Progress value={systemData.disk} className="mt-2" />
                  <p className="text-xs text-muted-foreground mt-2">
                    <span className="text-accent flex items-center gap-1">
                      <CheckCircle className="h-3 w-3" /> Healthy
                    </span>
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Connections</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-card-foreground">
                    {systemData.activeConnections.toLocaleString()}
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    <span className="text-accent">+12% from last hour</span>
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Charts and Detailed Metrics */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <SystemMetricsChart data={systemData} />

              <Card>
                <CardHeader>
                  <CardTitle className="text-card-foreground">System Information</CardTitle>
                  <CardDescription>Current system status and uptime</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">System Uptime</span>
                    <span className="text-sm font-medium text-card-foreground">{systemData.uptime}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Total Requests</span>
                    <span className="text-sm font-medium text-card-foreground">
                      {systemData.totalRequests.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Error Rate</span>
                    <span className="text-sm font-medium text-accent">{(systemData.errorRate * 100).toFixed(2)}%</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Network I/O</span>
                    <span className="text-sm font-medium text-card-foreground">
                      {systemData.network.toFixed(1)} MB/s
                    </span>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Alerts */}
            <Card>
              <CardHeader>
                <CardTitle className="text-card-foreground">Recent Alerts</CardTitle>
                <CardDescription>Latest system alerts and notifications</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {alerts.slice(0, 3).map((alert) => (
                    <Alert
                      key={alert.id}
                      className={`${
                        alert.type === "error"
                          ? "border-destructive"
                          : alert.type === "warning"
                            ? "border-chart-4"
                            : "border-accent"
                      }`}
                    >
                      <div
                        className={`${
                          alert.type === "error"
                            ? "text-destructive"
                            : alert.type === "warning"
                              ? "text-chart-4"
                              : "text-accent"
                        }`}
                      >
                        {getStatusIcon(alert.type === "info" ? "healthy" : alert.type)}
                      </div>
                      <AlertTitle className="text-card-foreground">{alert.title}</AlertTitle>
                      <AlertDescription className="text-muted-foreground">
                        {alert.message}
                        <span className="block text-xs mt-1">{alert.timestamp}</span>
                      </AlertDescription>
                    </Alert>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="services">
            <ServiceHealth services={services} />
          </TabsContent>

          <TabsContent value="deployments">
            <DeploymentStatus deployments={deployments} />
          </TabsContent>

          <TabsContent value="alerts">
            <AlertsPanel alerts={alerts} />
          </TabsContent>

          <TabsContent value="logs">
            <Card>
              <CardHeader>
                <CardTitle className="text-card-foreground">System Logs</CardTitle>
                <CardDescription>Real-time system and application logs</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="bg-muted rounded-lg p-4 font-mono text-sm space-y-2 max-h-96 overflow-y-auto">
                  <div className="text-muted-foreground">[2024-01-15 10:30:15] INFO: System health check completed</div>
                  <div className="text-chart-4">[2024-01-15 10:29:45] WARN: Memory usage approaching threshold</div>
                  <div className="text-accent">
                    [2024-01-15 10:29:30] INFO: Deployment v2.1.4 completed successfully
                  </div>
                  <div className="text-muted-foreground">[2024-01-15 10:28:12] INFO: Database backup completed</div>
                  <div className="text-destructive">
                    [2024-01-15 10:27:55] ERROR: Connection timeout to external service
                  </div>
                  <div className="text-muted-foreground">
                    [2024-01-15 10:27:30] INFO: Auto-scaling triggered: +1 instance
                  </div>
                  <div className="text-accent">[2024-01-15 10:26:18] INFO: n8n workflow executed successfully</div>
                  <div className="text-muted-foreground">
                    [2024-01-15 10:25:45] INFO: Open Interpreter task completed
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
