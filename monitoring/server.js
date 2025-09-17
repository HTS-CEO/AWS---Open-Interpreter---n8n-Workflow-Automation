const express = require("express")
const cors = require("cors")
const helmet = require("helmet")
const compression = require("compression")
const morgan = require("morgan")
const { createServer } = require("http")
const { Server } = require("socket.io")
const winston = require("winston")
const cron = require("node-cron")
require("dotenv").config()

const app = express()
const server = createServer(app)
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
})

// Configure logger
const logger = winston.createLogger({
  level: "info",
  format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
  transports: [
    new winston.transports.File({ filename: "/app/logs/error.log", level: "error" }),
    new winston.transports.File({ filename: "/app/logs/combined.log" }),
    new winston.transports.Console({
      format: winston.format.simple(),
    }),
  ],
})

// Middleware
app.use(helmet())
app.use(compression())
app.use(cors())
app.use(express.json())
app.use(morgan("combined", { stream: { write: (message) => logger.info(message.trim()) } }))

// In-memory storage for demo (use Redis/Database in production)
let systemMetrics = {
  cpu: 45,
  memory: 62,
  disk: 38,
  network: 23,
  uptime: "15d 4h 32m",
  activeConnections: 1247,
  totalRequests: 892456,
  errorRate: 0.02,
  timestamp: new Date(),
}

let alerts = [
  {
    id: 1,
    type: "warning",
    title: "High Memory Usage",
    message: "Memory usage has exceeded 80% on production server",
    timestamp: new Date(Date.now() - 2 * 60 * 1000),
    severity: "medium",
  },
  {
    id: 2,
    type: "info",
    title: "Deployment Completed",
    message: "Version 2.1.4 successfully deployed to production",
    timestamp: new Date(Date.now() - 15 * 60 * 1000),
    severity: "low",
  },
]

const services = [
  { name: "Open Interpreter", status: "healthy", uptime: "99.9%", responseTime: "45ms" },
  { name: "n8n Workflows", status: "healthy", uptime: "99.8%", responseTime: "32ms" },
  { name: "PostgreSQL", status: "warning", uptime: "99.5%", responseTime: "78ms" },
  { name: "Redis Cache", status: "healthy", uptime: "100%", responseTime: "12ms" },
]

// Routes
app.get("/health", (req, res) => {
  res.json({
    status: "healthy",
    timestamp: new Date(),
    uptime: process.uptime(),
  })
})

app.get("/api/metrics", (req, res) => {
  res.json(systemMetrics)
})

app.post("/api/metrics", (req, res) => {
  systemMetrics = { ...systemMetrics, ...req.body, timestamp: new Date() }

  // Emit real-time update
  io.emit("metrics-update", systemMetrics)

  logger.info("Metrics updated", systemMetrics)
  res.json({ success: true })
})

app.get("/api/alerts", (req, res) => {
  res.json(alerts)
})

app.post("/api/alerts", (req, res) => {
  const newAlert = {
    id: Date.now(),
    ...req.body,
    timestamp: new Date(),
  }

  alerts.unshift(newAlert)

  // Keep only last 100 alerts
  if (alerts.length > 100) {
    alerts = alerts.slice(0, 100)
  }

  // Emit real-time alert
  io.emit("new-alert", newAlert)

  logger.info("New alert created", newAlert)
  res.json({ success: true, alert: newAlert })
})

app.get("/api/services", (req, res) => {
  res.json(services)
})

app.post("/api/services/:name/status", (req, res) => {
  const serviceName = req.params.name
  const { status, responseTime } = req.body

  const serviceIndex = services.findIndex((s) => s.name === serviceName)
  if (serviceIndex !== -1) {
    services[serviceIndex] = {
      ...services[serviceIndex],
      status,
      responseTime: responseTime || services[serviceIndex].responseTime,
      lastUpdated: new Date(),
    }

    // Emit service status update
    io.emit("service-update", services[serviceIndex])

    logger.info(`Service ${serviceName} status updated to ${status}`)
    res.json({ success: true })
  } else {
    res.status(404).json({ error: "Service not found" })
  }
})

app.post("/api/log-analysis", (req, res) => {
  const analysis = req.body

  // Store log analysis results
  logger.info("Log analysis completed", analysis)

  // Create alert if high severity
  if (analysis.summary && analysis.summary.severity === "high") {
    const alert = {
      id: Date.now(),
      type: "error",
      title: "Critical Issues Detected",
      message: `Log analysis found ${analysis.summary.total_errors} errors and ${analysis.summary.total_warnings} warnings`,
      timestamp: new Date(),
      severity: "high",
    }

    alerts.unshift(alert)
    io.emit("new-alert", alert)
  }

  res.json({ success: true })
})

app.get("/api/backups", (req, res) => {
  // Mock backup data
  const backups = [
    {
      id: "backup-001",
      timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000),
      status: "completed",
      size: "2.3 GB",
    },
    {
      id: "backup-002",
      timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000),
      status: "completed",
      size: "2.1 GB",
    },
  ]

  res.json(backups)
})

app.post("/api/backups", (req, res) => {
  const backup = req.body

  logger.info("Backup completed", backup)

  // Create success alert
  const alert = {
    id: Date.now(),
    type: "info",
    title: "Backup Completed",
    message: `Database backup ${backup.backup_id} completed successfully`,
    timestamp: new Date(),
    severity: "low",
  }

  alerts.unshift(alert)
  io.emit("new-alert", alert)

  res.json({ success: true })
})

// WebSocket connection handling
io.on("connection", (socket) => {
  logger.info("Client connected", { socketId: socket.id })

  // Send current data to new client
  socket.emit("metrics-update", systemMetrics)
  socket.emit("alerts-update", alerts)
  socket.emit("services-update", services)

  socket.on("disconnect", () => {
    logger.info("Client disconnected", { socketId: socket.id })
  })
})

// Simulate real-time metrics updates
cron.schedule("*/30 * * * * *", () => {
  // Update metrics with some randomization
  systemMetrics = {
    ...systemMetrics,
    cpu: Math.max(20, Math.min(90, systemMetrics.cpu + (Math.random() - 0.5) * 10)),
    memory: Math.max(30, Math.min(95, systemMetrics.memory + (Math.random() - 0.5) * 8)),
    disk: Math.max(20, Math.min(80, systemMetrics.disk + (Math.random() - 0.5) * 5)),
    network: Math.max(10, Math.min(60, systemMetrics.network + (Math.random() - 0.5) * 15)),
    activeConnections: Math.max(
      800,
      Math.min(2000, systemMetrics.activeConnections + Math.floor((Math.random() - 0.5) * 100)),
    ),
    totalRequests: systemMetrics.totalRequests + Math.floor(Math.random() * 50),
    timestamp: new Date(),
  }

  // Emit update to all connected clients
  io.emit("metrics-update", systemMetrics)
})

// Error handling
app.use((err, req, res, next) => {
  logger.error("Unhandled error", err)
  res.status(500).json({ error: "Internal server error" })
})

const PORT = process.env.PORT || 3000
server.listen(PORT, "0.0.0.0", () => {
  logger.info(`Monitoring dashboard server running on port ${PORT}`)
})

module.exports = app
