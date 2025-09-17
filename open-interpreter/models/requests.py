"""
Request/Response models for the Open Interpreter service
"""

from typing import Dict, Any, Optional, List
from pydantic import BaseModel, Field
from datetime import datetime

class CodeExecutionRequest(BaseModel):
    code: str = Field(..., description="Code to execute")
    language: Optional[str] = Field(None, description="Programming language")
    context: Optional[Dict[str, Any]] = Field(default_factory=dict, description="Execution context")
    timeout: Optional[int] = Field(300, description="Execution timeout in seconds")

class SystemCommandRequest(BaseModel):
    command: str = Field(..., description="System command to execute")
    parameters: Optional[Dict[str, Any]] = Field(default_factory=dict, description="Command parameters")

class HealthCheckResponse(BaseModel):
    status: str = Field(..., description="Overall health status")
    services: Dict[str, str] = Field(..., description="Individual service statuses")
    timestamp: datetime = Field(..., description="Health check timestamp")

class ExecutionResult(BaseModel):
    execution_id: str
    success: bool
    output: str
    error: Optional[str] = None
    execution_time: float
    timestamp: datetime

class SystemStatus(BaseModel):
    cpu_usage: float
    memory_usage: float
    disk_usage: float
    active_connections: int
    uptime: int
    timestamp: datetime
