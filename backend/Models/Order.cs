namespace MorningMug.Api.Models;

public class Order
{
    public int Id { get; set; }

    public int UserId { get; set; }

    public ApplicationUser? User { get; set; }

    public string CustomerName { get; set; } = string.Empty;

    public string Phone { get; set; } = string.Empty;

    public string Address { get; set; } = string.Empty;

    public string OrderType { get; set; } = "Pickup";

    public string Status { get; set; } = "Pending";

    public string PaymentMethod { get; set; } = "Cash on Delivery";

    public decimal DeliveryFee { get; set; }

    public decimal Total { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<OrderItem> Items { get; set; } = new List<OrderItem>();
}
