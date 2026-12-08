using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MorningMug.Api.Data;
using MorningMug.Api.Models;

namespace MorningMug.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class RestaurantsController : ControllerBase
{
    private readonly AppDbContext _db;

    public RestaurantsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetRestaurants([FromQuery] bool? includeInactive)
    {
        var branches = await _db.Branches
            .AsNoTracking()
            .Where(b => includeInactive == true || b.IsActive)
            .OrderBy(b => b.SortOrder)
            .ThenBy(b => b.Name)
            .ToListAsync();

        if (branches.Count > 0)
        {
            return Ok(branches.Select(b => new
            {
                _id = b.Id.ToString(),
                id = b.Id,
                name = b.Name,
                type = b.Type,
                cuisine = b.Cuisine,
                description = b.Description,
                image = b.Image,
                bannerImage = b.BannerImage,
                address = b.Address,
                rating = b.Rating,
                deliveryTime = b.DeliveryTime,
                deliveryFee = b.DeliveryFee,
                minimumOrder = b.MinimumOrder,
                sortOrder = b.SortOrder,
                isActive = b.IsActive
            }).ToList());
        }

        var restaurants = await _db.Restaurants
            .AsNoTracking()
            .Where(r => includeInactive == true || r.IsActive)
            .OrderBy(r => r.SortOrder)
            .ThenBy(r => r.Name)
            .ToListAsync();

        return Ok(restaurants.Select(MapRestaurant).ToList());
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetRestaurantById(string id)
    {
        Branch? branch = null;
        if (int.TryParse(id, out var intId))
        {
            branch = await _db.Branches.FindAsync(intId);
        }
        if (branch is null)
        {
            branch = await _db.Branches.FirstOrDefaultAsync(b => b.Name.ToLower() == id.ToLower());
        }

        if (branch is not null)
        {
            return Ok(new
            {
                _id = branch.Id.ToString(),
                id = branch.Id,
                name = branch.Name,
                type = branch.Type,
                cuisine = branch.Cuisine,
                description = branch.Description,
                image = branch.Image,
                bannerImage = branch.BannerImage,
                address = branch.Address,
                rating = branch.Rating,
                deliveryTime = branch.DeliveryTime,
                deliveryFee = branch.DeliveryFee,
                minimumOrder = branch.MinimumOrder,
                sortOrder = branch.SortOrder,
                isActive = branch.IsActive
            });
        }

        Restaurant? restaurant = null;
        if (int.TryParse(id, out var rId))
        {
            restaurant = await _db.Restaurants.FindAsync(rId);
        }
        if (restaurant is null)
        {
            restaurant = await _db.Restaurants.FirstOrDefaultAsync(r => r.Name.ToLower() == id.ToLower());
        }
        if (restaurant is null)
        {
            restaurant = await _db.Restaurants.FirstOrDefaultAsync();
        }

        if (restaurant is null)
        {
            return NotFound(new { message = "Branch not found." });
        }

        return Ok(MapRestaurant(restaurant));
    }

    private static object MapRestaurant(Restaurant restaurant) => new
    {
        _id = restaurant.Id.ToString(),
        id = restaurant.Id,
        name = restaurant.Name,
        type = restaurant.Type,
        cuisine = restaurant.Cuisine,
        description = restaurant.Description,
        image = restaurant.Image,
        bannerImage = restaurant.BannerImage,
        address = restaurant.Address,
        rating = restaurant.Rating,
        deliveryTime = restaurant.DeliveryTime,
        deliveryFee = restaurant.DeliveryFee,
        minimumOrder = restaurant.MinimumOrder,
        sortOrder = restaurant.SortOrder,
        isActive = restaurant.IsActive
    };
}
