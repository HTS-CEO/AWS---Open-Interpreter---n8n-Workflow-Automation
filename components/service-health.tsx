"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CheckCircle, AlertTriangle, XCircle, Activity, ExternalLink } from "lucide-react"

interface Service {
  name: string
  status: string
  uptime: string
  responseTime: string
}

interface ServiceHealthProps {
  services: Service[]
}

export function ServiceHealth({ services }: ServiceHealthProps) {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case "healthy":
        return <CheckCircle className="h-4 w-4 text-accent" />
      case "warning":
        return <AlertTriangle className="h-4 w-4 text-chart-4" />
      case "error":
        return <XCircle className="h-4 w-4 text-destructive" />
      default:
        return <Activity className="h-4 w-4 text-muted-foreground" />
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "healthy":
        return <Badge className="bg-accent text-accent-foreground">Healthy</Badge>
      case "warning":
        return <Badge className="bg-chart-4 text-white">Warning</Badge>
      case "error":
        return <Badge className="bg-destructive text-destructive-foreground">Error</Badge>
      default:
        return <Badge variant="secondary">Unknown</Badge>
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {services.map((service, index) => (
          <Card key={index}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg text-card-foreground">{service.name}</CardTitle>
                {getStatusIcon(service.status)}
              </div>
              <div className="flex items-center gap-2">{getStatusBadge(service.status)}</div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Uptime</span>
                <span className="font-medium text-card-foreground">{service.uptime}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Response Time</span>
                <span className="font-medium text-card-foreground">{service.responseTime}</span>
              </div>
              <Button variant="outline" size="sm" className="w-full bg-transparent">
                <ExternalLink className="h-4 w-4 mr-2" />
                View Details
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-card-foreground">Service Dependencies</CardTitle>
          <CardDescription>Current status of external dependencies</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 border border-border rounded-lg">
              <div className="flex items-center gap-3">
                <CheckCircle className="h-5 w-5 text-accent" />
                <div>
                  <div className="font-medium text-card-foreground">AWS Services</div>
                  <div className="text-sm text-muted-foreground">EC2, RDS, S3, CloudWatch</div>
                </div>
              </div>
              <Badge className="bg-accent text-accent-foreground">Operational</Badge>
            </div>

            <div className="flex items-center justify-between p-3 border border-border rounded-lg">
              <div className="flex items-center gap-3">
                <CheckCircle className="h-5 w-5 text-accent" />
                <div>
                  <div className="font-medium text-card-foreground">OpenAI API</div>
                  <div className="text-sm text-muted-foreground">GPT-4 Model Access</div>
                </div>
              </div>
              <Badge className="bg-accent text-accent-foreground">Operational</Badge>
            </div>

            <div className="flex items-center justify-between p-3 border border-border rounded-lg">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-5 w-5 text-chart-4" />
                <div>
                  <div className="font-medium text-card-foreground">External Webhooks</div>
                  <div className="text-sm text-muted-foreground">Slack, GitHub Integration</div>
                </div>
              </div>
              <Badge className="bg-chart-4 text-white">Degraded</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
