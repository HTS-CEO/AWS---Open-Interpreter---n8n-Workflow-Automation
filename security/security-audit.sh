#!/bin/bash

# Security Audit Script for DevOps Automation Platform
# Performs comprehensive security checks and generates audit report

set -euo pipefail

# Configuration
AUDIT_DIR="/tmp/security-audit"
REPORT_FILE="$AUDIT_DIR/security-audit-$(date +%Y%m%d-%H%M%S).json"
LOG_FILE="$AUDIT_DIR/audit.log"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Logging function
log() {
    echo "$(date '+%Y-%m-%d %H:%M:%S') - $1" | tee -a "$LOG_FILE"
}

# Create audit directory
mkdir -p "$AUDIT_DIR"

log "Starting security audit..."

# Initialize report
cat > "$REPORT_FILE" << EOF
{
  "audit_timestamp": "$(date -u +%Y-%m-%dT%H:%M:%SZ)",
  "audit_version": "1.0",
  "system_info": {
    "hostname": "$(hostname)",
    "os": "$(uname -s)",
    "kernel": "$(uname -r)"
  },
  "checks": {}
}
EOF

# Function to add check result to report
add_check_result() {
    local check_name="$1"
    local status="$2"
    local details="$3"
    
    # Use jq to update the JSON report
    jq --arg name "$check_name" --arg status "$status" --arg details "$details" \
       '.checks[$name] = {"status": $status, "details": $details, "timestamp": now | strftime("%Y-%m-%dT%H:%M:%SZ")}' \
       "$REPORT_FILE" > "$REPORT_FILE.tmp" && mv "$REPORT_FILE.tmp" "$REPORT_FILE"
}

# Check 1: System Updates
log "Checking system updates..."
if command -v apt &> /dev/null; then
    updates=$(apt list --upgradable 2>/dev/null | wc -l)
    if [ "$updates" -gt 1 ]; then
        add_check_result "system_updates" "warning" "$((updates-1)) updates available"
        echo -e "${YELLOW}WARNING: $((updates-1)) system updates available${NC}"
    else
        add_check_result "system_updates" "pass" "System is up to date"
        echo -e "${GREEN}PASS: System is up to date${NC}"
    fi
elif command -v yum &> /dev/null; then
    updates=$(yum check-update --quiet | wc -l)
    if [ "$updates" -gt 0 ]; then
        add_check_result "system_updates" "warning" "$updates updates available"
        echo -e "${YELLOW}WARNING: $updates system updates available${NC}"
    else
        add_check_result "system_updates" "pass" "System is up to date"
        echo -e "${GREEN}PASS: System is up to date${NC}"
    fi
fi

# Check 2: SSH Configuration
log "Checking SSH configuration..."
ssh_issues=()
if [ -f /etc/ssh/sshd_config ]; then
    # Check for root login
    if grep -q "^PermitRootLogin yes" /etc/ssh/sshd_config; then
        ssh_issues+=("Root login enabled")
    fi
    
    # Check for password authentication
    if grep -q "^PasswordAuthentication yes" /etc/ssh/sshd_config; then
        ssh_issues+=("Password authentication enabled")
    fi
    
    # Check for empty passwords
    if grep -q "^PermitEmptyPasswords yes" /etc/ssh/sshd_config; then
        ssh_issues+=("Empty passwords permitted")
    fi
    
    if [ ${#ssh_issues[@]} -eq 0 ]; then
        add_check_result "ssh_config" "pass" "SSH configuration is secure"
        echo -e "${GREEN}PASS: SSH configuration is secure${NC}"
    else
        add_check_result "ssh_config" "fail" "Issues: $(IFS=', '; echo "${ssh_issues[*]}")"
        echo -e "${RED}FAIL: SSH issues found: $(IFS=', '; echo "${ssh_issues[*]}")${NC}"
    fi
else
    add_check_result "ssh_config" "skip" "SSH config file not found"
    echo -e "${YELLOW}SKIP: SSH config file not found${NC}"
fi

# Check 3: Firewall Status
log "Checking firewall status..."
if command -v ufw &> /dev/null; then
    if ufw status | grep -q "Status: active"; then
        add_check_result "firewall" "pass" "UFW firewall is active"
        echo -e "${GREEN}PASS: UFW firewall is active${NC}"
    else
        add_check_result "firewall" "fail" "UFW firewall is inactive"
        echo -e "${RED}FAIL: UFW firewall is inactive${NC}"
    fi
elif command -v firewall-cmd &> /dev/null; then
    if firewall-cmd --state &> /dev/null; then
        add_check_result "firewall" "pass" "Firewalld is active"
        echo -e "${GREEN}PASS: Firewalld is active${NC}"
    else
        add_check_result "firewall" "fail" "Firewalld is inactive"
        echo -e "${RED}FAIL: Firewalld is inactive${NC}"
    fi
else
    add_check_result "firewall" "warning" "No firewall management tool found"
    echo -e "${YELLOW}WARNING: No firewall management tool found${NC}"
fi

# Check 4: File Permissions
log "Checking critical file permissions..."
permission_issues=()

# Check /etc/passwd
if [ -f /etc/passwd ]; then
    perms=$(stat -c "%a" /etc/passwd)
    if [ "$perms" != "644" ]; then
        permission_issues+=("/etc/passwd has permissions $perms (should be 644)")
    fi
fi

# Check /etc/shadow
if [ -f /etc/shadow ]; then
    perms=$(stat -c "%a" /etc/shadow)
    if [ "$perms" != "640" ] && [ "$perms" != "600" ]; then
        permission_issues+=("/etc/shadow has permissions $perms (should be 640 or 600)")
    fi
fi

# Check for world-writable files in critical directories
world_writable=$(find /etc /usr/bin /usr/sbin -type f -perm -002 2>/dev/null | wc -l)
if [ "$world_writable" -gt 0 ]; then
    permission_issues+=("$world_writable world-writable files found in critical directories")
fi

if [ ${#permission_issues[@]} -eq 0 ]; then
    add_check_result "file_permissions" "pass" "File permissions are secure"
    echo -e "${GREEN}PASS: File permissions are secure${NC}"
else
    add_check_result "file_permissions" "fail" "Issues: $(IFS='; '; echo "${permission_issues[*]}")"
    echo -e "${RED}FAIL: Permission issues found${NC}"
fi

# Check 5: Running Services
log "Checking running services..."
suspicious_services=()
if command -v systemctl &> /dev/null; then
    # Check for potentially suspicious services
    for service in telnet rsh rlogin; do
        if systemctl is-active --quiet "$service" 2>/dev/null; then
            suspicious_services+=("$service")
        fi
    done
fi

if [ ${#suspicious_services[@]} -eq 0 ]; then
    add_check_result "running_services" "pass" "No suspicious services detected"
    echo -e "${GREEN}PASS: No suspicious services detected${NC}"
else
    add_check_result "running_services" "warning" "Suspicious services: $(IFS=', '; echo "${suspicious_services[*]}")"
    echo -e "${YELLOW}WARNING: Suspicious services running: $(IFS=', '; echo "${suspicious_services[*]}")${NC}"
fi

# Check 6: Docker Security (if Docker is installed)
if command -v docker &> /dev/null; then
    log "Checking Docker security..."
    docker_issues=()
    
    # Check if Docker daemon is running as root
    if docker info 2>/dev/null | grep -q "Server Version"; then
        # Check for privileged containers
        privileged_containers=$(docker ps --filter "label=privileged=true" --format "table {{.Names}}" | tail -n +2 | wc -l)
        if [ "$privileged_containers" -gt 0 ]; then
            docker_issues+=("$privileged_containers privileged containers running")
        fi
        
        # Check for containers running as root
        root_containers=$(docker ps --format "table {{.Names}}" | tail -n +2 | while read container; do
            if docker exec "$container" whoami 2>/dev/null | grep -q "^root$"; then
                echo "$container"
            fi
        done | wc -l)
        
        if [ "$root_containers" -gt 0 ]; then
            docker_issues+=("$root_containers containers running as root")
        fi
    fi
    
    if [ ${#docker_issues[@]} -eq 0 ]; then
        add_check_result "docker_security" "pass" "Docker security configuration is acceptable"
        echo -e "${GREEN}PASS: Docker security configuration is acceptable${NC}"
    else
        add_check_result "docker_security" "warning" "Issues: $(IFS='; '; echo "${docker_issues[*]}")"
        echo -e "${YELLOW}WARNING: Docker security issues found${NC}"
    fi
else
    add_check_result "docker_security" "skip" "Docker not installed"
    echo -e "${YELLOW}SKIP: Docker not installed${NC}"
fi

# Check 7: Network Security
log "Checking network security..."
network_issues=()

# Check for open ports
open_ports=$(netstat -tuln 2>/dev/null | grep LISTEN | awk '{print $4}' | cut -d: -f2 | sort -n | uniq)
suspicious_ports=()

for port in $open_ports; do
    case $port in
        22|80|443|3000|5432) ;; # Expected ports
        *) suspicious_ports+=("$port") ;;
    esac
done

if [ ${#suspicious_ports[@]} -gt 0 ]; then
    network_issues+=("Unexpected open ports: $(IFS=', '; echo "${suspicious_ports[*]}")")
fi

if [ ${#network_issues[@]} -eq 0 ]; then
    add_check_result "network_security" "pass" "Network configuration appears secure"
    echo -e "${GREEN}PASS: Network configuration appears secure${NC}"
else
    add_check_result "network_security" "warning" "Issues: $(IFS='; '; echo "${network_issues[*]}")"
    echo -e "${YELLOW}WARNING: Network security issues found${NC}"
fi

# Generate summary
log "Generating audit summary..."
total_checks=$(jq '.checks | length' "$REPORT_FILE")
passed_checks=$(jq '[.checks[] | select(.status == "pass")] | length' "$REPORT_FILE")
failed_checks=$(jq '[.checks[] | select(.status == "fail")] | length' "$REPORT_FILE")
warning_checks=$(jq '[.checks[] | select(.status == "warning")] | length' "$REPORT_FILE")

# Add summary to report
jq --argjson total "$total_checks" --argjson passed "$passed_checks" --argjson failed "$failed_checks" --argjson warnings "$warning_checks" \
   '.summary = {"total_checks": $total, "passed": $passed, "failed": $failed, "warnings": $warnings}' \
   "$REPORT_FILE" > "$REPORT_FILE.tmp" && mv "$REPORT_FILE.tmp" "$REPORT_FILE"

echo ""
echo "=== SECURITY AUDIT SUMMARY ==="
echo "Total Checks: $total_checks"
echo -e "Passed: ${GREEN}$passed_checks${NC}"
echo -e "Failed: ${RED}$failed_checks${NC}"
echo -e "Warnings: ${YELLOW}$warning_checks${NC}"
echo ""
echo "Detailed report saved to: $REPORT_FILE"
echo "Audit log saved to: $LOG_FILE"

log "Security audit completed"

# Exit with appropriate code
if [ "$failed_checks" -gt 0 ]; then
    exit 1
elif [ "$warning_checks" -gt 0 ]; then
    exit 2
else
    exit 0
fi
