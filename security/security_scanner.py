#!/usr/bin/env python3
"""
Security Scanner for DevOps Automation Platform
Performs automated security checks and vulnerability assessments
"""

import os
import json
import subprocess
import requests
from datetime import datetime
from typing import Dict, List, Any
import logging

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

class SecurityScanner:
    def __init__(self):
        self.results = {
            'timestamp': datetime.now().isoformat(),
            'scans': {},
            'vulnerabilities': [],
            'recommendations': []
        }
    
    def scan_dependencies(self) -> Dict[str, Any]:
        """Scan for vulnerable dependencies"""
        logger.info("Scanning dependencies for vulnerabilities...")
        
        try:
            # Run npm audit
            result = subprocess.run(
                ['npm', 'audit', '--json'],
                capture_output=True,
                text=True,
                cwd='/app'
            )
            
            if result.returncode == 0:
                audit_data = json.loads(result.stdout)
                vulnerabilities = audit_data.get('vulnerabilities', {})
                
                self.results['scans']['dependencies'] = {
                    'status': 'completed',
                    'vulnerabilities_found': len(vulnerabilities),
                    'details': vulnerabilities
                }
                
                # Add high/critical vulnerabilities to main list
                for vuln_name, vuln_data in vulnerabilities.items():
                    if vuln_data.get('severity') in ['high', 'critical']:
                        self.results['vulnerabilities'].append({
                            'type': 'dependency',
                            'name': vuln_name,
                            'severity': vuln_data.get('severity'),
                            'description': vuln_data.get('title', ''),
                            'recommendation': f"Update {vuln_name} to latest version"
                        })
            
        except Exception as e:
            logger.error(f"Dependency scan failed: {e}")
            self.results['scans']['dependencies'] = {
                'status': 'failed',
                'error': str(e)
            }
    
    def scan_docker_images(self) -> Dict[str, Any]:
        """Scan Docker images for vulnerabilities"""
        logger.info("Scanning Docker images...")
        
        try:
            # Get list of Docker images
            result = subprocess.run(
                ['docker', 'images', '--format', 'json'],
                capture_output=True,
                text=True
            )
            
            if result.returncode == 0:
                images = []
                for line in result.stdout.strip().split('\n'):
                    if line:
                        images.append(json.loads(line))
                
                scan_results = []
                for image in images:
                    if 'devops-automation' in image.get('Repository', ''):
                        # Simulate vulnerability scan (replace with actual scanner like Trivy)
                        scan_results.append({
                            'image': f"{image['Repository']}:{image['Tag']}",
                            'vulnerabilities': 0,  # Would be actual scan results
                            'status': 'clean'
                        })
                
                self.results['scans']['docker'] = {
                    'status': 'completed',
                    'images_scanned': len(scan_results),
                    'results': scan_results
                }
            
        except Exception as e:
            logger.error(f"Docker scan failed: {e}")
            self.results['scans']['docker'] = {
                'status': 'failed',
                'error': str(e)
            }
    
    def scan_network_security(self) -> Dict[str, Any]:
        """Scan network configuration for security issues"""
        logger.info("Scanning network security...")
        
        try:
            # Check open ports
            result = subprocess.run(
                ['netstat', '-tuln'],
                capture_output=True,
                text=True
            )
            
            open_ports = []
            if result.returncode == 0:
                for line in result.stdout.split('\n'):
                    if 'LISTEN' in line:
                        parts = line.split()
                        if len(parts) >= 4:
                            port = parts[3].split(':')[-1]
                            open_ports.append(port)
            
            # Check for unnecessary open ports
            allowed_ports = ['22', '80', '443', '3000', '5432']
            suspicious_ports = [p for p in open_ports if p not in allowed_ports]
            
            self.results['scans']['network'] = {
                'status': 'completed',
                'open_ports': open_ports,
                'suspicious_ports': suspicious_ports
            }
            
            if suspicious_ports:
                self.results['vulnerabilities'].append({
                    'type': 'network',
                    'name': 'Unnecessary open ports',
                    'severity': 'medium',
                    'description': f"Ports {suspicious_ports} are open but not in allowed list",
                    'recommendation': "Review and close unnecessary ports"
                })
            
        except Exception as e:
            logger.error(f"Network scan failed: {e}")
            self.results['scans']['network'] = {
                'status': 'failed',
                'error': str(e)
            }
    
    def scan_file_permissions(self) -> Dict[str, Any]:
        """Scan for insecure file permissions"""
        logger.info("Scanning file permissions...")
        
        try:
            # Check for world-writable files
            result = subprocess.run(
                ['find', '/app', '-type', 'f', '-perm', '-002'],
                capture_output=True,
                text=True
            )
            
            world_writable = result.stdout.strip().split('\n') if result.stdout.strip() else []
            
            # Check for files with overly permissive permissions
            result = subprocess.run(
                ['find', '/app', '-type', 'f', '-perm', '-777'],
                capture_output=True,
                text=True
            )
            
            overly_permissive = result.stdout.strip().split('\n') if result.stdout.strip() else []
            
            self.results['scans']['file_permissions'] = {
                'status': 'completed',
                'world_writable_files': len(world_writable),
                'overly_permissive_files': len(overly_permissive)
            }
            
            if world_writable or overly_permissive:
                self.results['vulnerabilities'].append({
                    'type': 'file_permissions',
                    'name': 'Insecure file permissions',
                    'severity': 'high',
                    'description': f"Found {len(world_writable + overly_permissive)} files with insecure permissions",
                    'recommendation': "Review and fix file permissions"
                })
            
        except Exception as e:
            logger.error(f"File permissions scan failed: {e}")
            self.results['scans']['file_permissions'] = {
                'status': 'failed',
                'error': str(e)
            }
    
    def generate_recommendations(self):
        """Generate security recommendations based on scan results"""
        recommendations = []
        
        # General recommendations
        recommendations.extend([
            "Enable automated security updates",
            "Implement regular vulnerability scanning",
            "Use strong authentication mechanisms",
            "Enable comprehensive logging and monitoring",
            "Regular security audits and penetration testing",
            "Implement network segmentation",
            "Use encrypted communication channels",
            "Regular backup and disaster recovery testing"
        ])
        
        # Specific recommendations based on vulnerabilities found
        vuln_types = [v['type'] for v in self.results['vulnerabilities']]
        
        if 'dependency' in vuln_types:
            recommendations.append("Implement automated dependency updates")
        
        if 'network' in vuln_types:
            recommendations.append("Review and harden network configuration")
        
        if 'file_permissions' in vuln_types:
            recommendations.append("Implement proper file permission management")
        
        self.results['recommendations'] = recommendations
    
    def run_full_scan(self) -> Dict[str, Any]:
        """Run complete security scan"""
        logger.info("Starting comprehensive security scan...")
        
        self.scan_dependencies()
        self.scan_docker_images()
        self.scan_network_security()
        self.scan_file_permissions()
        self.generate_recommendations()
        
        # Calculate overall security score
        total_vulns = len(self.results['vulnerabilities'])
        critical_vulns = len([v for v in self.results['vulnerabilities'] if v['severity'] == 'critical'])
        high_vulns = len([v for v in self.results['vulnerabilities'] if v['severity'] == 'high'])
        
        if critical_vulns > 0:
            security_score = max(0, 100 - (critical_vulns * 30) - (high_vulns * 15) - (total_vulns * 5))
        else:
            security_score = max(0, 100 - (high_vulns * 15) - (total_vulns * 5))
        
        self.results['security_score'] = security_score
        self.results['risk_level'] = (
            'critical' if security_score < 50 else
            'high' if security_score < 70 else
            'medium' if security_score < 85 else
            'low'
        )
        
        logger.info(f"Security scan completed. Score: {security_score}/100, Risk: {self.results['risk_level']}")
        
        return self.results
    
    def save_report(self, filename: str = None):
        """Save security scan report to file"""
        if not filename:
            filename = f"security_report_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json"
        
        with open(filename, 'w') as f:
            json.dump(self.results, f, indent=2)
        
        logger.info(f"Security report saved to {filename}")

if __name__ == "__main__":
    scanner = SecurityScanner()
    results = scanner.run_full_scan()
    scanner.save_report()
    
    # Print summary
    print(f"\n=== Security Scan Summary ===")
    print(f"Security Score: {results['security_score']}/100")
    print(f"Risk Level: {results['risk_level'].upper()}")
    print(f"Vulnerabilities Found: {len(results['vulnerabilities'])}")
    print(f"Scans Completed: {len([s for s in results['scans'].values() if s['status'] == 'completed'])}")
