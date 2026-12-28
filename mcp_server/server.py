import requests
import os
from mcp.server.fastmcp import FastMCP
from auth import authenticate

BACKEND = os.getenv(
    "BACKEND_URL",
    "http://127.0.0.1:8002"
)

mcp = FastMCP("Twiggy Genie")


def api_get(path, params=None):
    response = requests.get(
        BACKEND + path,
        params=params,
        timeout=15
    )
    response.raise_for_status()
    return response.json()


def api_post(path, data):
    response = requests.post(
        BACKEND + path,
        json=data,
        timeout=15
    )
    response.raise_for_status()
    return response.json()


def get_user(token):
    return authenticate(token)


# 1. Search restaurants
@mcp.tool()
def search_restaurants(
    token: str,
    query: str = "",
    city: str = "",
    cuisine: str = "",
    min_rating: float = 0,
    price_band: int = 0
):
    """Search restaurants using name, city, cuisine, rating and price."""

    get_user(token)

    return api_get(
        "/restaurants/search",
        {
            "q": query,
            "city": city,
            "cuisine": cuisine,
            "min_rating": min_rating,
            "price_band": price_band
        }
    )


# 2. Get restaurant menu
@mcp.tool()
def get_menu(token: str, restaurant_id: str):
    """Get all dishes available at a restaurant."""

    get_user(token)

    return api_get(
        f"/restaurants/{restaurant_id}/menu"
    )


# 3. Add to cart
@mcp.tool()
def add_to_cart(
    token: str,
    dish_id: str,
    quantity: int = 1
):
    """Add a dish to the authenticated user's cart."""

    user_id = get_user(token)

    if quantity < 1:
        raise ValueError("Quantity must be at least 1")

    return api_post(
        "/cart/add",
        {
            "user_id": user_id,
            "dish_id": dish_id,
            "quantity": quantity
        }
    )


# 4. View cart
@mcp.tool()
def view_cart(token: str):
    """View the authenticated user's cart and total."""

    user_id = get_user(token)

    return api_get(f"/cart/{user_id}")


# 5. Preview order
@mcp.tool()
def preview_order(token: str, address: str):
    """Preview cart and generate a temporary confirmation ID."""

    user_id = get_user(token)

    return api_post(
        "/orders/preview",
        {
            "user_id": user_id,
            "address": address
        }
    )


# 6. Place order
@mcp.tool()
def place_order(token: str, confirmation_id: str):
    """Place an order using a valid preview confirmation ID."""

    user_id = get_user(token)

    return api_post(
        "/orders/place",
        {
            "user_id": user_id,
            "confirmation_id": confirmation_id
        }
    )


# 7. Track order
@mcp.tool()
def track_order(token: str, order_id: str):
    """Check the status of an order."""

    get_user(token)

    return api_get(f"/orders/track/{order_id}")


# 8. Cancel order
@mcp.tool()
def cancel_order(token: str, order_id: str):
    """Cancel an eligible order."""

    get_user(token)

    return api_post(f"/orders/cancel/{order_id}", {})


if __name__ == "__main__":
    import os
    mcp.run(
        transport="streamable-http",
        host="0.0.0.0",
        port=int(os.environ.get("PORT", 8000))
    )