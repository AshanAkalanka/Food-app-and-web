using MorningMug.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace MorningMug.Api.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(
        IServiceProvider services
    )
    {
        var db = services.GetRequiredService<AppDbContext>();

        var passwordHasher =
            services.GetRequiredService<
                IPasswordHasher<ApplicationUser>
            >();

        var existingAdmin = await db.Users.FirstOrDefaultAsync(u => u.Email == "admin@email.com");
        if (existingAdmin is null)
        {
            var admin = new ApplicationUser
            {
                Name = "Admin User",
                Email = "admin@email.com",
                Role = "Admin",
                Phone = "0771234567",
                Address = "Colombo, 00000, Sri Lanka",
                PreferredPaymentMethod = "Cash on Delivery"
            };
            admin.PasswordHash = passwordHasher.HashPassword(admin, "12345678");
            db.Users.Add(admin);
        }
        else
        {
            if (string.IsNullOrWhiteSpace(existingAdmin.Phone)) existingAdmin.Phone = "0771234567";
            existingAdmin.Address = "Colombo, 00000, Sri Lanka";
            if (string.IsNullOrWhiteSpace(existingAdmin.PreferredPaymentMethod)) existingAdmin.PreferredPaymentMethod = "Cash on Delivery";
            existingAdmin.PasswordHash = passwordHasher.HashPassword(existingAdmin, "12345678");
        }

        var existingCustomer = await db.Users.FirstOrDefaultAsync(u => u.Email == "user@email.com");
        if (existingCustomer is null)
        {
            var customer = new ApplicationUser
            {
                Name = "Customer User",
                Email = "user@email.com",
                Role = "Customer",
                Phone = "0777654321",
                Address = "Colombo, 00000, Sri Lanka",
                PreferredPaymentMethod = "Cash on Delivery"
            };
            customer.PasswordHash = passwordHasher.HashPassword(customer, "12345678");
            db.Users.Add(customer);
        }
        else
        {
            if (string.IsNullOrWhiteSpace(existingCustomer.Phone)) existingCustomer.Phone = "0777654321";
            existingCustomer.PasswordHash = passwordHasher.HashPassword(existingCustomer, "12345678");
        }

        var defaultCategories = new[]
        {
            new Category
            {
                Name = "Hot Coffee",
                Slug = "hot-coffee",
                Description = "Espresso classics and comforting cups, handcrafted to order.",
                ImageUrl = "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=1200&q=85",
                IsActive = true
            },
            new Category
            {
                Name = "Cold Coffee",
                Slug = "cold-coffee",
                Description = "Smooth iced coffees and chilled favourites for warmer days.",
                ImageUrl = "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=1200&q=85",
                IsActive = true
            },
            new Category
            {
                Name = "Tea & Refreshers",
                Slug = "tea-refreshers",
                Description = "Bright teas, cool refreshers and easy-drinking alternatives.",
                ImageUrl = "https://images.unsplash.com/photo-1556881286-fc6915169721?auto=format&fit=crop&w=1200&q=85",
                IsActive = true
            },
            new Category
            {
                Name = "Bakery & Bites",
                Slug = "bakery-bites",
                Description = "Fresh pastries and satisfying bites made to pair with your drink.",
                ImageUrl = "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=1200&q=85",
                IsActive = true
            }
        };

        var existingCategorySlugs = (await db.Categories
            .Select(category => category.Slug)
            .ToListAsync())
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        foreach (var category in defaultCategories)
        {
            if (!existingCategorySlugs.Contains(category.Slug))
            {
                db.Categories.Add(category);
            }
        }

        await db.SaveChangesAsync();

        var categoryIds = await db.Categories
            .ToDictionaryAsync(
                category => category.Slug,
                category => category.Id
            );

        var defaultProducts = new[]
        {
            new Product
            {
                Name = "House Filter Coffee",
                Slug = "house-filter-coffee",
                Description = "Freshly brewed house coffee with a rounded aroma and an easy, clean finish.",
                Price = 1350.00m,
                ImageUrl = "http://localhost:5184/uploads/e3cf33a0c2cc4ae0839dc7d3357a2254.jpg",
                IsFeatured = true,
                IsAvailable = true,
                Rating = 4.8m,
                Stock = 99,
                Branch = "Morning Mug - Colombo 03",
                Restaurant = "Morning Mug - Colombo 03",
                CategoryId = categoryIds["hot-coffee"]
            },
            new Product
            {
                Name = "Classic Americano",
                Slug = "classic-americano",
                Description = "Rich espresso lengthened with hot water for a smooth and balanced black coffee.",
                Price = 1250.00m,
                ImageUrl = "http://localhost:5184/uploads/4c3ba4d62cc845d582a89eb1dc751965.jpg",
                IsFeatured = true,
                IsAvailable = true,
                Rating = 4.7m,
                Stock = 99,
                Branch = "Morning Mug - Colombo 03",
                Restaurant = "Morning Mug - Colombo 03",
                CategoryId = categoryIds["hot-coffee"]
            },
            new Product
            {
                Name = "Cold Brew",
                Slug = "cold-brew",
                Description = "Slow-steeped coffee with a mellow body, clean finish and naturally sweet character.",
                Price = 1500.00m,
                ImageUrl = "http://localhost:5184/uploads/559f3a61183e4c4594d1c40967c62457.jpg",
                IsFeatured = true,
                IsAvailable = true,
                Rating = 4.9m,
                Stock = 99,
                Branch = "Morning Mug - Colombo 03",
                Restaurant = "Morning Mug - Colombo 03",
                CategoryId = categoryIds["cold-coffee"]
            },
            new Product
            {
                Name = "Iced Latte",
                Slug = "iced-latte",
                Description = "Chilled espresso poured over ice and finished with smooth, creamy milk.",
                Price = 1650.00m,
                ImageUrl = "http://localhost:5184/uploads/0033f5c5eff94704a39f978b14d44b95.jpg",
                IsFeatured = true,
                IsAvailable = true,
                Rating = 4.9m,
                Stock = 99,
                Branch = "Morning Mug - Colombo 03",
                Restaurant = "Morning Mug - Colombo 03",
                CategoryId = categoryIds["cold-coffee"]
            },
            new Product
            {
                Name = "Iced Hibiscus Berry Tea",
                Slug = "iced-hibiscus-berry-tea",
                Description = "Refreshing brewed hibiscus tea infused with wild berries and served chilled over ice.",
                Price = 1450.00m,
                ImageUrl = "https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=1200&q=85",
                IsFeatured = true,
                IsAvailable = true,
                Rating = 4.8m,
                Stock = 99,
                Branch = "Morning Mug - Colombo 03",
                Restaurant = "Morning Mug - Colombo 03",
                CategoryId = categoryIds["tea-refreshers"]
            },
            new Product
            {
                Name = "Matcha Green Tea Latte",
                Slug = "matcha-green-tea-latte",
                Description = "Smooth Japanese matcha whisked with steamed milk and a touch of sweetness.",
                Price = 1600.00m,
                ImageUrl = "https://images.unsplash.com/photo-1536256263959-770b48d82b0a?auto=format&fit=crop&w=1200&q=85",
                IsFeatured = true,
                IsAvailable = true,
                Rating = 4.9m,
                Stock = 99,
                Branch = "Morning Mug - Colombo 03",
                Restaurant = "Morning Mug - Colombo 03",
                CategoryId = categoryIds["tea-refreshers"]
            },
            new Product
            {
                Name = "Artisan Butter Croissant",
                Slug = "artisan-butter-croissant",
                Description = "Flaky, golden layered French pastry baked fresh daily with pure butter.",
                Price = 1200.00m,
                ImageUrl = "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=1200&q=85",
                IsFeatured = true,
                IsAvailable = true,
                Rating = 4.8m,
                Stock = 99,
                Branch = "Morning Mug - Colombo 03",
                Restaurant = "Morning Mug - Colombo 03",
                CategoryId = categoryIds["bakery-bites"]
            }
        };

        var existingProductSlugs = (await db.Products
            .Select(product => product.Slug)
            .ToListAsync())
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        foreach (var product in defaultProducts)
        {
            if (!existingProductSlugs.Contains(product.Slug))
            {
                db.Products.Add(product);
            }
        }

        await db.SaveChangesAsync();

        var productsToUpdate = await db.Products.ToListAsync();
        foreach (var p in productsToUpdate)
        {
            if (string.IsNullOrEmpty(p.Restaurant)) p.Restaurant = "Morning Mug - Colombo 03";
            if (string.IsNullOrEmpty(p.Branch)) p.Branch = "Morning Mug - Colombo 03";
            if (p.Stock == 0) p.Stock = 99;
            if (p.Rating == 0) p.Rating = 4.8m;
            if (p.Price < 100m) p.Price = Math.Round(p.Price * 300m, 2);
        }
        if (productsToUpdate.Count > 0)
        {
            await db.SaveChangesAsync();
        }

        var ordersToUpdate = await db.Orders.ToListAsync();
        foreach (var ord in ordersToUpdate)
        {
            if (ord.Total > 0 && ord.Total < 100m)
            {
                ord.Total = Math.Round(ord.Total * 300m, 2);
                if (ord.DeliveryFee > 0 && ord.DeliveryFee < 50m) ord.DeliveryFee = 250m;
            }
        }
        if (ordersToUpdate.Count > 0)
        {
            await db.SaveChangesAsync();
        }

        var setting = await db.StoreSettings.FirstOrDefaultAsync();
        if (setting is null)
        {
            db.StoreSettings.Add(new StoreSetting
            {
                DeliveryCharge = 250.00m,
                MinimumOrderAmount = 0m,
                FreeDeliveryThreshold = 2500.00m,
                IsAcceptingOrders = true,
                EstimatedDeliveryMinutes = 35,
                PickupPreparationMinutes = 15,
                UsdToLkrRate = 1m
            });
            await db.SaveChangesAsync();
        }
        else
        {
            if (setting.DeliveryCharge < 50m) setting.DeliveryCharge = 250.00m;
            if (setting.FreeDeliveryThreshold.HasValue && setting.FreeDeliveryThreshold < 500m) setting.FreeDeliveryThreshold = 2500.00m;
            await db.SaveChangesAsync();
        }

        var branchesToUpdate = await db.Branches.ToListAsync();
        if (branchesToUpdate.Count == 0)
        {
            db.Branches.AddRange(
                new Branch
                {
                    Name = "Morning Mug - Colombo 03",
                    Type = "Flagship Cafe & Roastery",
                    Cuisine = "Specialty Coffee & Pastries",
                    Description = "Artisan coffee, fresh pastries, and comforting cups handcrafted to order.",
                    Image = "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
                    BannerImage = "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
                    Address = "Colombo, 00000, Sri Lanka",
                    Rating = 4.9m,
                    DeliveryTime = 25,
                    DeliveryFee = 250.00m,
                    MinimumOrder = 0m,
                    SortOrder = 1,
                    IsActive = true
                },
                new Branch
                {
                    Name = "Morning Mug - Kandy City Center",
                    Type = "Cafe & Espresso Bar",
                    Cuisine = "Artisan Brews & Quick Bites",
                    Description = "Signature espresso drinks and bakery favourites in the hill capital.",
                    Image = "http://localhost:5184/uploads/logo.png",
                    BannerImage = "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1200&q=85",
                    Address = "Level 2, Kandy City Centre, Kandy",
                    Rating = 4.8m,
                    DeliveryTime = 30,
                    DeliveryFee = 300.00m,
                    MinimumOrder = 0m,
                    SortOrder = 2,
                    IsActive = true
                },
                new Branch
                {
                    Name = "Morning Mug - Galle Fort",
                    Type = "Heritage Coastal Cafe",
                    Cuisine = "Cold Brews & Artisan Treats",
                    Description = "Coastal ambience paired with slow-steeped cold brews and warm croissants.",
                    Image = "https://images.unsplash.com/photo-1613274554329-70f997f5789f?q=80&w=687&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
                    BannerImage = "https://images.unsplash.com/photo-1613274554329-70f997f5789f?q=80&w=687&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
                    Address = "18 Church Street, Galle Fort",
                    Rating = 4.9m,
                    DeliveryTime = 20,
                    DeliveryFee = 200.00m,
                    MinimumOrder = 0m,
                    SortOrder = 3,
                    IsActive = true
                }
            );
            await db.SaveChangesAsync();
        }
        else
        {
            foreach (var b in branchesToUpdate)
            {
                if (b.DeliveryFee < 50m) b.DeliveryFee = 250.00m;
            }
            await db.SaveChangesAsync();
        }

        if (!await db.Restaurants.AnyAsync())
        {
            db.Restaurants.Add(new Restaurant
            {
                Name = "Morning Mug - Colombo 03",
                Type = "Flagship Cafe & Roastery",
                Cuisine = "Specialty Coffee & Pastries",
                Description = "Artisan coffee, fresh pastries, and comforting cups handcrafted to order.",
                Image = "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
                BannerImage = "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=NHwxMjA3fDA%3D",
                Address = "Colombo, 00000, Sri Lanka",
                Rating = 4.9m,
                DeliveryTime = 25,
                DeliveryFee = 250.00m,
                MinimumOrder = 0m,
                SortOrder = 1,
                IsActive = true
            });
            await db.SaveChangesAsync();
        }

        var couponsToUpdate = await db.Coupons.ToListAsync();
        if (couponsToUpdate.Count == 0)
        {
            db.Coupons.AddRange(
                new Coupon
                {
                    Code = "WELCOME10",
                    Description = "10% off your first handcrafted coffee order!",
                    DiscountType = "percent",
                    DiscountValue = 10,
                    MinimumOrderAmount = 1000,
                    IsActive = true
                },
                new Coupon
                {
                    Code = "FREESHIP",
                    Description = "Free delivery on orders over Rs. 2,500",
                    DiscountType = "free_shipping",
                    DiscountValue = 0,
                    MinimumOrderAmount = 2500,
                    IsActive = true
                },
                new Coupon
                {
                    Code = "COFFEE250",
                    Description = "Flat Rs. 250 discount on orders over Rs. 1,500",
                    DiscountType = "flat",
                    DiscountValue = 250,
                    MinimumOrderAmount = 1500,
                    IsActive = true
                }
            );
            await db.SaveChangesAsync();
        }
        else
        {
            foreach (var c in couponsToUpdate)
            {
                if (c.Code == "FREESHIP" && c.MinimumOrderAmount < 500)
                {
                    c.Description = "Free delivery on orders over Rs. 2,500";
                    c.MinimumOrderAmount = 2500;
                }
                if (c.Code == "COFFEE5")
                {
                    c.Code = "COFFEE250";
                    c.Description = "Flat Rs. 250 discount on orders over Rs. 1,500";
                    c.DiscountValue = 250;
                    c.MinimumOrderAmount = 1500;
                }
                if (c.Code == "WELCOME10" && c.MinimumOrderAmount < 100)
                {
                    c.MinimumOrderAmount = 1000;
                }
            }
            await db.SaveChangesAsync();
        }
    }
}
