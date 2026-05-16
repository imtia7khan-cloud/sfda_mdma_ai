try:
    from celery import Celery

    from app.core.config import settings

    celery_app = Celery(
        "sfda_mdma_ai",
        broker=settings.celery_broker_url,
        backend=settings.celery_result_backend,
        include=["app.workers.tasks"],
    )

    celery_app.conf.update(
        task_track_started=True,
        task_serializer="json",
        result_serializer="json",
        accept_content=["json"],
        timezone="UTC",
        enable_utc=True,
        worker_prefetch_multiplier=1,
    )
except ImportError:
    class _DummyCeleryApp:
        def task(self, *args, **kwargs):
            def decorator(f):
                return f
            return decorator
        def close(self):
            pass
    celery_app = _DummyCeleryApp()
