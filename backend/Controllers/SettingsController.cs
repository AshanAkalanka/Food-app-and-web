using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MorningMug.Api.Data;
using MorningMug.Api.Models;

namespace MorningMug.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class SettingsController : ControllerBase
{
    private readonly AppDbContext _db;

    public SettingsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetSettings()
    {
        var setting = await _db.StoreSettings
            .AsNoTracking()
            .OrderBy(s => s.Id)
            .FirstOrDefaultAsync();

        return Ok(MapSettings(setting));
    }

    [HttpPut]
    public async Task<IActionResult> UpdateSettings([FromBody] MobileSettingsRequest request)
    {
        var setting = await _db.StoreSettings
            .OrderBy(s => s.Id)
            .FirstOrDefaultAsync();

        if (setting is null)
        {
            setting = new StoreSetting();
            _db.StoreSettings.Add(setting);
        }

        if (request.AverageDeliveryTime.HasValue && request.AverageDeliveryTime > 0)
        {
            setting.EstimatedDeliveryMinutes = request.AverageDeliveryTime.Value;
        }

        if (request.DeliveryFee.HasValue && request.DeliveryFee >= 0)
        {
            setting.DeliveryCharge = request.DeliveryFee.Value;
        }

        if (request.IsAcceptingOrders.HasValue)
        {
            setting.IsAcceptingOrders = request.IsAcceptingOrders.Value;
        }

        setting.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return Ok(MapSettings(setting, request.AppName, request.CurrentLocation, request.SupportEmail, request.SupportPhone));
    }

    private static object MapSettings(
        StoreSetting? setting,
        string? appName = null,
        string? currentLocation = null,
        string? supportEmail = null,
        string? supportPhone = null
    ) => new
    {
        _id = "morning-mug-settings",
        appName = appName ?? "Morning Mug",
        currentLocation = currentLocation ?? "Colombo, Sri Lanka",
        supportEmail = supportEmail ?? "support@morningmug.com",
        supportPhone = supportPhone ?? "+94 11 234 5678",
        averageDeliveryTime = setting?.EstimatedDeliveryMinutes ?? 35,
        deliveryFee = setting?.DeliveryCharge ?? 2.50m,
        taxRate = 0,
        usdToLkrRate = setting?.UsdToLkrRate ?? 300m,
        defaultLatitude = 6.9271,
        defaultLongitude = 79.8612,
        isAcceptingOrders = setting?.IsAcceptingOrders ?? true
    };
}

public class MobileSettingsRequest
{
    public string? AppName { get; set; }
    public string? CurrentLocation { get; set; }
    public string? SupportEmail { get; set; }
    public string? SupportPhone { get; set; }
    public int? AverageDeliveryTime { get; set; }
    public decimal? DeliveryFee { get; set; }
    public decimal? TaxRate { get; set; }
    public bool? IsAcceptingOrders { get; set; }
}
