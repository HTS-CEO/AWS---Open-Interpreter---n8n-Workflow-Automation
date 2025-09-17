# n8n Workflow Documentation

This directory contains pre-configured n8n workflows for the DevOps automation platform. These workflows provide intelligent automation for system monitoring, deployment, backup, and log analysis.

## Available Workflows

### 1. System Monitoring & Alerting (`system-monitoring-workflow.json`)
**Purpose**: Continuous system health monitoring with automated alerting and scaling

**Features**:
- Runs every 5 minutes
- Monitors CPU, memory, and disk usage
- Sends alerts when thresholds are exceeded
- Automatically scales instances based on load
- Integrates with Slack for notifications

**Triggers**:
- Cron schedule (every 5 minutes)

**Actions**:
- System status checks
- Threshold monitoring
- Slack notifications
- Auto-scaling decisions
- Metrics storage

### 2. Database Backup (`database-backup-workflow.json`)
**Purpose**: Automated database backup with retention management

**Features**:
- Runs every 6 hours
- Creates RDS snapshots
- Monitors backup success/failure
- Cleans up old backups (30-day retention)
- Sends status notifications

**Triggers**:
- Cron schedule (every 6 hours)

**Actions**:
- Database snapshot creation
- Backup verification
- Cleanup old snapshots
- Status notifications

### 3. Deployment Pipeline (`deployment-workflow.json`)
**Purpose**: Automated CI/CD pipeline with rolling updates

**Features**:
- Webhook-triggered deployments
- Branch validation (main branch only)
- Rolling updates with health checks
- Build verification
- Deployment notifications

**Triggers**:
- GitHub webhook (push to main branch)

**Actions**:
- Code building
- Rolling service updates
- Health verification
- Success/failure notifications

### 4. Log Analysis (`log-analysis-workflow.json`)
**Purpose**: Intelligent log analysis with AI-powered insights

**Features**:
- Runs every 15 minutes
- Analyzes recent log entries
- Categorizes errors and warnings
- Generates recommendations
- Critical issue alerting

**Triggers**:
- Cron schedule (every 15 minutes)

**Actions**:
- Log file analysis
- Pattern recognition
- AI-powered insights
- Severity assessment
- Critical alerts

## Setup Instructions

### 1. Import Workflows

1. Access n8n at `http://localhost:5678`
2. Login with your configured credentials
3. Go to **Workflows** → **Import from File**
4. Import each JSON file from this directory

### 2. Configure Credentials

Create the following credentials in n8n:

#### System API Auth (HTTP Header Auth)
- **Name**: `system-api-auth`
- **Header Name**: `Authorization`
- **Header Value**: `Bearer YOUR_JWT_TOKEN`

#### Slack Webhook (Generic Credential)
- **Name**: `slack-webhook`
- **URL**: Your Slack webhook URL

### 3. Environment Variables

Ensure these environment variables are set:

\`\`\`bash
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/SLACK/WEBHOOK
PROJECT_NAME=devops-automation
N8N_USER=admin
N8N_PASSWORD=your_secure_password
\`\`\`

### 4. Activate Workflows

1. Open each imported workflow
2. Click **Active** toggle to enable
3. Verify webhook URLs for deployment workflow

## Customization

### Monitoring Thresholds

Edit `system-monitoring-workflow.json`:
\`\`\`json
{
  "leftValue": "={{ $json.cpu_usage }}",
  "rightValue": 80,  // Change this threshold
  "operator": {
    "type": "number",
    "operation": "gt"
  }
}
\`\`\`

### Backup Schedule

Edit `database-backup-workflow.json`:
\`\`\`json
{
  "rule": {
    "interval": [
      {
        "field": "hours",
        "hoursInterval": 6  // Change backup frequency
      }
    ]
  }
}
\`\`\`

### Log Analysis Frequency

Edit `log-analysis-workflow.json`:
\`\`\`json
{
  "rule": {
    "interval": [
      {
        "field": "minutes",
        "minutesInterval": 15  // Change analysis frequency
      }
    ]
  }
}
\`\`\`

## Webhook Configuration

### Deployment Webhook

The deployment workflow uses a webhook trigger. Configure your GitHub repository:

1. Go to **Settings** → **Webhooks**
2. Add webhook URL: `http://your-domain.com/webhook/deployment-webhook`
3. Content type: `application/json`
4. Events: Push events
5. Active: ✓

## Monitoring & Troubleshooting

### Workflow Execution History

1. Go to **Executions** in n8n
2. Filter by workflow name
3. View execution details and logs

### Common Issues

#### Authentication Failures
- Verify JWT tokens are valid
- Check API endpoint accessibility
- Ensure credentials are properly configured

#### Webhook Not Triggering
- Verify webhook URL is accessible
- Check GitHub webhook delivery logs
- Ensure n8n is running and accessible

#### Slack Notifications Not Working
- Verify Slack webhook URL
- Check Slack app permissions
- Test webhook manually

### Performance Optimization

#### Reduce Execution Frequency
- Adjust cron schedules for less frequent execution
- Use conditional logic to skip unnecessary operations

#### Optimize Code Execution
- Reduce timeout values where appropriate
- Minimize data processing in workflows
- Use efficient algorithms in Python code

## Security Considerations

### API Security
- Use strong JWT secrets
- Implement proper authentication
- Restrict API access by IP if possible

### Webhook Security
- Use webhook secrets for GitHub integration
- Validate webhook payloads
- Implement rate limiting

### Credential Management
- Store sensitive data in n8n credentials
- Use environment variables for configuration
- Rotate credentials regularly

## Integration with Other Services

### CloudWatch Integration
- Workflows can query CloudWatch metrics
- Custom metrics can be published
- Alarms can trigger n8n workflows

### AWS Systems Manager
- Execute commands on EC2 instances
- Manage configuration parameters
- Automate maintenance tasks

### External Monitoring Tools
- Send metrics to Datadog, New Relic, etc.
- Integrate with PagerDuty for alerting
- Connect to external log aggregation services
