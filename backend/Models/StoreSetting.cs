namespace MorningMug.Api.Models;

public class StoreSetting
{
    public int Id { get; set; }

    public decimal DeliveryCharge { get; set; } = 2.50m;

    public decimal MinimumOrderAmount { get; set; }

    public decimal? FreeDeliveryThreshold { get; set; }

    public bool IsAcceptingOrders { get; set; } = true;

    public int EstimatedDeliveryMinutes { get; set; } = 35;

    public int PickupPreparationMinutes { get; set; } = 15;

    public decimal UsdToLkrRate { get; set; } = 300m;

    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
