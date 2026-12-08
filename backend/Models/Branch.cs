namespace MorningMug.Api.Models;

public class Branch
{
    public int Id { get; set; }

    public string Name { get; set; } = "Morning Mug - Colombo 03";

    public string Type { get; set; } = "Flagship Cafe & Roastery";

    public string Cuisine { get; set; } = "Specialty Coffee & Pastries";

    public string Description { get; set; } = "Artisan coffee, fresh pastries, and comforting cups handcrafted to order.";

    public string Image { get; set; } = "http://localhost:5184/uploads/logo.png";

    public string BannerImage { get; set; } = "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1200&q=85";

    public string Address { get; set; } = "Colombo, 00000, Sri Lanka";

    public decimal Rating { get; set; } = 4.9m;

    public int DeliveryTime { get; set; } = 25;

    public decimal DeliveryFee { get; set; } = 2.50m;

    public decimal MinimumOrder { get; set; } = 0m;

    public int SortOrder { get; set; } = 1;

    public bool IsActive { get; set; } = true;
}
