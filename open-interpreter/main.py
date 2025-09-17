"""
Open Interpreter Integration Service
Provides AI-powered code execution and system management capabilities
"""

import os
import asyncio
import logging
from contextlib import asynccontextmanager
from typing import Dict, Any, List, Optional

from fastapi import FastAPI, HTTPException, Depends, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
import uvicorn
import structlog

from interpreter import interpreter
from services.aws_service import AWSService
from services.database_service import DatabaseService
from services.monitoring_service import MonitoringService
from services.security_service import SecurityService
from models.requests import (
    CodeExecutionRequest,
    SystemCommandRequest,
    HealthCheckResponse
)
from utils.logger import setup_logging
from utils.config import settings

# Setup structured logging
setup_logging()
logger = structlog.get_logger()

# Global services
aws_service = None
db_service = None
monitoring_service = None
security_service = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan management"""
    global aws_service, db_service, monitoring_service, security_service
    
    logger.info("Starting Open Interpreter Service")
    
    # Initialize services
    aws_service = AWSService()
    db_service = DatabaseService()
    monitoring_service = MonitoringService()
    security_service = SecurityService()
    
    # Configure Open Interpreter
    interpreter.auto_run = False
    interpreter.safe_mode = "ask"  # Always ask before running code
    interpreter.model = settings.OPENAI_MODEL
    interpreter.api_key = settings.OPENAI_API_KEY
    interpreter.max_output = 10000
    interpreter.conversation_history = True
    
    # Initialize database
    await db_service.initialize()
    
    logger.info("Open Interpreter Service started successfully")
    
    yield
    
    # Cleanup
    logger.info("Shutting down Open Interpreter Service")
    await db_service.close()

# Create FastAPI app
app = FastAPI(
    title="Open Interpreter Integration Service",
    description="AI-powered code execution and system management",
    version="1.0.0",
    lifespan=lifespan
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Security
security = HTTPBearer()

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Validate JWT token and get current user"""
    try:
        payload = security_service.verify_token(credentials.credentials)
        return payload
    except Exception as e:
        logger.error("Authentication failed", error=str(e))
        raise HTTPException(status_code=401, detail="Invalid authentication credentials")

@app.get("/health", response_model=HealthCheckResponse)
async def health_check():
    """Health check endpoint"""
    try:
        # Check database connection
        db_healthy = await db_service.health_check()
        
        # Check AWS connectivity
        aws_healthy = await aws_service.health_check()
        
        # Check interpreter status
        interpreter_healthy = True  # Open Interpreter doesn't have a built-in health check
        
        overall_status = "healthy" if all([db_healthy, aws_healthy, interpreter_healthy]) else "unhealthy"
        
        return HealthCheckResponse(
            status=overall_status,
            services={
                "database": "healthy" if db_healthy else "unhealthy",
                "aws": "healthy" if aws_healthy else "unhealthy",
                "interpreter": "healthy" if interpreter_healthy else "unhealthy"
            },
            timestamp=monitoring_service.get_current_timestamp()
        )
    except Exception as e:
        logger.error("Health check failed", error=str(e))
        raise HTTPException(status_code=500, detail="Health check failed")

@app.post("/api/execute")
async def execute_code(
    request: CodeExecutionRequest,
    background_tasks: BackgroundTasks,
    current_user: Dict = Depends(get_current_user)
):
    """Execute code using Open Interpreter"""
    try:
        logger.info("Code execution requested", 
                   user_id=current_user.get("user_id"),
                   language=request.language)
        
        # Security check
        if not security_service.is_code_safe(request.code):
            raise HTTPException(status_code=400, detail="Code contains potentially dangerous operations")
        
        # Log the request
        execution_id = await db_service.log_execution_request(
            user_id=current_user.get("user_id"),
            code=request.code,
            language=request.language,
            context=request.context
        )
        
        # Execute code with timeout
        result = await asyncio.wait_for(
            _execute_code_safely(request.code, request.context),
            timeout=request.timeout or 300
        )
        
        # Log the result
        await db_service.log_execution_result(execution_id, result)
        
        # Update metrics
        background_tasks.add_task(
            monitoring_service.record_execution_metrics,
            execution_id,
            result.get("success", False),
            result.get("execution_time", 0)
        )
        
        return {
            "execution_id": execution_id,
            "success": result.get("success", False),
            "output": result.get("output", ""),
            "error": result.get("error"),
            "execution_time": result.get("execution_time", 0)
        }
        
    except asyncio.TimeoutError:
        logger.error("Code execution timeout", execution_id=execution_id)
        raise HTTPException(status_code=408, detail="Code execution timeout")
    except Exception as e:
        logger.error("Code execution failed", error=str(e))
        raise HTTPException(status_code=500, detail=f"Execution failed: {str(e)}")

@app.post("/api/system/command")
async def execute_system_command(
    request: SystemCommandRequest,
    current_user: Dict = Depends(get_current_user)
):
    """Execute system management commands"""
    try:
        logger.info("System command requested",
                   user_id=current_user.get("user_id"),
                   command=request.command)
        
        # Check permissions
        if not security_service.has_system_permission(current_user, request.command):
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        
        # Execute system command
        result = await aws_service.execute_system_command(
            command=request.command,
            parameters=request.parameters,
            user_id=current_user.get("user_id")
        )
        
        return result
        
    except Exception as e:
        logger.error("System command failed", error=str(e))
        raise HTTPException(status_code=500, detail=f"System command failed: {str(e)}")

@app.get("/api/system/status")
async def get_system_status(current_user: Dict = Depends(get_current_user)):
    """Get comprehensive system status"""
    try:
        status = await monitoring_service.get_system_status()
        return status
    except Exception as e:
        logger.error("Failed to get system status", error=str(e))
        raise HTTPException(status_code=500, detail="Failed to get system status")

@app.get("/api/executions/history")
async def get_execution_history(
    limit: int = 50,
    offset: int = 0,
    current_user: Dict = Depends(get_current_user)
):
    """Get execution history for the current user"""
    try:
        history = await db_service.get_execution_history(
            user_id=current_user.get("user_id"),
            limit=limit,
            offset=offset
        )
        return history
    except Exception as e:
        logger.error("Failed to get execution history", error=str(e))
        raise HTTPException(status_code=500, detail="Failed to get execution history")

@app.websocket("/ws/interpreter")
async def websocket_interpreter(websocket, current_user: Dict = Depends(get_current_user)):
    """WebSocket endpoint for real-time interpreter interaction"""
    await websocket.accept()
    
    try:
        while True:
            # Receive message from client
            data = await websocket.receive_json()
            
            # Process the request
            if data.get("type") == "execute":
                result = await _execute_code_safely(
                    data.get("code", ""),
                    data.get("context", {})
                )
                await websocket.send_json({
                    "type": "result",
                    "data": result
                })
            elif data.get("type") == "status":
                status = await monitoring_service.get_system_status()
                await websocket.send_json({
                    "type": "status",
                    "data": status
                })
                
    except Exception as e:
        logger.error("WebSocket error", error=str(e))
        await websocket.close()

async def _execute_code_safely(code: str, context: Dict[str, Any]) -> Dict[str, Any]:
    """Safely execute code using Open Interpreter"""
    import time
    start_time = time.time()
    
    try:
        # Set context if provided
        if context:
            interpreter.system_message = f"Context: {context}"
        
        # Execute the code
        messages = interpreter.chat(code, display=False, stream=False)
        
        # Extract result
        output = ""
        for message in messages:
            if message.get("type") == "message" and message.get("role") == "assistant":
                output += message.get("content", "")
            elif message.get("type") == "code" and message.get("format") == "output":
                output += message.get("content", "")
        
        execution_time = time.time() - start_time
        
        return {
            "success": True,
            "output": output,
            "execution_time": execution_time,
            "messages": messages
        }
        
    except Exception as e:
        execution_time = time.time() - start_time
        logger.error("Code execution error", error=str(e))
        
        return {
            "success": False,
            "output": "",
            "error": str(e),
            "execution_time": execution_time
        }

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8001,
        reload=settings.DEBUG,
        log_config=None  # Use our custom logging
    )
