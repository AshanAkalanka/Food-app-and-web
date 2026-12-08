using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MorningMug.Api.Data;
using MorningMug.Api.Models;

namespace MorningMug.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CouponsController : ControllerBase
{
    private readonly AppDbContext _db;

    public CouponsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetCoupons()
    {
        var coupons = await _db.Coupons
            .AsNoTracking()
            .OrderByDescending(c => c.CreatedAt)
            .ToListAsync();

        return Ok(coupons.Select(MapCoupon).ToList());
    }

    [HttpPost("validate")]
    public async Task<IActionResult> ValidateCoupon([FromBody] ValidateCouponRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Code))
        {
            return BadRequest(new { message = "Enter a promo code first." });
        }

        var code = request.Code.Trim().ToUpperInvariant();
        var coupon = await _db.Coupons
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Code.ToUpper() == code);

        if (coupon is null || !coupon.IsActive)
        {
            return BadRequest(new { message = "This promo code is not valid or has expired." });
        }

        if (coupon.ExpiresAt.HasValue && coupon.ExpiresAt.Value < DateTime.UtcNow)
        {
            return BadRequest(new { message = "This promo code has expired." });
        }

        return Ok(new
        {
            success = true,
            message = $"Promo code \"{coupon.Code}\" is valid! It will be applied at checkout.",
            coupon = MapCoupon(coupon)
        });
    }

    [HttpPost]
    public async Task<IActionResult> CreateCoupon([FromBody] CouponRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Code))
        {
            return BadRequest(new { message = "Coupon code is required." });
        }

        var code = request.Code.Trim().ToUpperInvariant();
        var exists = await _db.Coupons.AnyAsync(c => c.Code.ToUpper() == code);
        if (exists)
        {
            return Conflict(new { message = "A coupon with this code already exists." });
        }

        var coupon = new Coupon
        {
            Code = code,
            Description = request.Description?.Trim() ?? string.Empty,
            DiscountType = string.IsNullOrWhiteSpace(request.DiscountType) ? "percent" : request.DiscountType.Trim().ToLower(),
            DiscountValue = request.DiscountValue >= 0 ? request.DiscountValue : 0m,
            MinimumOrderAmount = request.MinimumOrderAmount >= 0 ? request.MinimumOrderAmount : 0m,
            IsActive = request.IsActive ?? true,
            ExpiresAt = ParseDate(request.ExpiresAt)
        };

        _db.Coupons.Add(coupon);
        await _db.SaveChangesAsync();

        return Ok(MapCoupon(coupon));
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateCoupon(string id, [FromBody] CouponRequest request)
    {
        Coupon? coupon = null;

        if (int.TryParse(id, out var intId))
        {
            coupon = await _db.Coupons.FindAsync(intId);
        }

        if (coupon is null)
        {
            coupon = await _db.Coupons.FirstOrDefaultAsync(c => c.Code.ToLower() == id.ToLower());
        }

        if (coupon is null)
        {
            return NotFound(new { message = "Coupon not found." });
        }

        if (!string.IsNullOrWhiteSpace(request.Code)) coupon.Code = request.Code.Trim().ToUpperInvariant();
        if (request.Description is not null) coupon.Description = request.Description.Trim();
        if (!string.IsNullOrWhiteSpace(request.DiscountType)) coupon.DiscountType = request.DiscountType.Trim().ToLower();
        if (request.DiscountValue >= 0) coupon.DiscountValue = request.DiscountValue;
        if (request.MinimumOrderAmount >= 0) coupon.MinimumOrderAmount = request.MinimumOrderAmount;
        if (request.IsActive.HasValue) coupon.IsActive = request.IsActive.Value;
        if (request.ExpiresAt is not null) coupon.ExpiresAt = ParseDate(request.ExpiresAt);

        await _db.SaveChangesAsync();
        return Ok(MapCoupon(coupon));
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteCoupon(string id)
    {
        Coupon? coupon = null;

        if (int.TryParse(id, out var intId))
        {
            coupon = await _db.Coupons.FindAsync(intId);
        }

        if (coupon is null)
        {
            coupon = await _db.Coupons.FirstOrDefaultAsync(c => c.Code.ToLower() == id.ToLower());
        }

        if (coupon is null)
        {
            return NotFound(new { message = "Coupon not found." });
        }

        _db.Coupons.Remove(coupon);
        await _db.SaveChangesAsync();
        return Ok(new { message = "Coupon deleted successfully." });
    }

    private static object MapCoupon(Coupon c) => new
    {
        _id = c.Id.ToString(),
        id = c.Id,
        code = c.Code,
        description = c.Description,
        discountType = c.DiscountType,
        discountValue = c.DiscountValue,
        minimumOrderAmount = c.MinimumOrderAmount,
        minimumOrder = c.MinimumOrderAmount,
        isActive = c.IsActive,
        expiresAt = c.ExpiresAt
    };

    private static DateTime? ParseDate(string? dateStr)
    {
        if (string.IsNullOrWhiteSpace(dateStr)) return null;
        if (DateTime.TryParse(dateStr, out var dt)) return dt.ToUniversalTime();
        return null;
    }
}

public class ValidateCouponRequest
{
    public string? Code { get; set; }
}

public class CouponRequest
{
    public string? Code { get; set; }
    public string? Description { get; set; }
    public string? DiscountType { get; set; }
    public decimal DiscountValue { get; set; }
    public decimal MinimumOrderAmount { get; set; }
    public string? ExpiresAt { get; set; }
    public bool? IsActive { get; set; }
}
