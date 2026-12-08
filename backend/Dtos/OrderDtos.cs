namespace MorningMug.Api.Dtos;

public class OrderItemRequest
{
    public int? ProductId { get; set; }
    public string? FoodId { get; set; }
    public string? Name { get; set; }
    public decimal? Price { get; set; }
    public int Quantity { get; set; } = 1;
    public string? Image { get; set; }
    public string? ImageUrl { get; set; }
    public string? Restaurant { get; set; }

    public int ResolvedProductId
    {
        get
        {
            if (ProductId.HasValue && ProductId.Value > 0) return ProductId.Value;
            if (!string.IsNullOrWhiteSpace(FoodId) && int.TryParse(FoodId, out var id)) return id;
            return 0;
        }
    }
}

public class CreateOrderRequest
{
    public string? CustomerName { get; set; }
    public string? Phone { get; set; }
    public string? Address { get; set; }
    public string? DeliveryAddress { get; set; }
    public string? OrderType { get; set; }
    public string? PaymentMethod { get; set; }
    public decimal? TotalAmount { get; set; }
    public List<OrderItemRequest> Items { get; set; } = new();
}

public record OrderItemResponse(
    int ProductId,
    string ProductName,
    decimal UnitPrice,
    int Quantity,
    decimal Subtotal
);

public record OrderResponse(
    int Id,
    string CustomerName,
    string Phone,
    string Address,
    string OrderType,
    string Status,
    decimal DeliveryFee,
    decimal Total,
    DateTime CreatedAt,
    List<OrderItemResponse> Items
);
