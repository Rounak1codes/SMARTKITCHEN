from datetime import datetime, timedelta
from typing import Any, Union, Optional, Tuple, Dict
from jose import jwt
import bcrypt
import hashlib
import hmac
import secrets
import threading
from backend.app.core.config import settings

# ---------------------------------------------------------------------------
# Password Hashing and Constant-Time Verification
# ---------------------------------------------------------------------------

def get_password_hash(password: str) -> str:
    """Generate secure standard Blowfish-based bcrypt hash ($2b$ with cost factor 12)."""
    # Truncate to 72 bytes safely to respect bcrypt specification
    pw_bytes = password.encode("utf-8")[:72]
    salt = bcrypt.gensalt(rounds=12)
    hashed = bcrypt.hashpw(pw_bytes, salt)
    return hashed.decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """
    Verify password against bcrypt or legacy salted SHA-256 using constant-time comparisons
    to prevent timing side-channel attacks.
    """
    if not hashed_password or not plain_password:
        return False

    # Check for Bcrypt hash ($2b$, $2a$, $2y$)
    if hashed_password.startswith(("$2b$", "$2a$", "$2y$")):
        try:
            pw_bytes = plain_password.encode("utf-8")[:72]
            h_bytes = hashed_password.encode("utf-8")
            return bcrypt.checkpw(pw_bytes, h_bytes)
        except Exception:
            return False

    # Check for legacy salted SHA-256 hash (sha256$salt$hash)
    if hashed_password.startswith("sha256$"):
        parts = hashed_password.split("$")
        if len(parts) == 3:
            salt = parts[1]
            expected = parts[2]
            computed = hashlib.sha256((salt + plain_password).encode("utf-8")).hexdigest()
            return hmac.compare_digest(computed, expected)

    # Fallback constant-time comparison for plain legacy/dev data
    return hmac.compare_digest(plain_password, hashed_password)

def needs_rehash(hashed_password: str) -> bool:
    """Determine whether stored hash is legacy and should be upgraded to bcrypt."""
    return not hashed_password.startswith("$2b$")

# ---------------------------------------------------------------------------
# Password Policy Enforcement (OWASP / NIST Guidelines)
# ---------------------------------------------------------------------------

import re

COMMON_WEAK_PASSWORDS = {
    "password", "password123", "admin", "admin123", "manager", "manager123",
    "staff", "staff123", "12345678", "123456789", "qwerty", "qwerty123",
    "kitchen", "kitchen123", "welcome", "welcome123"
}

def validate_password_strength(password: str) -> Tuple[bool, str]:
    """
    Validates password against enterprise complexity rules:
    - Minimum 10 characters
    - At least 1 uppercase letter
    - At least 1 lowercase letter
    - At least 1 number
    - At least 1 special character
    - Not a known weak/common password pattern
    """
    if len(password) < 10:
        return False, "Password must be at least 10 characters long."
    if len(password) > 128:
        return False, "Password must not exceed 128 characters."
    if not any(c.isupper() for c in password):
        return False, "Password must contain at least one uppercase letter (A-Z)."
    if not any(c.islower() for c in password):
        return False, "Password must contain at least one lowercase letter (a-z)."
    if not any(c.isdigit() for c in password):
        return False, "Password must contain at least one numerical digit (0-9)."
    special_chars = set("!@#$%^&*()_+-=[]{}|;:,.<>?~/`'\"\\")
    if not any(c in special_chars for c in password):
        return False, "Password must contain at least one special character (!@#$%^&* etc.)."
    
    # Strip non-alphanumeric to catch variations like Password123!
    simplified = re.sub(r"[^a-zA-Z0-9]", "", password.lower())
    if simplified in COMMON_WEAK_PASSWORDS or password.lower() in COMMON_WEAK_PASSWORDS:
        return False, "Password contains a commonly used, easily guessed phrase. Please choose a stronger phrase."
    return True, ""

# ---------------------------------------------------------------------------
# Brute-Force & Rate Limiting Guard
# ---------------------------------------------------------------------------

class SecurityRateLimiter:
    """
    In-memory rate limiter tracking failed authentication attempts per identifier (email or IP).
    Locks account temporarily after consecutive failures.
    """
    def __init__(self, max_attempts: int = 5, lockout_minutes: int = 15):
        self.max_attempts = max_attempts
        self.lockout_minutes = lockout_minutes
        self._failures: Dict[str, list[datetime]] = {}
        self._lock = threading.Lock()

    def record_failure(self, identifier: str) -> Tuple[int, int]:
        """
        Record a failed attempt.
        Returns (current_failed_count, remaining_attempts).
        """
        key = identifier.lower().strip()
        now = datetime.utcnow()
        cutoff = now - timedelta(minutes=self.lockout_minutes)

        with self._lock:
            history = self._failures.get(key, [])
            # Prune old attempts outside the window
            history = [t for t in history if t > cutoff]
            history.append(now)
            self._failures[key] = history
            count = len(history)
            remaining = max(0, self.max_attempts - count)
            return count, remaining

    def is_locked(self, identifier: str) -> Tuple[bool, int]:
        """
        Check if identifier is locked out.
        Returns (is_locked, remaining_lockout_seconds).
        """
        key = identifier.lower().strip()
        now = datetime.utcnow()
        cutoff = now - timedelta(minutes=self.lockout_minutes)

        with self._lock:
            history = self._failures.get(key, [])
            valid_history = [t for t in history if t > cutoff]
            self._failures[key] = valid_history

            if len(valid_history) >= self.max_attempts:
                oldest_in_window = valid_history[0]
                unlock_time = oldest_in_window + timedelta(minutes=self.lockout_minutes)
                remaining_sec = max(1, int((unlock_time - now).total_seconds()))
                return True, remaining_sec
            return False, 0

    def reset(self, identifier: str):
        """Reset failed attempts on successful authentication."""
        key = identifier.lower().strip()
        with self._lock:
            if key in self._failures:
                del self._failures[key]

rate_limiter = SecurityRateLimiter(max_attempts=5, lockout_minutes=15)

# ---------------------------------------------------------------------------
# Token Blacklist & Session Revocation
# ---------------------------------------------------------------------------

class TokenBlacklist:
    """Tracks revoked JWT access tokens upon logout to prevent token reuse."""
    def __init__(self):
        self._blacklisted: Dict[str, datetime] = {}
        self._lock = threading.Lock()

    def add(self, token: str, expires_at: datetime):
        with self._lock:
            self._blacklisted[token] = expires_at

    def blacklist(self, token: str, expires_at: Optional[datetime] = None):
        """Convenience method to revoke a token with default 24h retention."""
        if expires_at is None:
            expires_at = datetime.utcnow() + timedelta(hours=24)
        self.add(token, expires_at)

    def is_blacklisted(self, token: str) -> bool:
        now = datetime.utcnow()
        with self._lock:
            if token in self._blacklisted:
                if self._blacklisted[token] > now:
                    return True
                # Clean up expired entry
                del self._blacklisted[token]
            return False

token_blacklist = TokenBlacklist()

# ---------------------------------------------------------------------------
# Password Reset Token Management
# ---------------------------------------------------------------------------

class PasswordResetManager:
    """Generates and manages time-limited cryptographically secure password reset tokens."""
    def __init__(self, validity_minutes: int = 15):
        self.validity_minutes = validity_minutes
        self._tokens: Dict[str, Dict[str, Any]] = {}
        self._lock = threading.Lock()

    def create_reset_token(self, email: str) -> str:
        token = secrets.token_urlsafe(36)
        expires_at = datetime.utcnow() + timedelta(minutes=self.validity_minutes)
        with self._lock:
            self._tokens[token] = {
                "email": email.lower().strip(),
                "expires_at": expires_at
            }
        return token

    def verify_and_consume(self, token: str) -> Optional[str]:
        now = datetime.utcnow()
        with self._lock:
            data = self._tokens.get(token)
            if not data:
                return None
            if data["expires_at"] < now:
                del self._tokens[token]
                return None
            email = data["email"]
            del self._tokens[token]
            return email

reset_manager = PasswordResetManager(validity_minutes=15)

# ---------------------------------------------------------------------------
# JWT Access Token Factory
# ---------------------------------------------------------------------------

def create_access_token(
    subject: Union[str, Any],
    role: str,
    email: str = "",
    name: str = "",
    expires_delta: Optional[timedelta] = None,
    remember_me: bool = False
) -> str:
    """Create signed JWT access token with standard cryptographic claims."""
    now = datetime.utcnow()
    if expires_delta:
        expire = now + expires_delta
    elif remember_me:
        expire = now + timedelta(days=30)  # Extended session for 'Remember Me'
    else:
        expire = now + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)

    jti = secrets.token_hex(16)
    to_encode = {
        "sub": str(subject),
        "role": role,
        "email": email,
        "name": name,
        "iat": int(now.timestamp()),
        "exp": expire,
        "jti": jti,
    }
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt
