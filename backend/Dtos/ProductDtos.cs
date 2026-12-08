namespace MorningMug.Api.Dtos;

public record ProductResponse(
    int Id,
    string Name,
    string Slug,
    string Description,
    decimal Price,
    string ImageUrl,
    bool IsFeatured,
    bool IsAvailable,
    int CategoryId,
    string CategoryName,
    string CategorySlug
);