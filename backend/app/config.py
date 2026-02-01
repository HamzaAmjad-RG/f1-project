from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    app_name: str = "F1 Live Dashboard API"
    openf1_base_url: str = "https://api.openf1.org/v1"
    fastf1_cache_dir: str = "./data/cache"
    cors_origins: list[str] = ["http://localhost:5173", "http://localhost:3000"]

    class Config:
        env_file = ".env"


@lru_cache
def get_settings() -> Settings:
    return Settings()
