"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"

interface SystemMetricsChartProps {
  data: {
    cpu: number
    memory: number
    disk: number
    network: number
  }
}

export function SystemMetricsChart({ data }: SystemMetricsChartProps) {
  // Generate sample historical data
  const generateHistoricalData = () => {
    const now = new Date()
    const historicalData = []

    for (let i = 23; i >= 0; i--) {
      const time = new Date(now.getTime() - i * 60 * 60 * 1000)
      historicalData.push({
        time: time.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" }),
        cpu: Math.max(20, Math.min(90, data.cpu + (Math.random() - 0.5) * 30)),
        memory: Math.max(30, Math.min(95, data.memory + (Math.random() - 0.5) * 25)),
        disk: Math.max(20, Math.min(80, data.disk + (Math.random() - 0.5) * 15)),
        network: Math.max(10, Math.min(60, data.network + (Math.random() - 0.5) * 20)),
      })
    }

    return historicalData
  }

  const chartData = generateHistoricalData()

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-card-foreground">System Performance</CardTitle>
        <CardDescription>24-hour performance metrics</CardDescription>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="time" stroke="hsl(var(--muted-foreground))" fontSize={12} />
            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--popover))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "6px",
                color: "hsl(var(--popover-foreground))",
              }}
            />
            <Line type="monotone" dataKey="cpu" stroke="hsl(var(--chart-1))" strokeWidth={2} name="CPU %" />
            <Line type="monotone" dataKey="memory" stroke="hsl(var(--chart-2))" strokeWidth={2} name="Memory %" />
            <Line type="monotone" dataKey="disk" stroke="hsl(var(--chart-3))" strokeWidth={2} name="Disk %" />
            <Line type="monotone" dataKey="network" stroke="hsl(var(--chart-4))" strokeWidth={2} name="Network MB/s" />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
