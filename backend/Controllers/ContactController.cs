using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using MorningMug.Api.Data;
using MorningMug.Api.Dtos;
using MorningMug.Api.Models;

namespace MorningMug.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ContactController : ControllerBase
{
    private readonly AppDbContext _db;

    public ContactController(AppDbContext db)
    {
        _db = db;
    }

    [HttpPost]
    public async Task<ActionResult<ContactMessageResponse>> SendMessage(
        CreateContactMessageRequest request
    )
    {
        var name = request.Name?.Trim() ?? string.Empty;
        var email = request.Email?.Trim().ToLowerInvariant() ?? string.Empty;
        var messageText = request.Message?.Trim() ?? string.Empty;

        if (name.Length is < 2 or > 100)
        {
            return BadRequest(new { message = "Enter your name using 2 to 100 characters." });
        }

        if (email.Length > 180 || !new EmailAddressAttribute().IsValid(email))
        {
            return BadRequest(new { message = "Enter a valid email address." });
        }

        if (messageText.Length is < 10 or > 3000)
        {
            return BadRequest(new { message = "Your message must be between 10 and 3,000 characters." });
        }

        var contactMessage = new ContactMessage
        {
            Name = name,
            Email = email,
            Message = messageText
        };

        _db.ContactMessages.Add(contactMessage);
        await _db.SaveChangesAsync();

        return Ok(MapMessage(contactMessage));
    }

    private static ContactMessageResponse MapMessage(ContactMessage message) =>
        new(
            message.Id,
            message.Name,
            message.Email,
            message.Message,
            message.IsRead,
            message.CreatedAt
        );
}
