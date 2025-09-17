"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CheckCircle, XCircle, Clock, GitBranch, User, Timer } from "lucide-react"

interface Deployment {
  id: number
  version: string
  status: string
  timestamp: string
  duration: string
  author: string
}

interface DeploymentStatusProps {
  deployments: Deployment[]
}

export function DeploymentStatus({ deployments }: DeploymentStatusProps) {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-4 w-4 text-accent" />
      case "failed":
        return <XCircle className="h-4 w-4 text-destructive" />
      case "in-progress":
        return <Clock className="h-4 w-4 text-chart-4" />
      default:
        return <Clock className="h-4 w-4 text-muted-foreground" />
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return <Badge className="bg-accent text-accent-foreground">Completed</Badge>
      case "failed":
        return <Badge className="bg-destructive text-destructive-foreground">Failed</Badge>
      case "in-progress":
        return <Badge className="bg-chart-4 text-white">In Progress</Badge>
      default:
        return <Badge variant="secondary">Unknown</Badge>
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Deployments</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-card-foreground">247</div>
            <p className="text-xs text-muted-foreground">+12 this week</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Success Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-accent">98.4%</div>
            <p className="text-xs text-muted-foreground">Last 30 days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Avg Duration</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-card-foreground">3m 45s</div>
            <p className="text-xs text-muted-foreground">-15s from last week</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-card-foreground">Recent Deployments</CardTitle>
          <CardDescription>Latest deployment history and status</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {deployments.map((deployment) => (
              <div
                key={deployment.id}
                className="flex items-center justify-between p-4 border border-border rounded-lg"
              >
                <div className="flex items-center gap-4">
                  {getStatusIcon(deployment.status)}
                  <div>
                    <div className="flex items-center gap-2">
                      <GitBranch className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium text-card-foreground">{deployment.version}</span>
                      {getStatusBadge(deployment.status)}
                    </div>
                    <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <User className="h-3 w-3" />
                        {deployment.author}
                      </div>
                      <div className="flex items-center gap-1">
                        <Timer className="h-3 w-3" />
                        {deployment.duration}
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {deployment.timestamp}
                      </div>
                    </div>
                  </div>
                </div>
                <Button variant="outline" size="sm">
                  View Details
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-card-foreground">Deployment Pipeline</CardTitle>
          <CardDescription>Current pipeline status and configuration</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 border border-border rounded-lg">
              <div className="flex items-center gap-3">
                <CheckCircle className="h-5 w-5 text-accent" />
                <div>
                  <div className="font-medium text-card-foreground">Build Stage</div>
                  <div className="text-sm text-muted-foreground">Docker image build and testing</div>
                </div>
              </div>
              <Badge className="bg-accent text-accent-foreground">Active</Badge>
            </div>

            <div className="flex items-center justify-between p-3 border border-border rounded-lg">
              <div className="flex items-center gap-3">
                <CheckCircle className="h-5 w-5 text-accent" />
                <div>
                  <div className="font-medium text-card-foreground">Test Stage</div>
                  <div className="text-sm text-muted-foreground">Automated testing and validation</div>
                </div>
              </div>
              <Badge className="bg-accent text-accent-foreground">Active</Badge>
            </div>

            <div className="flex items-center justify-between p-3 border border-border rounded-lg">
              <div className="flex items-center gap-3">
                <CheckCircle className="h-5 w-5 text-accent" />
                <div>
                  <div className="font-medium text-card-foreground">Deploy Stage</div>
                  <div className="text-sm text-muted-foreground">Rolling deployment to production</div>
                </div>
              </div>
              <Badge className="bg-accent text-accent-foreground">Active</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
