"""
AWS Service Integration
Handles AWS operations and system management
"""

import boto3
import asyncio
from typing import Dict, Any, List, Optional
import structlog

from utils.config import settings

logger = structlog.get_logger()

class AWSService:
    def __init__(self):
        self.session = boto3.Session(
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name=settings.AWS_REGION
        )
        
        # Initialize AWS clients
        self.ec2 = self.session.client('ec2')
        self.cloudwatch = self.session.client('cloudwatch')
        self.s3 = self.session.client('s3')
        self.rds = self.session.client('rds')
        self.autoscaling = self.session.client('autoscaling')
        
    async def health_check(self) -> bool:
        """Check AWS connectivity"""
        try:
            # Simple STS call to verify credentials
            sts = self.session.client('sts')
            sts.get_caller_identity()
            return True
        except Exception as e:
            logger.error("AWS health check failed", error=str(e))
            return False
    
    async def execute_system_command(self, command: str, parameters: Dict[str, Any], user_id: str) -> Dict[str, Any]:
        """Execute system management commands"""
        try:
            if command == "scale_instances":
                return await self._scale_instances(parameters)
            elif command == "get_metrics":
                return await self._get_cloudwatch_metrics(parameters)
            elif command == "backup_database":
                return await self._backup_database(parameters)
            elif command == "deploy_update":
                return await self._deploy_update(parameters)
            else:
                raise ValueError(f"Unknown command: {command}")
                
        except Exception as e:
            logger.error("System command execution failed", 
                        command=command, error=str(e), user_id=user_id)
            raise
    
    async def _scale_instances(self, parameters: Dict[str, Any]) -> Dict[str, Any]:
        """Scale EC2 instances via Auto Scaling Group"""
        try:
            asg_name = parameters.get("asg_name", f"{settings.PROJECT_NAME}-asg")
            desired_capacity = parameters.get("desired_capacity")
            min_size = parameters.get("min_size")
            max_size = parameters.get("max_size")
            
            update_params = {
                'AutoScalingGroupName': asg_name
            }
            
            if desired_capacity is not None:
                update_params['DesiredCapacity'] = desired_capacity
            if min_size is not None:
                update_params['MinSize'] = min_size
            if max_size is not None:
                update_params['MaxSize'] = max_size
            
            # Execute scaling operation
            loop = asyncio.get_event_loop()
            response = await loop.run_in_executor(
                None, 
                self.autoscaling.update_auto_scaling_group,
                **update_params
            )
            
            return {
                "success": True,
                "message": f"Auto Scaling Group {asg_name} updated successfully",
                "parameters": update_params
            }
            
        except Exception as e:
            logger.error("Instance scaling failed", error=str(e))
            return {
                "success": False,
                "error": str(e)
            }
    
    async def _get_cloudwatch_metrics(self, parameters: Dict[str, Any]) -> Dict[str, Any]:
        """Retrieve CloudWatch metrics"""
        try:
            metric_name = parameters.get("metric_name", "CPUUtilization")
            namespace = parameters.get("namespace", "AWS/EC2")
            start_time = parameters.get("start_time")
            end_time = parameters.get("end_time")
            period = parameters.get("period", 300)
            
            loop = asyncio.get_event_loop()
            response = await loop.run_in_executor(
                None,
                self.cloudwatch.get_metric_statistics,
                Namespace=namespace,
                MetricName=metric_name,
                StartTime=start_time,
                EndTime=end_time,
                Period=period,
                Statistics=['Average', 'Maximum', 'Minimum']
            )
            
            return {
                "success": True,
                "metrics": response.get("Datapoints", []),
                "metric_name": metric_name,
                "namespace": namespace
            }
            
        except Exception as e:
            logger.error("Failed to get CloudWatch metrics", error=str(e))
            return {
                "success": False,
                "error": str(e)
            }
    
    async def _backup_database(self, parameters: Dict[str, Any]) -> Dict[str, Any]:
        """Create RDS database snapshot"""
        try:
            db_instance_id = parameters.get("db_instance_id", f"{settings.PROJECT_NAME}-db")
            snapshot_id = parameters.get("snapshot_id", f"{db_instance_id}-backup-{int(asyncio.get_event_loop().time())}")
            
            loop = asyncio.get_event_loop()
            response = await loop.run_in_executor(
                None,
                self.rds.create_db_snapshot,
                DBSnapshotIdentifier=snapshot_id,
                DBInstanceIdentifier=db_instance_id
            )
            
            return {
                "success": True,
                "snapshot_id": snapshot_id,
                "status": response["DBSnapshot"]["Status"],
                "message": f"Database backup initiated: {snapshot_id}"
            }
            
        except Exception as e:
            logger.error("Database backup failed", error=str(e))
            return {
                "success": False,
                "error": str(e)
            }
    
    async def _deploy_update(self, parameters: Dict[str, Any]) -> Dict[str, Any]:
        """Deploy application updates"""
        try:
            # This would integrate with your CI/CD pipeline
            # For now, we'll simulate the deployment process
            
            deployment_type = parameters.get("type", "rolling")
            version = parameters.get("version", "latest")
            
            # In a real implementation, this would:
            # 1. Pull new container images
            # 2. Update Auto Scaling Group launch template
            # 3. Perform rolling update of instances
            # 4. Verify deployment health
            
            return {
                "success": True,
                "deployment_type": deployment_type,
                "version": version,
                "message": f"Deployment {version} initiated with {deployment_type} strategy"
            }
            
        except Exception as e:
            logger.error("Deployment failed", error=str(e))
            return {
                "success": False,
                "error": str(e)
            }
    
    async def get_instance_status(self) -> Dict[str, Any]:
        """Get current EC2 instance status"""
        try:
            loop = asyncio.get_event_loop()
            
            # Get instances
            instances_response = await loop.run_in_executor(
                None,
                self.ec2.describe_instances,
                Filters=[
                    {'Name': 'tag:Environment', 'Values': [settings.ENVIRONMENT]},
                    {'Name': 'instance-state-name', 'Values': ['running', 'pending', 'stopping', 'stopped']}
                ]
            )
            
            instances = []
            for reservation in instances_response['Reservations']:
                for instance in reservation['Instances']:
                    instances.append({
                        'instance_id': instance['InstanceId'],
                        'state': instance['State']['Name'],
                        'instance_type': instance['InstanceType'],
                        'launch_time': instance.get('LaunchTime'),
                        'private_ip': instance.get('PrivateIpAddress'),
                        'public_ip': instance.get('PublicIpAddress')
                    })
            
            # Get Auto Scaling Group status
            asg_response = await loop.run_in_executor(
                None,
                self.autoscaling.describe_auto_scaling_groups,
                AutoScalingGroupNames=[f"{settings.PROJECT_NAME}-asg"]
            )
            
            asg_info = {}
            if asg_response['AutoScalingGroups']:
                asg = asg_response['AutoScalingGroups'][0]
                asg_info = {
                    'name': asg['AutoScalingGroupName'],
                    'desired_capacity': asg['DesiredCapacity'],
                    'min_size': asg['MinSize'],
                    'max_size': asg['MaxSize'],
                    'instances_count': len(asg['Instances'])
                }
            
            return {
                'instances': instances,
                'auto_scaling_group': asg_info,
                'total_instances': len(instances)
            }
            
        except Exception as e:
            logger.error("Failed to get instance status", error=str(e))
            raise
