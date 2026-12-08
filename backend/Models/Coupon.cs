namespace MorningMug.Api.Models;

public class Coupon
{
    public int Id { get; set; }

    public string Code { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public string DiscountType { get; set; } = "percent"; // percent, flat, free_shipping

    public decimal DiscountValue { get; set; }

    public decimal MinimumOrderAmount { get; set; }

    public bool IsActive { get; set; } = true;

    public DateTime? ExpiresAt { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
