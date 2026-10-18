from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "sqlite:///./tasks.db"
    secret_key: str = "change-me-in-production-use-openssl-rand"
    access_token_expire_minutes: int = 60 * 24
    algorithm: str = "HS256"


settings = Settings()
