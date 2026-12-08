namespace MorningMug.Api.Dtos;

public record CreateContactMessageRequest(
    string Name,
    string Email,
    string Message
);

public record ContactMessageResponse(
    int Id,
    string Name,
    string Email,
    string Message,
    bool IsRead,
    DateTime CreatedAt
);
