namespace MorningMug.Api.Models;

public class OrderItem
{
    public int Id { get; set; }

    public int OrderId { get; set; }

    public Order? Order { get; set; }

    public int ProductId { get; set; }

    public Product? Product { get; set; }

    public string ProductName { get; set; } = string.Empty;

    public decimal UnitPrice { get; set; }

    public int Quantity { get; set; }

    public string? ImageUrl { get; set; }

    public string? Restaurant { get; set; } = "Morning Mug";

    public string? Branch { get; set; } = "Morning Mug - Colombo 03";
}