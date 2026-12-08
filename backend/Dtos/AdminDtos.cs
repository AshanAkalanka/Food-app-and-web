namespace MorningMug.Api.Dtos;

public record UpsertProductRequest(
    string Name,
    string Slug,
    string Description,
    decimal Price,
    string ImageUrl,
    bool IsFeatured,
    bool IsAvailable,
    int CategoryId
);

public record UpsertCategoryRequest(
    string Name,
    string Slug,
    string Description,
    string ImageUrl
);

public record UpdateOrderStatusRequest(
    string Status
);

public record StoreSettingsResponse(
    decimal DeliveryCharge,
    decimal MinimumOrderAmount,
    decimal? FreeDeliveryThreshold,
    bool IsAcceptingOrders,
    int EstimatedDeliveryMinutes,
    int PickupPreparationMinutes,
    decimal UsdToLkrRate,
    DateTime UpdatedAt
);

public record UpdateStoreSettingsRequest(
    decimal DeliveryCharge,
    decimal MinimumOrderAmount,
    decimal? FreeDeliveryThreshold,
    bool IsAcceptingOrders,
    int EstimatedDeliveryMinutes,
    int PickupPreparationMinutes,
    decimal UsdToLkrRate
);

public record AdminUserResponse(
    int Id,
    string Name,
    string Email,
    string Role,
    DateTime CreatedAt,
    int OrderCount
);

public record AdminOrderResponse(
    int Id,
    string CustomerName,
    string Phone,
    string Address,
    string OrderType,
    string Status,
    decimal DeliveryFee,
    decimal Total,
    DateTime CreatedAt,
    string UserEmail,
    string UserName,
    List<OrderItemResponse> Items
);
