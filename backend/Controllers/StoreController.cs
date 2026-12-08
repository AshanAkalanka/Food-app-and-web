using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MorningMug.Api.Data;
using MorningMug.Api.Dtos;

namespace MorningMug.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class StoreController : ControllerBase
{
    private readonly AppDbContext _db;

    public StoreController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet("settings")]
    public async Task<ActionResult<StoreSettingsResponse>> GetSettings()
    {
        var setting = await _db.StoreSettings
            .AsNoTracking()
            .OrderBy(item => item.Id)
            .FirstOrDefaultAsync();

        return Ok(new StoreSettingsResponse(
            setting?.DeliveryCharge ?? 2.50m,
            setting?.MinimumOrderAmount ?? 0m,
            setting?.FreeDeliveryThreshold,
            setting?.IsAcceptingOrders ?? true,
            setting?.EstimatedDeliveryMinutes ?? 35,
            setting?.PickupPreparationMinutes ?? 15,
            setting?.UsdToLkrRate ?? 300m,
            setting?.UpdatedAt ?? DateTime.UtcNow
        ));
    }
}
