using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MorningMug.Api.Data;
using MorningMug.Api.Models;

namespace MorningMug.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class FoodsController : ControllerBase
{
    private readonly AppDbContext _db;

    public FoodsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetFoods(
        [FromQuery] string? restaurant,
        [FromQuery] string? branch,
        [FromQuery] string? category,
        [FromQuery] string? search
    )
    {
        var query = _db.Products
            .AsNoTracking()
            .Include(p => p.Category)
            .AsQueryable();

        var branchFilter = !string.IsNullOrWhiteSpace(branch) ? branch : restaurant;
        if (!string.IsNullOrWhiteSpace(branchFilter))
        {
            var filter = branchFilter.Trim().ToLower();
            query = query.Where(p =>
                p.Branch.ToLower().Contains(filter) ||
                p.Restaurant.ToLower().Contains(filter)
            );
        }

        if (!string.IsNullOrWhiteSpace(category) && !category.Equals("All", StringComparison.OrdinalIgnoreCase))
        {
            var cat = category.Trim().ToLower();
            query = query.Where(p =>
                (p.Category != null && p.Category.Name.ToLower().Contains(cat)) ||
                (p.Category != null && p.Category.Slug.ToLower().Contains(cat))
            );
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var s = search.Trim().ToLower();
            query = query.Where(p =>
                p.Name.ToLower().Contains(s) ||
                p.Description.ToLower().Contains(s)
            );
        }

        var products = await query
            .OrderByDescending(p => p.IsFeatured)
            .ThenBy(p => p.Name)
            .ToListAsync();

        return Ok(products.Select(MapFood).ToList());
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetFoodById(string id)
    {
        Product? product = null;

        if (int.TryParse(id, out var intId))
        {
            product = await _db.Products
                .AsNoTracking()
                .Include(p => p.Category)
                .SingleOrDefaultAsync(p => p.Id == intId);
        }

        if (product is null)
        {
            product = await _db.Products
                .AsNoTracking()
                .Include(p => p.Category)
                .SingleOrDefaultAsync(p => p.Slug.ToLower() == id.ToLower());
        }

        if (product is null)
        {
            return NotFound(new { message = "Food item not found." });
        }

        return Ok(MapFood(product));
    }

    [HttpPost]
    public async Task<IActionResult> CreateFood([FromBody] FoodRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return BadRequest(new { message = "Name is required." });
        }

        var category = await _db.Categories
            .FirstOrDefaultAsync(c => c.Name.ToLower() == (request.Category ?? "").Trim().ToLower() || c.Slug.ToLower() == (request.Category ?? "").Trim().ToLower());

        if (category is null)
        {
            var categoryName = string.IsNullOrWhiteSpace(request.Category) ? "Specials" : request.Category.Trim();
            var slug = GenerateSlug(categoryName);
            category = new Category
            {
                Name = categoryName,
                Slug = slug,
                Description = $"{categoryName} items",
                IsActive = true
            };
            _db.Categories.Add(category);
            await _db.SaveChangesAsync();
        }

        var branchName = !string.IsNullOrWhiteSpace(request.Branch)
            ? request.Branch.Trim()
            : !string.IsNullOrWhiteSpace(request.Restaurant)
                ? request.Restaurant.Trim()
                : "Morning Mug - Colombo 03";

        var product = new Product
        {
            Name = request.Name.Trim(),
            Slug = GenerateSlug(request.Name),
            Description = request.Description?.Trim() ?? string.Empty,
            Price = request.Price > 0 ? request.Price : 1.00m,
            ImageUrl = request.Image?.Trim() ?? string.Empty,
            IsAvailable = request.Available ?? true,
            Stock = request.Stock ?? 99,
            Rating = 4.8m,
            Restaurant = branchName,
            Branch = branchName,
            CategoryId = category.Id
        };

        _db.Products.Add(product);
        await _db.SaveChangesAsync();

        product.Category = category;
        return Ok(MapFood(product));
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateFood(string id, [FromBody] FoodRequest request)
    {
        Product? product = null;

        if (int.TryParse(id, out var intId))
        {
            product = await _db.Products
                .Include(p => p.Category)
                .SingleOrDefaultAsync(p => p.Id == intId);
        }

        if (product is null)
        {
            product = await _db.Products
                .Include(p => p.Category)
                .SingleOrDefaultAsync(p => p.Slug.ToLower() == id.ToLower());
        }

        if (product is null)
        {
            return NotFound(new { message = "Food item not found." });
        }

        if (!string.IsNullOrWhiteSpace(request.Name)) product.Name = request.Name.Trim();
        if (request.Description is not null) product.Description = request.Description.Trim();
        if (request.Price > 0) product.Price = request.Price;
        if (request.Image is not null) product.ImageUrl = request.Image.Trim();
        if (request.Available.HasValue) product.IsAvailable = request.Available.Value;
        if (request.Stock.HasValue) product.Stock = request.Stock.Value;
        if (!string.IsNullOrWhiteSpace(request.Branch))
        {
            product.Branch = request.Branch.Trim();
            product.Restaurant = request.Branch.Trim();
        }
        else if (!string.IsNullOrWhiteSpace(request.Restaurant))
        {
            product.Branch = request.Restaurant.Trim();
            product.Restaurant = request.Restaurant.Trim();
        }

        if (!string.IsNullOrWhiteSpace(request.Category))
        {
            var cat = await _db.Categories
                .FirstOrDefaultAsync(c => c.Name.ToLower() == request.Category.Trim().ToLower() || c.Slug.ToLower() == request.Category.Trim().ToLower());

            if (cat is not null)
            {
                product.CategoryId = cat.Id;
                product.Category = cat;
            }
        }

        await _db.SaveChangesAsync();
        return Ok(MapFood(product));
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteFood(string id)
    {
        Product? product = null;

        if (int.TryParse(id, out var intId))
        {
            product = await _db.Products.FindAsync(intId);
        }

        if (product is null)
        {
            product = await _db.Products.SingleOrDefaultAsync(p => p.Slug.ToLower() == id.ToLower());
        }

        if (product is null)
        {
            return NotFound(new { message = "Food item not found." });
        }

        _db.Products.Remove(product);
        await _db.SaveChangesAsync();
        return Ok(new { message = "Food deleted successfully." });
    }

    private static object MapFood(Product product)
    {
        var branchName = !string.IsNullOrWhiteSpace(product.Branch)
            ? product.Branch
            : !string.IsNullOrWhiteSpace(product.Restaurant)
                ? product.Restaurant
                : "Morning Mug - Colombo 03";

        return new
        {
            _id = product.Id.ToString(),
            id = product.Id,
            name = product.Name,
            slug = product.Slug,
            description = product.Description,
            price = product.Price,
            image = product.ImageUrl,
            category = product.Category?.Name ?? "General",
            categorySlug = product.Category?.Slug ?? "general",
            branch = branchName,
            restaurant = branchName,
            rating = product.Rating > 0 ? product.Rating : 4.8m,
            available = product.IsAvailable,
            stock = product.Stock > 0 ? product.Stock : 99,
            isFeatured = product.IsFeatured
        };
    }

    private static string GenerateSlug(string text)
    {
        var slug = text.Trim().ToLower();
        slug = System.Text.RegularExpressions.Regex.Replace(slug, @"[^a-z0-9\s-]", "");
        slug = System.Text.RegularExpressions.Regex.Replace(slug, @"\s+", "-").Trim('-');
        return string.IsNullOrEmpty(slug) ? Guid.NewGuid().ToString("N")[..8] : slug;
    }
}

public class FoodRequest
{
    public string? Name { get; set; }
    public string? Category { get; set; }
    public string? Branch { get; set; }
    public string? Restaurant { get; set; }
    public string? Description { get; set; }
    public decimal Price { get; set; }
    public string? Image { get; set; }
    public bool? Available { get; set; }
    public int? Stock { get; set; }
}
