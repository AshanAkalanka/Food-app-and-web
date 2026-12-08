namespace MorningMug.Api.Models;

public class Product
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string Slug { get; set; } = string.Empty;

    public string Description { get; set; } = string.Empty;

    public decimal Price { get; set; }

    public string ImageUrl { get; set; } = string.Empty;

    public bool IsFeatured { get; set; }

    public bool IsAvailable { get; set; } = true;

    public decimal Rating { get; set; } = 4.8m;

    public int Stock { get; set; } = 99;

    public string Restaurant { get; set; } = "Morning Mug";

    public string Branch { get; set; } = "Morning Mug - Colombo 03";

    public int CategoryId { get; set; }

    public Category? Category { get; set; }
}