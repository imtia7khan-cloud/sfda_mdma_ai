import asyncio
import httpx
from app.core.config import settings

async def test_model(model_name):
    try:
        url = 'https://openrouter.ai/api/v1/chat/completions'
        payload = {
            'model': model_name,
            'messages': [{'role': 'user', 'content': 'Test'}],
        }
        headers = {
            'Authorization': f'Bearer {settings.openrouter_api_key}',
            'HTTP-Referer': settings.openrouter_site_url or '',
            'X-Title': settings.openrouter_app_name,
        }
        async with httpx.AsyncClient(timeout=30) as client:
            response = await client.post(url, json=payload, headers=headers)
            return response.status_code, response.text[:200]
    except Exception as e:
        return None, str(e)

async def find_working_model():
    free_models = [
        'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free',
        'poolside/laguna-xs.2:free',
        'poolside/laguna-m.1:free',
        'nvidia/nemotron-3-super-120b-a12b:free',
        'minimax/minimax-m2.5:free',
    ]
    
    for model in free_models:
        print(f'Testing: {model}')
        status, resp = await test_model(model)
        if status == 200:
            print(f'  ✓ WORKS!')
            return model
        else:
            print(f'  ✗ Status: {status}')
    
    return None

result = asyncio.run(find_working_model())
if result:
    print(f'\nBest working model: {result}')
else:
    print('No free models currently working')
