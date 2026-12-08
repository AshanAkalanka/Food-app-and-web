namespace MorningMug.Api.Dtos;

public record RegisterRequest(
    string Name,
    string Email,
    string Password
);

public record LoginRequest(
    string Email,
    string Password
);

public record UserResponse(
    int Id,
    string Name,
    string Email,
    string Role,
    string? ProfileImageUrl,
    string? Phone = null,
    string? Address = null,
    string? PreferredPaymentMethod = null
);

public class AuthResponse
{
    public string Token { get; set; } = string.Empty;
    public string _id { get; set; } = string.Empty;
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string ProfileImage { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string PreferredPaymentMethod { get; set; } = "Cash on Delivery";
    public UserResponse User { get; set; } = default!;

    public AuthResponse() { }

    public AuthResponse(string token, UserResponse user, string? phone = null, string? address = null, string? preferredPaymentMethod = null)
    {
        Token = token;
        _id = user.Id.ToString();
        Id = user.Id;
        Name = user.Name;
        Email = user.Email;
        Role = user.Role.ToLowerInvariant();
        Phone = phone ?? string.Empty;
        ProfileImage = user.ProfileImageUrl ?? string.Empty;
        Address = address ?? string.Empty;
        PreferredPaymentMethod = preferredPaymentMethod ?? "Cash on Delivery";
        User = user;
    }
}

public class UpdateProfileRequest
{
    public string? Name { get; set; }
    public string? Phone { get; set; }
    public string? Address { get; set; }
    public string? CurrentPassword { get; set; }
    public string? NewPassword { get; set; }
    public string? ProfileImage { get; set; }
    public string? PreferredPaymentMethod { get; set; }
}

public class MobileUserProfileResponse
{
    public string _id { get; set; } = string.Empty;
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string ProfileImage { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string PreferredPaymentMethod { get; set; } = "Cash on Delivery";
}
