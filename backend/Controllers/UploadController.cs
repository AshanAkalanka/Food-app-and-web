using Microsoft.AspNetCore.Mvc;

namespace MorningMug.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class UploadController : ControllerBase
{
    private static readonly Dictionary<string, string> AllowedImageTypes =
        new(StringComparer.OrdinalIgnoreCase)
        {
            ["image/jpeg"] = ".jpg",
            ["image/png"] = ".png",
            ["image/webp"] = ".webp"
        };

    private readonly IWebHostEnvironment _environment;

    public UploadController(IWebHostEnvironment environment)
    {
        _environment = environment;
    }

    [HttpPost]
    [RequestSizeLimit(10 * 1024 * 1024)]
    public async Task<IActionResult> UploadImage(IFormFile? image)
    {
        return await ProcessImageUpload(image, "uploads");
    }

    [HttpPost("profile")]
    [RequestSizeLimit(5 * 1024 * 1024)]
    public async Task<IActionResult> UploadProfileImage(IFormFile? image)
    {
        return await ProcessImageUpload(image, Path.Combine("uploads", "profiles"));
    }

    private async Task<IActionResult> ProcessImageUpload(IFormFile? image, string subFolder)
    {
        if (image is null || image.Length == 0)
        {
            return BadRequest(new { message = "Choose an image to upload." });
        }

        var extension = ".jpg";
        if (AllowedImageTypes.TryGetValue(image.ContentType, out var ext))
        {
            extension = ext;
        }
        else
        {
            var fileExt = Path.GetExtension(image.FileName).ToLowerInvariant();
            if (fileExt == ".jpg" || fileExt == ".jpeg" || fileExt == ".png" || fileExt == ".webp")
            {
                extension = fileExt == ".jpeg" ? ".jpg" : fileExt;
            }
        }

        var webRoot = _environment.WebRootPath ?? Path.Combine(_environment.ContentRootPath, "wwwroot");
        var targetDir = Path.Combine(webRoot, subFolder);
        Directory.CreateDirectory(targetDir);

        var fileName = $"{Guid.NewGuid():N}{extension}";
        var filePath = Path.Combine(targetDir, fileName);

        await using (var stream = System.IO.File.Create(filePath))
        {
            await image.CopyToAsync(stream);
        }

        var relativePath = "/" + subFolder.Replace("\\", "/") + "/" + fileName;
        var fullUrl = $"{Request.Scheme}://{Request.Host}{relativePath}";

        return Ok(new
        {
            imagePath = relativePath,
            url = fullUrl,
            fileName
        });
    }
}
