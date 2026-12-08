using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MorningMug.Api.Data;
using MorningMug.Api.Models;

namespace MorningMug.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class BranchesController : ControllerBase
{
    private readonly AppDbContext _db;

    public BranchesController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetBranches([FromQuery] bool? includeInactive)
    {
        var query = _db.Branches.AsNoTracking().AsQueryable();

        if (includeInactive != true)
        {
            query = query.Where(b => b.IsActive);
        }

        var list = await query.OrderBy(b => b.SortOrder).ThenBy(b => b.Name).ToListAsync();

        if (list.Count == 0)
        {
            var fallback = new Branch
            {
                Id = 1,
                Name = "Morning Mug - Colombo 03",
                Type = "Flagship Cafe & Roastery",
                Cuisine = "Specialty Coffee & Pastries",
                Description = "Artisan coffee, fresh pastries, and comforting cups handcrafted to order.",
                Image = "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
                BannerImage = "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
                Address = "Colombo, 00000, Sri Lanka",
                Rating = 4.9m,
                DeliveryTime = 25,
                DeliveryFee = 2.50m,
                MinimumOrder = 0m,
                SortOrder = 1,
                IsActive = true
            };
            return Ok(new[] { MapBranch(fallback) });
        }

        return Ok(list.Select(MapBranch).ToList());
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetBranchById(string id)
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

        if (branch is null)
        {
            branch = await _db.Branches.FirstOrDefaultAsync();
        }

        if (branch is null)
        {
            branch = new Branch
            {
                Id = 1,
                Name = "Morning Mug - Colombo 03",
                Type = "Flagship Cafe & Roastery",
                Cuisine = "Specialty Coffee & Pastries",
                Description = "Artisan coffee, fresh pastries, and comforting cups handcrafted to order.",
                Image = "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
                BannerImage = "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
                Address = "Colombo, 00000, Sri Lanka",
                Rating = 4.9m,
                DeliveryTime = 25,
                DeliveryFee = 2.50m,
                MinimumOrder = 0m,
                SortOrder = 1,
                IsActive = true
            };
        }

        return Ok(MapBranch(branch));
    }

    [HttpPost]
    public async Task<IActionResult> CreateBranch([FromBody] BranchRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return BadRequest(new { message = "Branch name is required." });
        }

        var branch = new Branch
        {
            Name = request.Name.Trim(),
            Type = request.Type?.Trim() ?? "Coffee & Bakery Branch",
            Cuisine = request.Cuisine?.Trim() ?? "Coffee & Pastries",
            Description = request.Description?.Trim() ?? string.Empty,
            Image = request.Image?.Trim() ?? "http://localhost:5184/uploads/logo.png",
            BannerImage = request.BannerImage?.Trim() ?? string.Empty,
            Address = request.Address?.Trim() ?? "Colombo, Sri Lanka",
            Rating = request.Rating > 0 ? request.Rating : 4.8m,
            DeliveryTime = request.DeliveryTime > 0 ? request.DeliveryTime : 25,
            DeliveryFee = request.DeliveryFee >= 0 ? request.DeliveryFee : 2.50m,
            MinimumOrder = request.MinimumOrder >= 0 ? request.MinimumOrder : 0m,
            SortOrder = request.SortOrder ?? 1,
            IsActive = request.IsActive ?? true
        };

        _db.Branches.Add(branch);
        await _db.SaveChangesAsync();

        return Ok(MapBranch(branch));
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateBranch(string id, [FromBody] BranchRequest request)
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

        if (branch is null)
        {
            return NotFound(new { message = "Branch not found." });
        }

        if (!string.IsNullOrWhiteSpace(request.Name)) branch.Name = request.Name.Trim();
        if (request.Type is not null) branch.Type = request.Type.Trim();
        if (request.Cuisine is not null) branch.Cuisine = request.Cuisine.Trim();
        if (request.Description is not null) branch.Description = request.Description.Trim();
        if (request.Image is not null) branch.Image = request.Image.Trim();
        if (request.BannerImage is not null) branch.BannerImage = request.BannerImage.Trim();
        if (request.Address is not null) branch.Address = request.Address.Trim();
        if (request.Rating > 0) branch.Rating = request.Rating;
        if (request.DeliveryTime > 0) branch.DeliveryTime = request.DeliveryTime;
        if (request.DeliveryFee >= 0) branch.DeliveryFee = request.DeliveryFee;
        if (request.MinimumOrder >= 0) branch.MinimumOrder = request.MinimumOrder;
        if (request.SortOrder.HasValue) branch.SortOrder = request.SortOrder.Value;
        if (request.IsActive.HasValue) branch.IsActive = request.IsActive.Value;

        await _db.SaveChangesAsync();
        return Ok(MapBranch(branch));
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteBranch(string id)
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

        if (branch is null)
        {
            return NotFound(new { message = "Branch not found." });
        }

        _db.Branches.Remove(branch);
        await _db.SaveChangesAsync();
        return Ok(new { message = "Branch deleted successfully." });
    }

    private static object MapBranch(Branch branch) => new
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
    };
}

public class BranchRequest
{
    public string? Name { get; set; }
    public string? Type { get; set; }
    public string? Cuisine { get; set; }
    public string? Description { get; set; }
    public string? Image { get; set; }
    public string? BannerImage { get; set; }
    public string? Address { get; set; }
    public decimal Rating { get; set; }
    public int DeliveryTime { get; set; }
    public decimal DeliveryFee { get; set; }
    public decimal MinimumOrder { get; set; }
    public int? SortOrder { get; set; }
    public bool? IsActive { get; set; }
}
