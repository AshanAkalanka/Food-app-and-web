using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MorningMug.Api.Data;
using MorningMug.Api.Models;

namespace MorningMug.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CategoriesController : ControllerBase
{
    private readonly AppDbContext _db;

    public CategoriesController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetCategories()
    {
        var categories = await _db.Categories
            .AsNoTracking()
            .OrderBy(c => c.Id)
            .ToListAsync();

        return Ok(categories.Select(MapCategory).ToList());
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetCategoryById(string id)
    {
        Category? category = null;

        if (int.TryParse(id, out var intId))
        {
            category = await _db.Categories.FindAsync(intId);
        }

        if (category is null)
        {
            category = await _db.Categories.SingleOrDefaultAsync(c => c.Slug.ToLower() == id.ToLower());
        }

        if (category is null)
        {
            return NotFound(new { message = "Category not found." });
        }

        return Ok(MapCategory(category));
    }

    [HttpPost]
    public async Task<IActionResult> CreateCategory([FromBody] CategoryRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Name))
        {
            return BadRequest(new { message = "Category name is required." });
        }

        var slug = GenerateSlug(request.Name);
        var existing = await _db.Categories.AnyAsync(c => c.Slug == slug);
        if (existing)
        {
            slug = $"{slug}-{Guid.NewGuid():N}"[..Math.Min(slug.Length + 9, 100)];
        }

        var category = new Category
        {
            Name = request.Name.Trim(),
            Slug = slug,
            Description = request.Description?.Trim() ?? string.Empty,
            ImageUrl = request.Image?.Trim() ?? string.Empty,
            IsActive = request.IsActive ?? true
        };

        _db.Categories.Add(category);
        await _db.SaveChangesAsync();

        return Ok(MapCategory(category));
    }

    [HttpPut("{id}")]
    public async Task<IActionResult> UpdateCategory(string id, [FromBody] CategoryRequest request)
    {
        Category? category = null;

        if (int.TryParse(id, out var intId))
        {
            category = await _db.Categories.FindAsync(intId);
        }

        if (category is null)
        {
            category = await _db.Categories.SingleOrDefaultAsync(c => c.Slug.ToLower() == id.ToLower());
        }

        if (category is null)
        {
            return NotFound(new { message = "Category not found." });
        }

        if (!string.IsNullOrWhiteSpace(request.Name)) category.Name = request.Name.Trim();
        if (request.Description is not null) category.Description = request.Description.Trim();
        if (request.Image is not null) category.ImageUrl = request.Image.Trim();
        if (request.IsActive.HasValue) category.IsActive = request.IsActive.Value;

        await _db.SaveChangesAsync();
        return Ok(MapCategory(category));
    }

    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteCategory(string id)
    {
        Category? category = null;

        if (int.TryParse(id, out var intId))
        {
            category = await _db.Categories.FindAsync(intId);
        }

        if (category is null)
        {
            category = await _db.Categories.SingleOrDefaultAsync(c => c.Slug.ToLower() == id.ToLower());
        }

        if (category is null)
        {
            return NotFound(new { message = "Category not found." });
        }

        var hasProducts = await _db.Products.AnyAsync(p => p.CategoryId == category.Id);
        if (hasProducts)
        {
            return BadRequest(new { message = "Cannot delete category that contains products." });
        }

        _db.Categories.Remove(category);
        await _db.SaveChangesAsync();
        return Ok(new { message = "Category deleted successfully." });
    }

    private static object MapCategory(Category category) => new
    {
        _id = category.Id.ToString(),
        id = category.Id,
        name = category.Name,
        slug = category.Slug,
        description = category.Description,
        image = category.ImageUrl,
        imageUrl = category.ImageUrl,
        isActive = category.IsActive
    };

    private static string GenerateSlug(string text)
    {
        var slug = text.Trim().ToLower();
        slug = System.Text.RegularExpressions.Regex.Replace(slug, @"[^a-z0-9\s-]", "");
        slug = System.Text.RegularExpressions.Regex.Replace(slug, @"\s+", "-").Trim('-');
        return string.IsNullOrEmpty(slug) ? Guid.NewGuid().ToString("N")[..8] : slug;
    }
}

public class CategoryRequest
{
    public string? Name { get; set; }
    public string? Description { get; set; }
    public string? Image { get; set; }
    public bool? IsActive { get; set; }
}
