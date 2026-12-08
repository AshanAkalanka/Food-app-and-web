using MorningMug.Api.Data;
using MorningMug.Api.Dtos;
using MorningMug.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MorningMug.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ProductsController : ControllerBase
{
    private readonly AppDbContext _db;

    public ProductsController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet("categories")]
    public async Task<IActionResult> GetCategories()
    {
        var categories = await _db.Categories
            .AsNoTracking()
            .OrderBy(category => category.Id)
            .Select(category => new
            {
                category.Id,
                category.Name,
                category.Slug,
                category.Description,
                category.ImageUrl,

                ProductCount = category.Products.Count(
                    product => product.IsAvailable
                )
            })
            .ToListAsync();

        return Ok(categories);
    }

    [HttpGet]
    public async Task<ActionResult<List<ProductResponse>>> GetProducts(
        [FromQuery] string? category,
        [FromQuery] string? search,
        [FromQuery] bool? featured
    )
    {
        var query = _db.Products
            .AsNoTracking()
            .Include(product => product.Category)
            .Where(product => product.IsAvailable)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(category))
        {
            query = query.Where(
                product => product.Category!.Slug == category
            );
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var searchText = search.Trim().ToLower();

            query = query.Where(product =>
                product.Name.ToLower().Contains(searchText) ||
                product.Description.ToLower().Contains(searchText)
            );
        }

        if (featured.HasValue)
        {
            query = query.Where(
                product => product.IsFeatured == featured.Value
            );
        }

        var products = await query
            .OrderByDescending(product => product.IsFeatured)
            .ThenBy(product => product.Name)
            .ToListAsync();

        return Ok(products.Select(MapProduct).ToList());
    }

    [HttpGet("{slug}")]
    public async Task<ActionResult<ProductResponse>> GetProduct(
        string slug
    )
    {
        var product = await _db.Products
            .AsNoTracking()
            .Include(item => item.Category)
            .SingleOrDefaultAsync(item => item.Slug == slug);

        if (product is null)
        {
            return NotFound(new
            {
                message = "Product not found."
            });
        }

        return Ok(MapProduct(product));
    }

    private static ProductResponse MapProduct(Product product)
    {
        return new ProductResponse(
            product.Id,
            product.Name,
            product.Slug,
            product.Description,
            product.Price,
            product.ImageUrl,
            product.IsFeatured,
            product.IsAvailable,
            product.CategoryId,
            product.Category?.Name ?? string.Empty,
            product.Category?.Slug ?? string.Empty
        );
    }
}