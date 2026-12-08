using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MorningMug.Api.Data;
using MorningMug.Api.Dtos;

namespace MorningMug.Api.Controllers;

[ApiController]
[Authorize(Roles = "Admin")]
[Route("api/admin/messages")]
public class AdminMessagesController : ControllerBase
{
    private readonly AppDbContext _db;

    public AdminMessagesController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<ActionResult<List<ContactMessageResponse>>> GetMessages()
    {
        var messages = await _db.ContactMessages
            .AsNoTracking()
            .OrderBy(message => message.IsRead)
            .ThenByDescending(message => message.CreatedAt)
            .Select(message => new ContactMessageResponse(
                message.Id,
                message.Name,
                message.Email,
                message.Message,
                message.IsRead,
                message.CreatedAt
            ))
            .ToListAsync();

        return Ok(messages);
    }

    [HttpPut("{id:int}/read")]
    public async Task<IActionResult> MarkAsRead(int id)
    {
        var message = await _db.ContactMessages.FindAsync(id);

        if (message is null)
        {
            return NotFound(new { message = "Enquiry not found." });
        }

        message.IsRead = true;
        await _db.SaveChangesAsync();
        return NoContent();
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteMessage(int id)
    {
        var message = await _db.ContactMessages.FindAsync(id);

        if (message is null)
        {
            return NotFound(new { message = "Enquiry not found." });
        }

        _db.ContactMessages.Remove(message);
        await _db.SaveChangesAsync();
        return NoContent();
    }
}
