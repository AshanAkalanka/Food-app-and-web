using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MorningMug.Api.Data;
using MorningMug.Api.Dtos;
using MorningMug.Api.Models;

namespace MorningMug.Api.Controllers;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/[controller]")]
public class AdminController : ControllerBase
{
    private static readonly HashSet<string> AllowedOrderStatuses =
        new(StringComparer.OrdinalIgnoreCase)
        {
            "Pending", "Preparing", "Ready", "Delivered", "Cancelled"
        };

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
    private readonly IWebHostEnvironment _environment;

    public AdminController(AppDbContext db, IWebHostEnvironment environment)
    {
        _db = db;
        _environment = environment;
    }

    // --- DASHBOARD STATS ---

    [HttpGet("stats")]
    public async Task<IActionResult> GetDashboardStats()
    {
        var totalProducts = await _db.Products.CountAsync();
        var totalCategories = await _db.Categories.CountAsync();
        var totalOrders = await _db.Orders.CountAsync();
        var totalUsers = await _db.Users.CountAsync();
        var deliveredOrders = await _db.Orders
            .Where(o => o.Status == "Delivered" || o.Status == "Completed")
            .ToListAsync();
        var totalRevenue = deliveredOrders.Sum(o => o.Total);
        var averageOrderValue = totalOrders > 0 ? (await _db.Orders.AverageAsync(o => o.Total)) : 0m;

        var allOrders = await _db.Orders
            .Include(o => o.Items)
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync();

        var recentOrders = allOrders
            .Take(6)
            .Select(o => new
            {
                o.Id,
                o.CustomerName,
                o.Status,
                o.Total,
                o.CreatedAt,
                ItemsCount = o.Items.Count
            })
            .ToList();

        // 1. Daily 30-Day Activity Breakdown (real data from database)
        var now = DateTime.UtcNow;
        var startDay = now.Date.AddDays(-29);
        var dailySales = new List<object>();

        decimal runningRevenueTotal = 0;
        int runningOrdersTotal = 0;

        for (int i = 0; i < 30; i++)
        {
            var targetDate = startDay.AddDays(i);
            var dayOrders = allOrders.Where(o => o.CreatedAt.Date == targetDate).ToList();

            int orderCount = dayOrders.Count;
            decimal dayRevenue = dayOrders
                .Where(o => !o.Status.Equals("Cancelled", StringComparison.OrdinalIgnoreCase))
                .Sum(o => o.Total);

            runningRevenueTotal += dayRevenue;
            runningOrdersTotal += orderCount;

            dailySales.Add(new
            {
                day = targetDate.Day,
                date = targetDate.ToString("MMM d"),
                fullDate = targetDate.ToString("yyyy-MM-dd"),
                weekday = targetDate.ToString("ddd"),
                revenue = Math.Round(dayRevenue, 2),
                orders = orderCount
            });
        }

        var averageDailyRevenue = Math.Round(runningRevenueTotal / 30m, 2);
        var averageDailyOrders = Math.Round(runningOrdersTotal / 30.0, 1);

        // 2. Weekly Day-of-Week Breakdown (real data: M, T, W, T, F, S, S)
        var dayNames = new[] { "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday" };
        var dayCodes = new[] { "M", "T", "W", "T", "F", "S", "S" };

        var weekdayCounts = new int[7];
        var weekdayRevenues = new decimal[7];

        for (int d = 0; d < 7; d++)
        {
            var dayOfWeek = (DayOfWeek)((d + 1) % 7);
            var matching = allOrders.Where(o => o.CreatedAt.DayOfWeek == dayOfWeek && !o.Status.Equals("Cancelled", StringComparison.OrdinalIgnoreCase)).ToList();
            weekdayCounts[d] = matching.Count;
            weekdayRevenues[d] = matching.Sum(o => o.Total);
        }

        var maxWeekdayOrders = weekdayCounts.Max();

        var weekdayStats = new List<object>();
        for (int d = 0; d < 7; d++)
        {
            int pct = maxWeekdayOrders > 0
                ? Math.Clamp((int)Math.Round((double)weekdayCounts[d] / maxWeekdayOrders * 100), 0, 100)
                : 0;

            weekdayStats.Add(new
            {
                code = dayCodes[d],
                day = dayNames[d],
                percentage = pct,
                orderCount = weekdayCounts[d],
                revenue = Math.Round(weekdayRevenues[d], 2)
            });
        }

        // 3. Category Breakdown (real data from OrderItems + Products)
        var categories = await _db.Categories.Include(c => c.Products).ToListAsync();
        var orderItems = await _db.OrderItems.Include(oi => oi.Product).ToListAsync();
        var totalQuantitySold = orderItems.Sum(oi => oi.Quantity);

        var categoryStats = categories.Select(c =>
        {
            var soldCount = orderItems.Where(oi => oi.Product?.CategoryId == c.Id).Sum(oi => oi.Quantity);
            var share = totalQuantitySold > 0
                ? (int)Math.Round((double)soldCount / totalQuantitySold * 100)
                : (totalProducts > 0 ? (int)Math.Round((double)c.Products.Count / totalProducts * 100) : 0);

            return new
            {
                name = c.Name,
                slug = c.Slug,
                productCount = c.Products.Count,
                orderShare = share
            };
        }).ToList();

        // 4. Order Status Distribution
        var statusCounts = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase)
        {
            ["Delivered"] = allOrders.Count(o => o.Status.Equals("Delivered", StringComparison.OrdinalIgnoreCase) || o.Status.Equals("Completed", StringComparison.OrdinalIgnoreCase)),
            ["Preparing"] = allOrders.Count(o => o.Status.Equals("Preparing", StringComparison.OrdinalIgnoreCase)),
            ["Ready"] = allOrders.Count(o => o.Status.Equals("Ready", StringComparison.OrdinalIgnoreCase)),
            ["Pending"] = allOrders.Count(o => o.Status.Equals("Pending", StringComparison.OrdinalIgnoreCase)),
            ["Cancelled"] = allOrders.Count(o => o.Status.Equals("Cancelled", StringComparison.OrdinalIgnoreCase))
        };

        // 5. Trend Percentage (last 15 days vs previous 15 days)
        var midDay = now.Date.AddDays(-14);
        var recentHalfRevenue = allOrders.Where(o => o.CreatedAt.Date >= midDay && !o.Status.Equals("Cancelled", StringComparison.OrdinalIgnoreCase)).Sum(o => o.Total);
        var prevHalfRevenue = allOrders.Where(o => o.CreatedAt.Date >= startDay && o.CreatedAt.Date < midDay && !o.Status.Equals("Cancelled", StringComparison.OrdinalIgnoreCase)).Sum(o => o.Total);

        string trendPercentage;
        if (prevHalfRevenue > 0)
        {
            var diff = ((recentHalfRevenue - prevHalfRevenue) / prevHalfRevenue) * 100;
            trendPercentage = diff >= 0 ? $"+{diff:0.#}%" : $"{diff:0.#}%";
        }
        else if (recentHalfRevenue > 0)
        {
            trendPercentage = "+100%";
        }
        else
        {
            trendPercentage = "0%";
        }

        // 6. Fulfillment Rate
        var validOrders = allOrders.Where(o => !o.Status.Equals("Cancelled", StringComparison.OrdinalIgnoreCase)).ToList();
        var deliveredCount = validOrders.Count(o => o.Status.Equals("Delivered", StringComparison.OrdinalIgnoreCase) || o.Status.Equals("Completed", StringComparison.OrdinalIgnoreCase));
        var fulfillmentRate = validOrders.Count > 0
            ? $"{Math.Round((double)deliveredCount / validOrders.Count * 100, 1)}%"
            : "100%";

        return Ok(new
        {
            totalProducts,
            totalCategories,
            totalOrders,
            totalUsers,
            totalRevenue = Math.Round(totalRevenue, 2),
            averageOrderValue = Math.Round(averageOrderValue, 2),
            averageDailyRevenue,
            averageDailyOrders,
            currentMonth = now.ToString("MMM yyyy"),
            trendPercentage,
            fulfillmentRate,
            dailySales,
            weekdayStats,
            categoryStats,
            statusCounts,
            recentOrders
        });
    }

    // --- STORE SETTINGS ---

    [HttpGet("settings")]
    public async Task<ActionResult<StoreSettingsResponse>> GetStoreSettings()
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

    [HttpPut("settings")]
    public async Task<ActionResult<StoreSettingsResponse>> UpdateStoreSettings(
        UpdateStoreSettingsRequest request
    )
    {
        if (request.DeliveryCharge is < 0 or > 100000)
        {
            return BadRequest(new
            {
                message = "Delivery charge must be between $0 and $100,000."
            });
        }

        if (request.MinimumOrderAmount is < 0 or > 100000)
        {
            return BadRequest(new { message = "Minimum order amount must be between $0 and $100,000." });
        }

        if (request.FreeDeliveryThreshold is < 0 or > 100000)
        {
            return BadRequest(new { message = "Free-delivery threshold must be between $0 and $100,000." });
        }

        if (request.EstimatedDeliveryMinutes is < 5 or > 240 ||
            request.PickupPreparationMinutes is < 5 or > 240)
        {
            return BadRequest(new { message = "Fulfilment times must be between 5 and 240 minutes." });
        }

        if (request.UsdToLkrRate is < 1 or > 10000)
        {
            return BadRequest(new { message = "USD to LKR rate must be between 1 and 10,000." });
        }

        var setting = await _db.StoreSettings
            .OrderBy(item => item.Id)
            .FirstOrDefaultAsync();

        if (setting is null)
        {
            setting = new StoreSetting();
            _db.StoreSettings.Add(setting);
        }

        setting.DeliveryCharge = request.DeliveryCharge;
        setting.MinimumOrderAmount = request.MinimumOrderAmount;
        setting.FreeDeliveryThreshold = request.FreeDeliveryThreshold;
        setting.IsAcceptingOrders = request.IsAcceptingOrders;
        setting.EstimatedDeliveryMinutes = request.EstimatedDeliveryMinutes;
        setting.PickupPreparationMinutes = request.PickupPreparationMinutes;
        setting.UsdToLkrRate = request.UsdToLkrRate;
        setting.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();

        return Ok(new StoreSettingsResponse(
            setting.DeliveryCharge,
            setting.MinimumOrderAmount,
            setting.FreeDeliveryThreshold,
            setting.IsAcceptingOrders,
            setting.EstimatedDeliveryMinutes,
            setting.PickupPreparationMinutes,
            setting.UsdToLkrRate,
            setting.UpdatedAt
        ));
    }

    // --- PRODUCTS ---

    [HttpPost("uploads/images")]
    [RequestSizeLimit(5 * 1024 * 1024)]
    public async Task<IActionResult> UploadImage(IFormFile? image)
    {
        if (image is null || image.Length == 0)
        {
            return BadRequest(new { message = "Choose an image to upload." });
        }

        if (image.Length > 5 * 1024 * 1024)
        {
            return BadRequest(new { message = "Images must be smaller than 5 MB." });
        }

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
        {
            return BadRequest(new { message = "The selected file is not a valid image." });
        }

        var webRoot = _environment.WebRootPath ?? Path.Combine(_environment.ContentRootPath, "wwwroot");
        var uploadDirectory = Path.Combine(webRoot, "uploads");
        Directory.CreateDirectory(uploadDirectory);

        var fileName = $"{Guid.NewGuid():N}{extension}";
        var filePath = Path.Combine(uploadDirectory, fileName);

        await using (var outputStream = System.IO.File.Create(filePath))
        {
            await inputStream.CopyToAsync(outputStream);
        }

        var imageUrl = $"{Request.Scheme}://{Request.Host}/uploads/{fileName}";
        return Ok(new { imageUrl });
    }

    [HttpGet("products")]
    public async Task<IActionResult> GetProducts()
    {
        var products = await _db.Products
            .Include(p => p.Category)
            .OrderByDescending(p => p.Id)
            .Select(p => new ProductResponse(
                p.Id,
                p.Name,
                p.Slug,
                p.Description,
                p.Price,
                p.ImageUrl,
                p.IsFeatured,
                p.IsAvailable,
                p.CategoryId,
                p.Category != null ? p.Category.Name : "",
                p.Category != null ? p.Category.Slug : ""
            ))
            .ToListAsync();
        return Ok(products);
    }

    [HttpPost("products")]
    public async Task<IActionResult> CreateProduct(UpsertProductRequest request)
    {
        var validationResult = await ValidateProductRequest(request);
        if (validationResult is not null) return validationResult;

        var product = new Product
        {
            Name = request.Name.Trim(),
            Slug = request.Slug.Trim().ToLowerInvariant(),
            Description = request.Description.Trim(),
            Price = request.Price,
            ImageUrl = request.ImageUrl,
            IsFeatured = request.IsFeatured,
            IsAvailable = request.IsAvailable,
            CategoryId = request.CategoryId
        };
        _db.Products.Add(product);
        await _db.SaveChangesAsync();
        return Ok(product);
    }

    [HttpPut("products/{id}")]
    public async Task<IActionResult> UpdateProduct(int id, UpsertProductRequest request)
    {
        var product = await _db.Products.FindAsync(id);
        if (product == null) return NotFound();

        var validationResult = await ValidateProductRequest(request, id);
        if (validationResult is not null) return validationResult;

        product.Name = request.Name.Trim();
        product.Slug = request.Slug.Trim().ToLowerInvariant();
        product.Description = request.Description.Trim();
        product.Price = request.Price;
        product.ImageUrl = request.ImageUrl;
        product.IsFeatured = request.IsFeatured;
        product.IsAvailable = request.IsAvailable;
        product.CategoryId = request.CategoryId;

        await _db.SaveChangesAsync();
        return Ok(product);
    }

    [HttpDelete("products/{id}")]
    public async Task<IActionResult> SoftDeleteProduct(int id)
    {
        var product = await _db.Products.FindAsync(id);
        if (product == null) return NotFound();
        product.IsAvailable = false;
        await _db.SaveChangesAsync();
        return Ok();
    }

    // --- CATEGORIES ---

    [HttpGet("categories")]
    public async Task<IActionResult> GetCategories()
    {
        var categories = await _db.Categories
            .Select(c => new
            {
                c.Id,
                c.Name,
                c.Slug,
                c.Description,
                c.ImageUrl,
                ProductCount = c.Products.Count
            })
            .ToListAsync();
        return Ok(categories);
    }

    [HttpPost("categories")]
    public async Task<IActionResult> CreateCategory(UpsertCategoryRequest request)
    {
        var validationResult = await ValidateCategoryRequest(request);
        if (validationResult is not null) return validationResult;

        var category = new Category
        {
            Name = request.Name.Trim(),
            Slug = request.Slug.Trim().ToLowerInvariant(),
            Description = request.Description.Trim(),
            ImageUrl = request.ImageUrl
        };
        _db.Categories.Add(category);
        await _db.SaveChangesAsync();
        return Ok(category);
    }

    [HttpPut("categories/{id}")]
    public async Task<IActionResult> UpdateCategory(int id, UpsertCategoryRequest request)
    {
        var category = await _db.Categories.FindAsync(id);
        if (category == null) return NotFound();

        var validationResult = await ValidateCategoryRequest(request, id);
        if (validationResult is not null) return validationResult;

        category.Name = request.Name.Trim();
        category.Slug = request.Slug.Trim().ToLowerInvariant();
        category.Description = request.Description.Trim();
        category.ImageUrl = request.ImageUrl;

        await _db.SaveChangesAsync();
        return Ok(category);
    }

    [HttpDelete("categories/{id}")]
    public async Task<IActionResult> DeleteCategory(int id)
    {
        var category = await _db.Categories.Include(c => c.Products).FirstOrDefaultAsync(c => c.Id == id);
        if (category == null) return NotFound();
        if (category.Products.Any()) return BadRequest(new { message = "Move or remove the products in this category before deleting it." });
        _db.Categories.Remove(category);
        await _db.SaveChangesAsync();
        return Ok();
    }

    // --- ORDERS ---

    [HttpGet("orders")]
    public async Task<IActionResult> GetOrders([FromQuery] string? status)
    {
        var query = _db.Orders.Include(o => o.Items).Include(o => o.User).AsQueryable();
        if (!string.IsNullOrEmpty(status))
        {
            query = query.Where(o => o.Status == status);
        }

        var orders = await query
            .OrderByDescending(o => o.CreatedAt)
            .Select(o => new AdminOrderResponse(
                o.Id,
                o.CustomerName,
                o.Phone,
                o.Address,
                o.OrderType,
                o.Status,
                o.DeliveryFee,
                o.Total,
                o.CreatedAt,
                o.User != null ? o.User.Email : "",
                o.User != null ? o.User.Name : "",
                o.Items.Select(i => new OrderItemResponse(i.ProductId, i.ProductName, i.UnitPrice, i.Quantity, i.UnitPrice * i.Quantity)).ToList()
            )).ToListAsync();

        return Ok(orders);
    }

    [HttpPut("orders/{id}/status")]
    public async Task<IActionResult> UpdateOrderStatus(int id, UpdateOrderStatusRequest request)
    {
        var order = await _db.Orders.FindAsync(id);
        if (order == null) return NotFound();
        if (!AllowedOrderStatuses.Contains(request.Status))
        {
            return BadRequest(new { message = "Invalid order status." });
        }

        order.Status = AllowedOrderStatuses.First(status =>
            status.Equals(request.Status, StringComparison.OrdinalIgnoreCase));
        await _db.SaveChangesAsync();
        return Ok();
    }

    // --- USERS ---

    [HttpGet("users")]
    public async Task<IActionResult> GetUsers()
    {
        var users = await _db.Users
            .Include(u => u.Orders)
            .OrderByDescending(u => u.CreatedAt)
            .Select(u => new AdminUserResponse(
                u.Id,
                u.Name,
                u.Email,
                u.Role,
                u.CreatedAt,
                u.Orders.Count
            )).ToListAsync();
        return Ok(users);
    }

    [HttpPut("users/{id}/role")]
    public async Task<IActionResult> UpdateUserRole(int id, [FromBody] string role)
    {
        var user = await _db.Users.FindAsync(id);
        if (user == null) return NotFound();
        if (role != "Admin" && role != "Customer") return BadRequest("Invalid role");

        var currentUserId = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (role == "Customer" && int.TryParse(currentUserId, out var signedInUserId) && id == signedInUserId)
            return BadRequest(new { message = "You cannot remove your own administrator access." });

        if (user.Role == "Admin" && role == "Customer" && await _db.Users.CountAsync(item => item.Role == "Admin") <= 1)
            return BadRequest(new { message = "At least one administrator is required." });

        user.Role = role;
        await _db.SaveChangesAsync();
        return Ok();
    }

    private async Task<IActionResult?> ValidateProductRequest(UpsertProductRequest request, int? currentId = null)
    {
        var name = request.Name?.Trim() ?? string.Empty;
        var slug = request.Slug?.Trim().ToLowerInvariant() ?? string.Empty;

        if (name.Length is < 2 or > 120)
            return BadRequest(new { message = "Product name must be between 2 and 120 characters." });
        if (slug.Length is < 2 or > 150 || slug.Any(character => !(char.IsLetterOrDigit(character) || character == '-')))
            return BadRequest(new { message = "Use only lowercase letters, numbers and hyphens in the slug." });
        if (request.Price <= 0 || request.Price > 100000)
            return BadRequest(new { message = "Enter a valid product price." });
        if (string.IsNullOrWhiteSpace(request.ImageUrl))
            return BadRequest(new { message = "Add a product image." });
        if (!await _db.Categories.AnyAsync(category => category.Id == request.CategoryId))
            return BadRequest(new { message = "Choose a valid category." });
        if (await _db.Products.AnyAsync(product => product.Slug == slug && product.Id != currentId))
            return Conflict(new { message = "That product slug is already in use." });

        return null;
    }

    private async Task<IActionResult?> ValidateCategoryRequest(UpsertCategoryRequest request, int? currentId = null)
    {
        var name = request.Name?.Trim() ?? string.Empty;
        var slug = request.Slug?.Trim().ToLowerInvariant() ?? string.Empty;

        if (name.Length is < 2 or > 80)
            return BadRequest(new { message = "Category name must be between 2 and 80 characters." });
        if (slug.Length is < 2 or > 100 || slug.Any(character => !(char.IsLetterOrDigit(character) || character == '-')))
            return BadRequest(new { message = "Use only lowercase letters, numbers and hyphens in the slug." });
        if (string.IsNullOrWhiteSpace(request.ImageUrl))
            return BadRequest(new { message = "Add a category image." });
        if (await _db.Categories.AnyAsync(category => category.Slug == slug && category.Id != currentId))
            return Conflict(new { message = "That category slug is already in use." });

        return null;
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
            return bytesRead >= 12 &&
                header[..4].SequenceEqual("RIFF"u8.ToArray()) &&
                header[8..12].SequenceEqual("WEBP"u8.ToArray());

        if (bytesRead >= 3 && header[0] == 0xFF && header[1] == 0xD8 && header[2] == 0xFF)
            return true;
        if (bytesRead >= 8 && header[..8].SequenceEqual(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A }))
            return true;
        if (bytesRead >= 12 && header[..4].SequenceEqual("RIFF"u8.ToArray()) && header[8..12].SequenceEqual("WEBP"u8.ToArray()))
            return true;

        return false;
    }
}
