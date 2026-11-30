import threading
import time
from collections import defaultdict, deque
from functools import wraps
from flask import current_app, g, jsonify, request


class InMemoryRateLimiter:
    """Thread-safe sliding-window rate limiter for auth and AI endpoints."""

    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()

    def check(self, key: str, limit: int, window_seconds: int) -> tuple[bool, int]:
        now = time.time()
        cutoff = now - window_seconds
        with self._lock:
            bucket = self._hits[key]
            while bucket and bucket[0] < cutoff:
                bucket.popleft()
            if len(bucket) >= limit:
                retry_after = max(1, int(bucket[0] + window_seconds - now))
                return False, retry_after
            bucket.append(now)
            return True, 0


rate_limiter = InMemoryRateLimiter()


def rate_limit(scope: str, limit: int, window_seconds: int):
    """Apply sliding-window rate limiting per user or IP address."""

    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            if not current_app.config.get("RATE_LIMIT_ENABLED", True):
                return fn(*args, **kwargs)

            user_id = getattr(g, "user_id", None)
            actor = user_id or (request.headers.get("X-Forwarded-For", "").split(",")[0].strip() or request.remote_addr or "unknown")
            key = f"{scope}:{actor}"
            allowed, retry_after = rate_limiter.check(key, limit, window_seconds)
            if not allowed:
                response = jsonify({
                    "error": "Too many requests. Please wait a moment and try again.",
                    "retry_after_seconds": retry_after,
                })
                response.status_code = 429
                response.headers["Retry-After"] = str(retry_after)
                return response
            return fn(*args, **kwargs)

        return wrapper

    return decorator
