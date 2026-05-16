try:
    from app.workers.celery_app import celery_app
except ImportError:
    class _DummyCeleryApp:
        def task(self, *args, **kwargs):
            def decorator(f):
                return f
            return decorator
        def close(self):
            pass
    celery_app = _DummyCeleryApp()

__all__ = ["celery_app"]
