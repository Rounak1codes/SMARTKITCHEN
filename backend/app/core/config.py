import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "KitchenIQ — Smart Kitchen Inventory Management System"
    API_V1_STR: str = "/api/v1"
    SECRET_KEY: str = os.getenv("SECRET_KEY", "kitcheniq-super-secret-jwt-key-bmsitm-csbs-2026-2027")
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24 * 7  # 7 days for demo ease
    
    # Database
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./kitcheniq.db")
    
    # Institution Info
    INSTITUTION_NAME: str = "BMSIT&M Hostel & Dining Complex"
    DEPARTMENT: str = "Dept. of Computer Science and Business Systems (CSBS)"
    ACADEMIC_YEAR: str = "2026-27"
    
    # Default operational parameters
    DEFAULT_LEAD_TIME_DAYS: int = 2
    EXPIRY_ALERT_DAYS: int = 7
    EXPIRY_CRITICAL_DAYS: int = 3
    
    model_config = {"case_sensitive": True}

settings = Settings()
