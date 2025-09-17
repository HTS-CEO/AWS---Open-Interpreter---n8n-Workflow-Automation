"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { CheckCircle, AlertTriangle, XCircle, Info, Clock, X } from "lucide-react"

interface AlertItem {
  id: number
  type: string
  title: string
  message: string
  timestamp: string
  severity: string
}

interface AlertsPanelProps {
  alerts: AlertItem[]
}

export function AlertsPanel({ alerts }: AlertsPanelProps) {
  const getAlertIcon = (type: string) => {
    switch (type) {
      case "error":
        return <XCircle className="h-4 w-4" />
      case "warning":
        return <AlertTriangle className="h-4 w-4" />
      case "info":
        return <Info className="h-4 w-4" />
      case "success":
        return <CheckCircle className="h-4 w-4" />
      default:
        return <Info className="h-4 w-4" />
    }
  }

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case "high":
        return <Badge className="bg-destructive text-destructive-foreground">High</Badge>
      case "medium":
        return <Badge className="bg-chart-4 text-white">Medium</Badge>
      case "low":
        return <Badge className="bg-accent text-accent-foreground">Low</Badge>
      default:
        return <Badge variant="secondary">Unknown</Badge>
    }
  }

  const getAlertBorderColor = (type: string) => {
    switch (type) {
      case "error":
        return "border-destructive"
      case "warning":
        return "border-chart-4"
      case "info":
        return "border-primary"
      case "success":
        return "border-accent"
      default:
        return "border-border"
    }
  }

  const getAlertTextColor = (type: string) => {
    switch (type) {
      case "error":
        return "text-destructive"
      case "warning":
        return "text-chart-4"
      case "info":
        return "text-primary"
      case "success":
        return "text-accent"
      default:
        return "text-muted-foreground"
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Critical Alerts</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">3</div>
            <p className="text-xs text-muted-foreground">Requires immediate attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Warnings</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-4">7</div>
            <p className="text-xs text-muted-foreground">Monitor closely</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Info</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">12</div>
            <p className="text-xs text-muted-foreground">Informational updates</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Resolved</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-accent">45</div>
            <p className="text-xs text-muted-foreground">Last 24 hours</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-card-foreground">Active Alerts</CardTitle>
              <CardDescription>Current system alerts requiring attention</CardDescription>
            </div>
            <Button variant="outline" size="sm">
              Mark All Read
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {alerts.map((alert) => (
              <Alert key={alert.id} className={`${getAlertBorderColor(alert.type)}`}>
                <div className={getAlertTextColor(alert.type)}>{getAlertIcon(alert.type)}</div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <AlertTitle className="text-card-foreground">{alert.title}</AlertTitle>
                    <div className="flex items-center gap-2">
                      {getSeverityBadge(alert.severity)}
                      <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  <AlertDescription className="text-muted-foreground">{alert.message}</AlertDescription>
                  <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {alert.timestamp}
                  </div>
                </div>
              </Alert>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-card-foreground">Alert Configuration</CardTitle>
          <CardDescription>Manage alert thresholds and notification settings</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 border border-border rounded-lg">
              <div>
                <div className="font-medium text-card-foreground">CPU Usage Threshold</div>
                <div className="text-sm text-muted-foreground">Alert when CPU usage exceeds 80%</div>
              </div>
              <Button variant="outline" size="sm">
                Configure
              </Button>
            </div>

            <div className="flex items-center justify-between p-3 border border-border rounded-lg">
              <div>
                <div className="font-medium text-card-foreground">Memory Usage Threshold</div>
                <div className="text-sm text-muted-foreground">Alert when memory usage exceeds 85%</div>
              </div>
              <Button variant="outline" size="sm">
                Configure
              </Button>
            </div>

            <div className="flex items-center justify-between p-3 border border-border rounded-lg">
              <div>
                <div className="font-medium text-card-foreground">Deployment Failures</div>
                <div className="text-sm text-muted-foreground">Immediate notification on deployment failures</div>
              </div>
              <Button variant="outline" size="sm">
                Configure
              </Button>
            </div>

            <div className="flex items-center justify-between p-3 border border-border rounded-lg">
              <div>
                <div className="font-medium text-card-foreground">Service Health Checks</div>
                <div className="text-sm text-muted-foreground">Alert when services become unhealthy</div>
              </div>
              <Button variant="outline" size="sm">
                Configure
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
