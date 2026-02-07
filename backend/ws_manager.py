"""WebSocket manager for real-time event streaming."""

import json
import logging
import asyncio
from typing import List
from fastapi import WebSocket, WebSocketDisconnect

logger = logging.getLogger("synapse.ws")


class ConnectionManager:
    """Manages WebSocket connections for real-time event push."""

    def __init__(self):
        self.active_connections: List[WebSocket] = []

    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
        logger.info(f"WebSocket connected. Active: {len(self.active_connections)}")

    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
        logger.info(f"WebSocket disconnected. Active: {len(self.active_connections)}")

    async def broadcast_event(self, event):
        """Broadcast a new event to all connected clients."""
        message = {
            "type": "new_event",
            "data": event.model_dump() if hasattr(event, 'model_dump') else event,
        }
        # Convert datetime to string for JSON serialization
        msg_str = json.dumps(message, default=str)

        disconnected = []
        for connection in self.active_connections:
            try:
                await connection.send_text(msg_str)
            except Exception:
                disconnected.append(connection)

        for conn in disconnected:
            self.disconnect(conn)

    async def broadcast_json(self, data: dict):
        """Broadcast arbitrary JSON data."""
        msg_str = json.dumps(data, default=str)
        disconnected = []
        for connection in self.active_connections:
            try:
                await connection.send_text(msg_str)
            except Exception:
                disconnected.append(connection)
        for conn in disconnected:
            self.disconnect(conn)


# Global singleton
ws_manager = ConnectionManager()
