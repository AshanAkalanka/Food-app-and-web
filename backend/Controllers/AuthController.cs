using System.Security.Claims;
using MorningMug.Api.Data;
using MorningMug.Api.Dtos;
using MorningMug.Api.Models;
using MorningMug.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MorningMug.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private static readonly Dictionary<string, string> AllowedImageTypes =
        new(StringComparer.OrdinalIgnoreCase)
        {
            ["image/jpeg"] = ".jpg",
            ["image/jpg"] = ".jpg",
            ["image/pjpeg"] = ".jpg",
            ["image/jfif"] = ".jpg",
            ["image/png"] = ".png",
            ["image/x-png"] = ".png",
            ["image/webp"] = ".webp"
        };

    private readonly AppDbContext _db;
    private readonly IPasswordHasher<ApplicationUser> _passwordHasher;
    private readonly TokenService _tokenService;
    private readonly IWebHostEnvironment _environment;

    public AuthController(
        AppDbContext db,
        IPasswordHasher<ApplicationUser> passwordHasher,
        TokenService tokenService,
        IWebHostEnvironment environment
    )
    {
        _db = db;
        _passwordHasher = passwordHasher;
        _tokenService = tokenService;
        _environment = environment;
    }

    [HttpPost("register")]
    public async Task<ActionResult<AuthResponse>> Register(
        RegisterRequest request
    )
    {
        var name = request.Name.Trim();
        var email = request.Email.Trim().ToLowerInvariant();

        if (name.Length < 2)
        {
            return BadRequest(new
            {
                message = "Name must contain at least 2 characters."
            });
        }

        if (!email.Contains('@'))
        {
            return BadRequest(new
            {
                message = "Enter a valid email address."
            });
        }

        if (request.Password.Length < 6)
        {
            return BadRequest(new
            {
                message = "Password must contain at least 6 characters."
            });
        }

        var emailExists = await _db.Users
            .AnyAsync(user => user.Email == email);

        if (emailExists)
        {
            return Conflict(new
            {
                message = "An account with this email already exists."
            });
        }

        var user = new ApplicationUser
        {
            Name = name,
            Email = email,
            Role = "Customer",
            Phone = "0771234567",
            Address = "",
            PreferredPaymentMethod = "Cash on Delivery"
        };

        user.PasswordHash = _passwordHasher.HashPassword(
            user,
            request.Password
        );

        _db.Users.Add(user);
        await _db.SaveChangesAsync();

        return Ok(CreateAuthResponse(user));
    }

    [HttpPost("login")]
    public async Task<ActionResult<AuthResponse>> Login(
        LoginRequest request
    )
    {
        var identifier = (request.Email ?? string.Empty).Trim().ToLowerInvariant();
        var digitsOnly = new string(identifier.Where(char.IsDigit).ToArray());

        var phoneCandidates = new HashSet<string>(StringComparer.OrdinalIgnoreCase) { identifier };
        if (!string.IsNullOrEmpty(digitsOnly))
        {
            phoneCandidates.Add(digitsOnly);
            if (digitsOnly.StartsWith("94") && digitsOnly.Length == 11)
            {
                phoneCandidates.Add("0" + digitsOnly.Substring(2));
            }
            else if (digitsOnly.StartsWith("0") && digitsOnly.Length == 10)
            {
                phoneCandidates.Add("94" + digitsOnly.Substring(1));
                phoneCandidates.Add(digitsOnly.Substring(1));
            }
        }

        var candidateList = phoneCandidates.ToList();

        var user = await _db.Users
            .FirstOrDefaultAsync(item =>
                item.Email.ToLower() == identifier ||
                (item.Phone != null && candidateList.Contains(item.Phone))
            );

        if (user is null)
        {
            return Unauthorized(new
            {
                message = "Incorrect email or password."
            });
        }

        var passwordResult = _passwordHasher.VerifyHashedPassword(
            user,
            user.PasswordHash,
            request.Password
        );

        if (passwordResult == PasswordVerificationResult.Failed)
        {
            return Unauthorized(new
            {
                message = "Incorrect email or password."
            });
        }

        return Ok(CreateAuthResponse(user));
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<UserResponse>> GetCurrentUser()
    {
        var user = await GetSignedInUser();
        if (user is null) return Unauthorized();

        return Ok(CreateUserResponse(user));
    }

    [Authorize]
    [HttpGet("profile")]
    public async Task<ActionResult<MobileUserProfileResponse>> GetProfile()
    {
        var user = await GetSignedInUser();
        if (user is null) return Unauthorized();

        return Ok(CreateMobileUserProfile(user));
    }

    [Authorize]
    [HttpPut("profile")]
    public async Task<ActionResult<MobileUserProfileResponse>> UpdateProfile(
        [FromBody] UpdateProfileRequest request
    )
    {
        var user = await GetSignedInUser();
        if (user is null) return Unauthorized();

        if (!string.IsNullOrWhiteSpace(request.Name))
        {
            user.Name = request.Name.Trim();
        }

        if (request.Phone is not null)
        {
            user.Phone = request.Phone.Trim();
        }

        if (request.Address is not null)
        {
            user.Address = request.Address.Trim();
        }

        if (!string.IsNullOrWhiteSpace(request.ProfileImage))
        {
            user.ProfileImageUrl = request.ProfileImage.Trim();
        }

        if (!string.IsNullOrWhiteSpace(request.PreferredPaymentMethod))
        {
            user.PreferredPaymentMethod = request.PreferredPaymentMethod.Trim();
        }

        if (!string.IsNullOrWhiteSpace(request.CurrentPassword) && !string.IsNullOrWhiteSpace(request.NewPassword))
        {
            var verifyResult = _passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.CurrentPassword);
            if (verifyResult == PasswordVerificationResult.Failed)
            {
                return BadRequest(new { message = "Current password is incorrect." });
            }

            if (request.NewPassword.Length < 6)
            {
                return BadRequest(new { message = "New password must be at least 6 characters." });
            }

            user.PasswordHash = _passwordHasher.HashPassword(user, request.NewPassword);
        }

        await _db.SaveChangesAsync();

        return Ok(CreateMobileUserProfile(user));
    }

    [Authorize]
    [HttpPost("profile-image")]
    [RequestSizeLimit(5 * 1024 * 1024)]
    public async Task<ActionResult<UserResponse>> UploadProfileImage(IFormFile? image)
    {
        var user = await GetSignedInUser();
        if (user is null) return Unauthorized();

        if (image is null || image.Length == 0)
            return BadRequest(new { message = "Choose an image to upload." });
        if (image.Length > 5 * 1024 * 1024)
            return BadRequest(new { message = "Profile pictures must be smaller than 5 MB." });
        var extension = ".jpg";
        if (AllowedImageTypes.TryGetValue(image.ContentType, out var ext))
        {
            extension = ext;
        }
        else
        {
            var fileExt = Path.GetExtension(image.FileName).ToLowerInvariant();
            if (fileExt is ".jpg" or ".jpeg" or ".png" or ".webp" or ".jfif")
            {
                extension = fileExt is ".jpeg" or ".jfif" ? ".jpg" : fileExt;
            }
            else
            {
                return BadRequest(new { message = "Only JPG, PNG and WebP images are supported." });
            }
        }

        await using var inputStream = image.OpenReadStream();
        var header = new byte[12];
        var bytesRead = await inputStream.ReadAsync(header.AsMemory(0, header.Length));
        inputStream.Position = 0;

        if (!MatchesImageSignature(header, bytesRead, image.ContentType))
            return BadRequest(new { message = "The selected file is not a valid image." });

        var profilesDirectory = GetProfilesDirectory();
        Directory.CreateDirectory(profilesDirectory);

        var fileName = $"{Guid.NewGuid():N}{extension}";
        var filePath = Path.Combine(profilesDirectory, fileName);
        await using (var outputStream = System.IO.File.Create(filePath))
        {
            await inputStream.CopyToAsync(outputStream);
        }

        var previousImageUrl = user.ProfileImageUrl;
        user.ProfileImageUrl = $"{Request.Scheme}://{Request.Host}/uploads/profiles/{fileName}";
        await _db.SaveChangesAsync();
        DeleteStoredProfileImage(previousImageUrl);

        return Ok(CreateUserResponse(user));
    }

    [Authorize]
    [HttpDelete("profile-image")]
    public async Task<ActionResult<UserResponse>> RemoveProfileImage()
    {
        var user = await GetSignedInUser();
        if (user is null) return Unauthorized();

        var previousImageUrl = user.ProfileImageUrl;
        user.ProfileImageUrl = null;
        await _db.SaveChangesAsync();
        DeleteStoredProfileImage(previousImageUrl);

        return Ok(CreateUserResponse(user));
    }

    private AuthResponse CreateAuthResponse(ApplicationUser user)
    {
        return new AuthResponse(
            _tokenService.CreateToken(user),
            CreateUserResponse(user),
            user.Phone,
            user.Address,
            user.PreferredPaymentMethod
        );
    }

    private UserResponse CreateUserResponse(ApplicationUser user) => new(
        user.Id,
        user.Name,
        user.Email,
        user.Role,
        user.ProfileImageUrl,
        user.Phone,
        user.Address,
        user.PreferredPaymentMethod
    );

    private MobileUserProfileResponse CreateMobileUserProfile(ApplicationUser user) => new()
    {
        _id = user.Id.ToString(),
        Id = user.Id,
        Name = user.Name,
        Email = user.Email,
        Role = user.Role.ToLowerInvariant(),
        Phone = user.Phone ?? string.Empty,
        ProfileImage = user.ProfileImageUrl ?? string.Empty,
        Address = user.Address ?? string.Empty,
        PreferredPaymentMethod = user.PreferredPaymentMethod ?? "Cash on Delivery"
    };

    private async Task<ApplicationUser?> GetSignedInUser()
    {
        var userIdValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(userIdValue, out var userId)
            ? await _db.Users.SingleOrDefaultAsync(item => item.Id == userId)
            : null;
    }

    private string GetProfilesDirectory()
    {
        var webRoot = _environment.WebRootPath ?? Path.Combine(_environment.ContentRootPath, "wwwroot");
        return Path.Combine(webRoot, "uploads", "profiles");
    }

    private void DeleteStoredProfileImage(string? imageUrl)
    {
        if (string.IsNullOrWhiteSpace(imageUrl) ||
            !Uri.TryCreate(imageUrl, UriKind.Absolute, out var uri) ||
            !uri.LocalPath.StartsWith("/uploads/profiles/", StringComparison.OrdinalIgnoreCase))
            return;

        var fileName = Path.GetFileName(uri.LocalPath);
        var filePath = Path.Combine(GetProfilesDirectory(), fileName);
        if (System.IO.File.Exists(filePath)) System.IO.File.Delete(filePath);
    }

    private static bool MatchesImageSignature(byte[] header, int bytesRead, string contentType)
    {
        if (contentType.Equals("image/jpeg", StringComparison.OrdinalIgnoreCase) ||
            contentType.Equals("image/jpg", StringComparison.OrdinalIgnoreCase) ||
            contentType.Equals("image/pjpeg", StringComparison.OrdinalIgnoreCase) ||
            contentType.Equals("image/jfif", StringComparison.OrdinalIgnoreCase))
            return bytesRead >= 3 && header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF;

        if (contentType.Equals("image/png", StringComparison.OrdinalIgnoreCase) ||
            contentType.Equals("image/x-png", StringComparison.OrdinalIgnoreCase))
            return bytesRead >= 8 && header[..8].SequenceEqual(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A });

        if (contentType.Equals("image/webp", StringComparison.OrdinalIgnoreCase))
            return bytesRead >= 12 && header[..4].SequenceEqual("RIFF"u8.ToArray()) && header[8..12].SequenceEqual("WEBP"u8.ToArray());

        if (bytesRead >= 3 && header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF)
            return true;
        if (bytesRead >= 8 && header[..8].SequenceEqual(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A }))
            return true;
        if (bytesRead >= 12 && header[..4].SequenceEqual("RIFF"u8.ToArray()) && header[8..12].SequenceEqual("WEBP"u8.ToArray()))
            return true;

        return false;
    }
}
