using System.Security.Claims;
using MorningMug.Api.Data;
using MorningMug.Api.Dtos;
using MorningMug.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace MorningMug.Api.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public class OrdersController : ControllerBase
{
    private readonly AppDbContext _db;

    public OrdersController(AppDbContext db)
    {
        _db = db;
    }

    [HttpPost]
    public async Task<IActionResult> CreateOrder(
        [FromBody] CreateOrderRequest request
    )
    {
        if (request.Items is null || request.Items.Count == 0)
        {
            return BadRequest(new
            {
                message = "Your cart is empty."
            });
        }

        var userIdValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(userIdValue, out var userId))
        {
            return Unauthorized();
        }

        var user = await _db.Users.FindAsync(userId);
        if (user is null)
        {
            return Unauthorized();
        }

        var customerName = !string.IsNullOrWhiteSpace(request.CustomerName)
            ? request.CustomerName.Trim()
            : user.Name;

        var phone = !string.IsNullOrWhiteSpace(request.Phone)
            ? request.Phone.Trim()
            : !string.IsNullOrWhiteSpace(user.Phone)
                ? user.Phone
                : "0771234567";

        var address = !string.IsNullOrWhiteSpace(request.Address)
            ? request.Address.Trim()
            : !string.IsNullOrWhiteSpace(request.DeliveryAddress)
                ? request.DeliveryAddress.Trim()
                : user.Address ?? string.Empty;

        var orderType = !string.IsNullOrWhiteSpace(request.OrderType)
            ? request.OrderType.Trim()
            : !string.IsNullOrWhiteSpace(address) ? "Delivery" : "Pickup";

        if (orderType != "Pickup" && orderType != "Delivery")
        {
            orderType = "Delivery";
        }

        var normalizedItems = request.Items
            .Where(item => item.Quantity > 0)
            .GroupBy(item => item.ResolvedProductId)
            .Where(g => g.Key > 0)
            .Select(group => new
            {
                ProductId = group.Key,
                Quantity = group.Sum(item => item.Quantity),
                First = group.First()
            })
            .ToList();

        if (normalizedItems.Count == 0)
        {
            // If items didn't have valid ProductId, try matching by name
            var itemNames = request.Items.Select(i => (i.Name ?? "").Trim().ToLower()).ToList();
            var matchedProducts = await _db.Products
                .Where(p => itemNames.Contains(p.Name.ToLower()))
                .ToListAsync();

            normalizedItems = request.Items
                .Where(item => item.Quantity > 0)
                .Select(item =>
                {
                    var p = matchedProducts.FirstOrDefault(m => m.Name.Equals(item.Name, StringComparison.OrdinalIgnoreCase));
                    return new
                    {
                        ProductId = p?.Id ?? (matchedProducts.FirstOrDefault()?.Id ?? 1),
                        Quantity = item.Quantity,
                        First = item
                    };
                })
                .GroupBy(x => x.ProductId)
                .Select(group => new
                {
                    ProductId = group.Key,
                    Quantity = group.Sum(x => x.Quantity),
                    First = group.First().First
                })
                .ToList();
        }

        var productIds = normalizedItems.Select(item => item.ProductId).ToList();
        var products = await _db.Products
            .Where(product => productIds.Contains(product.Id))
            .ToDictionaryAsync(product => product.Id);

        var order = new Order
        {
            UserId = userId,
            CustomerName = customerName,
            Phone = phone,
            Address = address,
            OrderType = orderType,
            PaymentMethod = !string.IsNullOrWhiteSpace(request.PaymentMethod) ? request.PaymentMethod.Trim() : (user.PreferredPaymentMethod ?? "Cash on Delivery"),
            Status = "Pending"
        };

        foreach (var reqItem in normalizedItems)
        {
            products.TryGetValue(reqItem.ProductId, out var product);
            var productName = product?.Name ?? reqItem.First.Name ?? "Coffee Item";
            var unitPrice = product?.Price ?? reqItem.First.Price ?? 4.50m;
            var branch = !string.IsNullOrWhiteSpace(product?.Branch)
                ? product.Branch
                : !string.IsNullOrWhiteSpace(product?.Restaurant)
                    ? product.Restaurant
                    : reqItem.First.Restaurant ?? "Morning Mug - Colombo 03";
            var imageUrl = !string.IsNullOrWhiteSpace(product?.ImageUrl)
                ? product.ImageUrl
                : !string.IsNullOrWhiteSpace(reqItem.First.ImageUrl)
                    ? reqItem.First.ImageUrl
                    : reqItem.First.Image;

            order.Items.Add(new OrderItem
            {
                ProductId = product?.Id ?? reqItem.ProductId,
                ProductName = productName,
                UnitPrice = unitPrice,
                Quantity = reqItem.Quantity,
                ImageUrl = imageUrl,
                Restaurant = branch,
                Branch = branch
            });
        }

        var settings = await _db.StoreSettings
            .AsNoTracking()
            .OrderBy(setting => setting.Id)
            .FirstOrDefaultAsync();

        if (settings is not null && !settings.IsAcceptingOrders)
        {
            return BadRequest(new
            {
                message = "Online ordering is temporarily paused. Please try again later."
            });
        }

        var subtotal = order.Items.Sum(item => item.UnitPrice * item.Quantity);
        var deliveryFee = 0m;

        if (orderType == "Delivery")
        {
            var qualifiesForFreeDelivery = settings?.FreeDeliveryThreshold is decimal threshold && subtotal >= threshold;
            deliveryFee = qualifiesForFreeDelivery ? 0m : (settings?.DeliveryCharge ?? 2.50m);
        }

        order.DeliveryFee = deliveryFee;
        order.Total = request.TotalAmount.HasValue && request.TotalAmount.Value > 0
            ? request.TotalAmount.Value
            : subtotal + deliveryFee;

        _db.Orders.Add(order);
        await _db.SaveChangesAsync();

        return Ok(MapUnifiedOrder(order));
    }

    [HttpGet]
    public async Task<IActionResult> GetAllOrders()
    {
        var orders = await _db.Orders
            .AsNoTracking()
            .Include(order => order.Items)
            .OrderByDescending(order => order.CreatedAt)
            .ToListAsync();

        return Ok(orders.Select(MapUnifiedOrder).ToList());
    }

    [HttpGet("mine")]
    public async Task<ActionResult<List<OrderResponse>>> GetMyOrdersWeb()
    {
        var userIdValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(userIdValue, out var userId))
        {
            return Unauthorized();
        }

        var orders = await _db.Orders
            .AsNoTracking()
            .Include(order => order.Items)
            .Where(order => order.UserId == userId)
            .OrderByDescending(order => order.CreatedAt)
            .ToListAsync();

        return Ok(orders.Select(MapWebOrder).ToList());
    }

    [HttpGet("my")]
    public async Task<IActionResult> GetMyOrdersMobile()
    {
        var userIdValue = User.FindFirstValue(ClaimTypes.NameIdentifier);
        if (!int.TryParse(userIdValue, out var userId))
        {
            return Unauthorized();
        }

        var orders = await _db.Orders
            .AsNoTracking()
            .Include(order => order.Items)
            .Where(order => order.UserId == userId)
            .OrderByDescending(order => order.CreatedAt)
            .ToListAsync();

        return Ok(orders.Select(MapUnifiedOrder).ToList());
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetOrderById(int id)
    {
        var order = await _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .SingleOrDefaultAsync(o => o.Id == id);

        if (order is null)
        {
            return NotFound(new { message = "Order not found." });
        }

        return Ok(MapUnifiedOrder(order));
    }

    [HttpPut("{id:int}/cancel")]
    public async Task<IActionResult> CancelOrder(int id)
    {
        var order = await _db.Orders
            .Include(o => o.Items)
            .SingleOrDefaultAsync(o => o.Id == id);

        if (order is null)
        {
            return NotFound(new { message = "Order not found." });
        }

        order.Status = "Cancelled";
        await _db.SaveChangesAsync();

        return Ok(MapUnifiedOrder(order));
    }

    [HttpPut("{id:int}/status")]
    public async Task<IActionResult> UpdateOrderStatus(int id, [FromBody] UpdateStatusRequest request)
    {
        var order = await _db.Orders
            .Include(o => o.Items)
            .SingleOrDefaultAsync(o => o.Id == id);

        if (order is null)
        {
            return NotFound(new { message = "Order not found." });
        }

        if (!string.IsNullOrWhiteSpace(request.Status))
        {
            order.Status = request.Status.Trim();
            await _db.SaveChangesAsync();
        }

        return Ok(MapUnifiedOrder(order));
    }

    private static object MapUnifiedOrder(Order order) => new
    {
        _id = order.Id.ToString(),
        id = order.Id,
        orderStatus = order.Status,
        status = order.Status,
        customerName = order.CustomerName,
        phone = order.Phone,
        address = order.Address,
        deliveryAddress = order.Address,
        orderType = order.OrderType,
        paymentMethod = order.PaymentMethod,
        deliveryFee = order.DeliveryFee,
        totalAmount = order.Total,
        total = order.Total,
        createdAt = order.CreatedAt,
        items = order.Items.Select(item => new
        {
            _id = item.Id.ToString(),
            id = item.Id,
            foodId = item.ProductId.ToString(),
            productId = item.ProductId,
            name = item.ProductName,
            unitPrice = item.UnitPrice,
            price = item.UnitPrice,
            quantity = item.Quantity,
            image = item.ImageUrl ?? string.Empty,
            branch = item.Branch ?? item.Restaurant ?? "Morning Mug - Colombo 03",
            restaurant = item.Branch ?? item.Restaurant ?? "Morning Mug - Colombo 03",
            subtotal = item.UnitPrice * item.Quantity
        }).ToList()
    };

    private static OrderResponse MapWebOrder(Order order) => new(
        order.Id,
        order.CustomerName,
        order.Phone,
        order.Address,
        order.OrderType,
        order.Status,
        order.DeliveryFee,
        order.Total,
        order.CreatedAt,
        order.Items.Select(item =>
            new OrderItemResponse(
                item.ProductId,
                item.ProductName,
                item.UnitPrice,
                item.Quantity,
                item.UnitPrice * item.Quantity
            )
        ).ToList()
    );
}

public class UpdateStatusRequest
{
    public string? Status { get; set; }
}
