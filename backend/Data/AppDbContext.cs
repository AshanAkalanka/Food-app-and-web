using Microsoft.EntityFrameworkCore;
using MorningMug.Api.Models;

namespace MorningMug.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    public DbSet<ApplicationUser> Users => Set<ApplicationUser>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Product> Products => Set<Product>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();
    public DbSet<StoreSetting> StoreSettings => Set<StoreSetting>();
    public DbSet<ContactMessage> ContactMessages => Set<ContactMessage>();
    public DbSet<Coupon> Coupons => Set<Coupon>();
    public DbSet<Restaurant> Restaurants => Set<Restaurant>();
    public DbSet<Branch> Branches => Set<Branch>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // User table
        modelBuilder.Entity<ApplicationUser>(entity =>
        {
            entity.HasKey(user => user.Id);

            entity.HasIndex(user => user.Email)
                .IsUnique();

            entity.Property(user => user.Name)
                .HasMaxLength(100)
                .IsRequired();

            entity.Property(user => user.Email)
                .HasMaxLength(180)
                .IsRequired();

            entity.Property(user => user.PasswordHash)
                .IsRequired();

            entity.Property(user => user.Role)
                .HasMaxLength(30)
                .IsRequired();

            entity.Property(user => user.ProfileImageUrl)
                .HasMaxLength(1000);

            entity.Property(user => user.Phone)
                .HasMaxLength(30);

            entity.Property(user => user.Address)
                .HasMaxLength(500);

            entity.Property(user => user.PreferredPaymentMethod)
                .HasMaxLength(50);
        });

        // Category table
        modelBuilder.Entity<Category>(entity =>
        {
            entity.HasKey(category => category.Id);

            entity.HasIndex(category => category.Slug)
                .IsUnique();

            entity.Property(category => category.Name)
                .HasMaxLength(80)
                .IsRequired();

            entity.Property(category => category.Slug)
                .HasMaxLength(100)
                .IsRequired();

            entity.Property(category => category.Description)
                .HasMaxLength(500);

            entity.Property(category => category.ImageUrl)
                .HasMaxLength(1000);

            entity.Property(category => category.IsActive)
                .HasDefaultValue(true);
        });

        // Product table
        modelBuilder.Entity<Product>(entity =>
        {
            entity.HasKey(product => product.Id);

            entity.HasIndex(product => product.Slug)
                .IsUnique();

            entity.Property(product => product.Name)
                .HasMaxLength(120)
                .IsRequired();

            entity.Property(product => product.Slug)
                .HasMaxLength(150)
                .IsRequired();

            entity.Property(product => product.Description)
                .HasMaxLength(1000);

            entity.Property(product => product.ImageUrl)
                .HasMaxLength(1000);

            entity.Property(product => product.Price)
                .HasPrecision(10, 2);

            entity.Property(product => product.Rating)
                .HasPrecision(3, 2);

            entity.Property(product => product.Restaurant)
                .HasMaxLength(120);

            entity.Property(product => product.Branch)
                .HasMaxLength(120);

            entity.HasOne(product => product.Category)
                .WithMany(category => category.Products)
                .HasForeignKey(product => product.CategoryId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // Order table
        modelBuilder.Entity<Order>(entity =>
        {
            entity.HasKey(order => order.Id);

            entity.Property(order => order.CustomerName)
                .HasMaxLength(100)
                .IsRequired();

            entity.Property(order => order.Phone)
                .HasMaxLength(30)
                .IsRequired();

            entity.Property(order => order.Address)
                .HasMaxLength(500);

            entity.Property(order => order.OrderType)
                .HasMaxLength(30)
                .IsRequired();

            entity.Property(order => order.Status)
                .HasMaxLength(30)
                .IsRequired();

            entity.Property(order => order.PaymentMethod)
                .HasMaxLength(50);

            entity.Property(order => order.Total)
                .HasPrecision(10, 2);

            entity.Property(order => order.DeliveryFee)
                .HasPrecision(10, 2);

            entity.HasOne(order => order.User)
                .WithMany(user => user.Orders)
                .HasForeignKey(order => order.UserId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // Order item table
        modelBuilder.Entity<OrderItem>(entity =>
        {
            entity.HasKey(item => item.Id);

            entity.Property(item => item.ProductName)
                .HasMaxLength(120)
                .IsRequired();

            entity.Property(item => item.UnitPrice)
                .HasPrecision(10, 2);

            entity.Property(item => item.ImageUrl)
                .HasMaxLength(1000);

            entity.Property(item => item.Restaurant)
                .HasMaxLength(120);

            entity.Property(item => item.Branch)
                .HasMaxLength(120);

            entity.HasOne(item => item.Order)
                .WithMany(order => order.Items)
                .HasForeignKey(item => item.OrderId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(item => item.Product)
                .WithMany()
                .HasForeignKey(item => item.ProductId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<StoreSetting>(entity =>
        {
            entity.HasKey(setting => setting.Id);

            entity.Property(setting => setting.DeliveryCharge)
                .HasPrecision(10, 2);

            entity.Property(setting => setting.MinimumOrderAmount)
                .HasPrecision(10, 2);

            entity.Property(setting => setting.FreeDeliveryThreshold)
                .HasPrecision(10, 2);

            entity.Property(setting => setting.UsdToLkrRate)
                .HasPrecision(12, 4);
        });

        modelBuilder.Entity<ContactMessage>(entity =>
        {
            entity.HasKey(message => message.Id);

            entity.Property(message => message.Name)
                .HasMaxLength(100)
                .IsRequired();

            entity.Property(message => message.Email)
                .HasMaxLength(180)
                .IsRequired();

            entity.Property(message => message.Message)
                .HasMaxLength(3000)
                .IsRequired();
        });

        modelBuilder.Entity<Coupon>(entity =>
        {
            entity.HasKey(coupon => coupon.Id);

            entity.HasIndex(coupon => coupon.Code)
                .IsUnique();

            entity.Property(coupon => coupon.Code)
                .HasMaxLength(50)
                .IsRequired();

            entity.Property(coupon => coupon.Description)
                .HasMaxLength(500);

            entity.Property(coupon => coupon.DiscountType)
                .HasMaxLength(30)
                .IsRequired();

            entity.Property(coupon => coupon.DiscountValue)
                .HasPrecision(10, 2);

            entity.Property(coupon => coupon.MinimumOrderAmount)
                .HasPrecision(10, 2);
        });

        modelBuilder.Entity<Restaurant>(entity =>
        {
            entity.HasKey(restaurant => restaurant.Id);

            entity.Property(restaurant => restaurant.Name)
                .HasMaxLength(120)
                .IsRequired();

            entity.Property(restaurant => restaurant.Type)
                .HasMaxLength(120);

            entity.Property(restaurant => restaurant.Cuisine)
                .HasMaxLength(120);

            entity.Property(restaurant => restaurant.Description)
                .HasMaxLength(1000);

            entity.Property(restaurant => restaurant.Image)
                .HasMaxLength(1000);

            entity.Property(restaurant => restaurant.BannerImage)
                .HasMaxLength(1000);

            entity.Property(restaurant => restaurant.Address)
                .HasMaxLength(500);

            entity.Property(restaurant => restaurant.Rating)
                .HasPrecision(3, 2);

            entity.Property(restaurant => restaurant.DeliveryFee)
                .HasPrecision(10, 2);

            entity.Property(restaurant => restaurant.MinimumOrder)
                .HasPrecision(10, 2);
        });

        modelBuilder.Entity<Branch>(entity =>
        {
            entity.HasKey(branch => branch.Id);

            entity.Property(branch => branch.Name)
                .HasMaxLength(120)
                .IsRequired();

            entity.Property(branch => branch.Type)
                .HasMaxLength(120);

            entity.Property(branch => branch.Cuisine)
                .HasMaxLength(120);

            entity.Property(branch => branch.Description)
                .HasMaxLength(1000);

            entity.Property(branch => branch.Image)
                .HasMaxLength(1000);

            entity.Property(branch => branch.BannerImage)
                .HasMaxLength(1000);

            entity.Property(branch => branch.Address)
                .HasMaxLength(500);

            entity.Property(branch => branch.Rating)
                .HasPrecision(3, 2);

            entity.Property(branch => branch.DeliveryFee)
                .HasPrecision(10, 2);

            entity.Property(branch => branch.MinimumOrder)
                .HasPrecision(10, 2);
        });
    }
}
