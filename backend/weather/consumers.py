import asyncio
import json
from channels.generic.websocket import AsyncWebsocketConsumer
from .utils import fetch_weather, fetch_location_name, search_locations


class WeatherConsumer(AsyncWebsocketConsumer):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._refresh_task: asyncio.Task | None = None
        self._lat: float | None = None
        self._lon: float | None = None

    async def connect(self):
        await self.accept()

    async def disconnect(self, close_code):
        if self._refresh_task:
            self._refresh_task.cancel()

    async def receive(self, text_data):
        try:
            data = json.loads(text_data)
        except json.JSONDecodeError:
            return

        msg_type = data.get('type')

        if msg_type == 'subscribe':
            try:
                self._lat = float(data['lat'])
                self._lon = float(data['lon'])
            except (KeyError, ValueError):
                await self._send_error('Invalid coordinates')
                return

            if self._refresh_task and not self._refresh_task.done():
                self._refresh_task.cancel()

            await self._send_weather()
            self._refresh_task = asyncio.create_task(self._refresh_loop())

        elif msg_type == 'search':
            query = data.get('query', '').strip()
            if query:
                await self._handle_search(query)

    async def _send_weather(self):
        try:
            weather = await asyncio.to_thread(fetch_weather, self._lat, self._lon)
            await self.send(json.dumps({'type': 'weather', 'data': weather}))
        except Exception as e:
            await self._send_error(str(e))

    async def _refresh_loop(self):
        while True:
            await asyncio.sleep(300)
            await self._send_weather()

    async def _handle_search(self, query: str):
        try:
            results = await asyncio.to_thread(search_locations, query)
            await self.send(json.dumps({'type': 'search_results', 'data': results}))
        except Exception as e:
            await self._send_error(str(e))

    async def _send_error(self, message: str):
        await self.send(json.dumps({'type': 'error', 'message': message}))
