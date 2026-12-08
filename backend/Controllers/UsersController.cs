using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MorningMug.Api.Data;
using MorningMug.Api.Models;

namespace MorningMug.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UsersController : ControllerBase
{
    private readonly AppDbContext _db;

    public UsersController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetUsers()
    {
        var users = await _db.Users
            .AsNoTracking()
            .OrderBy(u => u.Id)
            .ToListAsync();

        return Ok(users.Select(MapUser).ToList());
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetUserById(int id)
    {
        var user = await _db.Users.FindAsync(id);
        if (user is null)
        {
            return NotFound(new { message = "User not found." });
        }

        return Ok(MapUser(user));
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateUser(int id, [FromBody] MobileUserEditRequest request)
    {
        var user = await _db.Users.FindAsync(id);
        if (user is null)
        {
            return NotFound(new { message = "User not found." });
        }

        if (!string.IsNullOrWhiteSpace(request.Name)) user.Name = request.Name.Trim();
        if (!string.IsNullOrWhiteSpace(request.Phone)) user.Phone = request.Phone.Trim();
        if (!string.IsNullOrWhiteSpace(request.Address)) user.Address = request.Address.Trim();
        if (!string.IsNullOrWhiteSpace(request.Role))
        {
            user.Role = request.Role.Trim().Equals("admin", StringComparison.OrdinalIgnoreCase) ? "Admin" : "Customer";
        }
        if (!string.IsNullOrWhiteSpace(request.ProfileImage)) user.ProfileImageUrl = request.ProfileImage.Trim();

        await _db.SaveChangesAsync();
        return Ok(MapUser(user));
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteUser(int id)
    {
        var user = await _db.Users.FindAsync(id);
        if (user is null)
        {
            return NotFound(new { message = "User not found." });
        }

        var hasOrders = await _db.Orders.AnyAsync(o => o.UserId == user.Id);
        if (hasOrders)
        {
            return BadRequest(new { message = "Cannot delete a user who has active orders." });
        }

        _db.Users.Remove(user);
        await _db.SaveChangesAsync();
        return Ok(new { message = "User deleted successfully." });
    }

    private static object MapUser(ApplicationUser user) => new
    {
        _id = user.Id.ToString(),
        id = user.Id,
        name = user.Name,
        email = user.Email,
        role = user.Role.ToLowerInvariant(),
        phone = user.Phone ?? string.Empty,
        address = user.Address ?? string.Empty,
        profileImage = user.ProfileImageUrl ?? string.Empty,
        preferredPaymentMethod = user.PreferredPaymentMethod ?? "Cash on Delivery",
        createdAt = user.CreatedAt
    };
}

public class MobileUserEditRequest
{
    public string? Name { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string? Address { get; set; }
    public string? Role { get; set; }
    public string? ProfileImage { get; set; }
}
