import os

# Demo tokens. Replace with secure user tokens for deployment.
TOKENS = {
    os.getenv("USER1_TOKEN", "twiggy-user1-demo-token"): "user1",
    os.getenv("USER2_TOKEN", "twiggy-user2-demo-token"): "user2",
}


def authenticate(token: str):
    user_id = TOKENS.get(token)

    if not user_id:
        raise ValueError("Invalid authentication token")

    return user_id