namespace MorningMug.Api.Models;

public class ApplicationUser
{
    public int Id { get; set; }

    public string Name { get; set; } = string.Empty;

    public string Email { get; set; } = string.Empty;

    public string PasswordHash { get; set; } = string.Empty;

    public string Role { get; set; } = "Customer";

    public string? ProfileImageUrl { get; set; }

    public string? Phone { get; set; }

    public string? Address { get; set; }

    public string? PreferredPaymentMethod { get; set; } = "Cash on Delivery";

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<Order> Orders { get; set; } = new List<Order>();
}
