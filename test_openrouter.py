import asyncio
import httpx
from app.core.config import settings

async def test_openrouter_direct():
    try:
        url = 'https://openrouter.ai/api/v1/chat/completions'
        payload = {
            'model': settings.openrouter_model,
            'messages': [{'role': 'user', 'content': 'Test message'}],
        }
        headers = {
            'Authorization': f'Bearer {settings.openrouter_api_key}',
            'HTTP-Referer': settings.openrouter_site_url or '',
            'X-Title': settings.openrouter_app_name,
        }
        print(f'Testing with model: {settings.openrouter_model}')
        print(f'API Key: {settings.openrouter_api_key[:20]}...')
        async with httpx.AsyncClient(timeout=60) as client:
            response = await client.post(url, json=payload, headers=headers)
            print(f'Status: {response.status_code}')
            if response.status_code == 200:
                data = response.json()
                print('Success! Response received')
                print(f'Model: {data.get("model")}')
            else:
                print(f'Error Response: {response.text[:500]}')
    except Exception as e:
        print(f'Exception: {type(e).__name__}: {e}')

asyncio.run(test_openrouter_direct())
