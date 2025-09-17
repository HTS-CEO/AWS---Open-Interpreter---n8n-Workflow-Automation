#!/bin/bash

# Start script for Open Interpreter service

echo "Starting Open Interpreter Service..."

# Wait for dependencies
echo "Waiting for dependencies..."
sleep 10

# Run database migrations if needed
echo "Running database migrations..."
python -c "
from services.database_service import DatabaseService
import asyncio

async def migrate():
    db = DatabaseService()
    await db.initialize()
    await db.close()

asyncio.run(migrate())
"

# Start the application
echo "Starting FastAPI application..."
exec python main.py
